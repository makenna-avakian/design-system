#!/usr/bin/env node
// Deterministic design checks. No dependencies: runs before `npm install` too.
//
//   npm run check:rules                  code scan + contrast check
//   node scripts/check-design-rules.mjs --code-only
//   node scripts/check-design-rules.mjs --contrast-only
//   node scripts/check-design-rules.mjs --strict    warnings fail the run too
//
// Exit code 1 if any error is found. Every message cites a rule ID from
// guidelines/GUIDELINES.md.

import { readFile, readdir, appendFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSource, RULES } from './lib/rules.mjs';
import { flattenTokens, pxValuesIn, resolveAll } from './lib/tokens.mjs';
import { checkContrastPairs, uncoveredTextTokens } from './lib/contrast-pairs.mjs';
import { validateGuidelines } from './lib/guidelines.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const strict = args.has('--strict');
const runCode = !args.has('--contrast-only');
const runContrast = !args.has('--code-only');
const inCI = process.env.GITHUB_ACTIONS === 'true';

const SCAN_DIRS = ['src'];
const SKIP_DIRS = new Set(['node_modules', 'tokens']); // src/tokens is generated from tokens.json
const EXTENSIONS = /\.(css|tsx?|mdx)$/;

const c = process.stdout.isTTY
  ? { red: (s) => `\x1b[31m${s}\x1b[0m`, yellow: (s) => `\x1b[33m${s}\x1b[0m`, green: (s) => `\x1b[32m${s}\x1b[0m`, dim: (s) => `\x1b[2m${s}\x1b[0m`, bold: (s) => `\x1b[1m${s}\x1b[0m` }
  : { red: String, yellow: String, green: String, dim: String, bold: String };

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) files.push(...(await walk(full)));
    } else if (EXTENSIONS.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

function annotate(level, file, line, title, message) {
  if (!inCI) return;
  const props = [file && `file=${file}`, line && `line=${line}`, `title=${title}`].filter(Boolean).join(',');
  console.log(`::${level} ${props}::${message.replace(/\n/g, '%0A')}`);
}

async function main() {
  const tree = JSON.parse(await readFile(join(root, 'tokens/tokens.json'), 'utf8'));
  const flat = flattenTokens(tree);
  const resolved = resolveAll(flat);
  const guidelines = await readFile(join(root, 'guidelines/GUIDELINES.md'), 'utf8').catch(() => '');
  const { ids, issues: guidelineIssues } = validateGuidelines(guidelines);
  const guidelineIds = new Set(ids);

  let errors = 0;
  let warnings = 0;
  const summary = [];

  // Keep the checks and the guidelines in sync: if design retires a rule, say so.
  for (const id of Object.keys(RULES)) {
    if (!guidelineIds.has(id)) {
      warnings++;
      console.log(c.yellow(`warning  ${id} is checked in code but not described in guidelines/GUIDELINES.md.`));
    }
  }

  // Same validation the Design Studio shows while editing the guidelines.
  for (const issue of guidelineIssues) {
    warnings++;
    console.log(c.yellow(`warning  guidelines/GUIDELINES.md:${issue.line}  ${issue.message}`));
    annotate('warning', 'guidelines/GUIDELINES.md', issue.line, 'Guidelines', issue.message);
  }

  // ---- 1. Code scan --------------------------------------------------------
  if (runCode) {
    const spacingPx = pxValuesIn(resolved, 'space');
    const tokenPx = new Map();
    for (const group of ['size', 'radius', 'borderWidth', 'focus']) {
      for (const [px, name] of pxValuesIn(resolved, group)) if (!tokenPx.has(px)) tokenPx.set(px, name);
    }
    const ctx = { spacingPx, tokenPx };

    const files = (await Promise.all(SCAN_DIRS.map((d) => walk(join(root, d))))).flat();
    const findings = [];
    for (const file of files) {
      const rel = relative(root, file).split('\\').join('/');
      findings.push(...checkSource(rel, await readFile(file, 'utf8'), ctx));
    }

    console.log(c.bold(`\nDesign rules: scanned ${files.length} files in ${SCAN_DIRS.join(', ')}/`));
    if (findings.length === 0) console.log(c.green('  No problems found.'));
    for (const f of findings) {
      const label = f.severity === 'error' ? c.red('error  ') : c.yellow('warning');
      console.log(`  ${label} ${c.bold(f.rule)} ${f.file}:${f.line}  ${f.message}`);
      annotate(f.severity === 'error' ? 'error' : 'warning', f.file, f.line, `${f.rule} ${RULES[f.rule] ?? ''}`.trim(), f.message);
      if (f.severity === 'error') errors++;
      else warnings++;
    }
    summary.push(`**Code scan:** ${files.length} files, ${findings.filter((f) => f.severity === 'error').length} errors, ${findings.filter((f) => f.severity === 'warning').length} warnings.`);
  }

  // ---- 2. Contrast ---------------------------------------------------------
  // Same logic as the Design Studio in Storybook (scripts/lib/contrast-pairs.mjs).
  if (runContrast) {
    const pairs = tree.$contrastPairs ?? [];
    console.log(c.bold(`\nContrast (WCAG 2.1 AA): checking ${pairs.length} declared foreground/background pairs`));
    const rows = [];
    for (const result of checkContrastPairs(pairs, flat)) {
      const { pair, rule, required, ratio, pass, fgValue, bgValue, error } = result;
      if (ratio === null) {
        errors++;
        const msg = `${pair.fg} on ${pair.bg}: ${error}`;
        console.log(`  ${c.red('error  ')} ${c.bold(rule)} ${msg}`);
        annotate('error', 'tokens/tokens.json', undefined, rule, msg);
        continue;
      }
      rows.push(`| ${pass ? 'pass' : '**FAIL**'} | \`${pair.fg}\` on \`${pair.bg}\` | ${ratio.toFixed(2)}:1 | ${required}:1 | ${pair.usage ?? ''} |`);
      const line = `${ratio.toFixed(2).padStart(5)}:1  (needs ${required}:1)  ${pair.fg} on ${pair.bg}${pair.usage ? c.dim(`  - ${pair.usage}`) : ''}`;
      if (pass) {
        console.log(`  ${c.green('pass   ')} ${line}`);
      } else {
        errors++;
        console.log(`  ${c.red('error  ')} ${c.bold(rule)} ${line}`);
        annotate('error', 'tokens/tokens.json', undefined, `${rule} contrast`, `${pair.fg} (${fgValue}) on ${pair.bg} (${bgValue}) is ${ratio.toFixed(2)}:1; needs ${required}:1. Darken the text or lighten the background.`);
      }
    }

    // Every text color must be checked somewhere, or be explicitly exempt.
    for (const path of uncoveredTextTokens(pairs, tree.$contrastExempt ?? [], flat.keys())) {
      warnings++;
      const msg = `${path} has no contrast pair. Add one to $contrastPairs in tokens/tokens.json (or to $contrastExempt with a reason).`;
      console.log(`  ${c.yellow('warning')} ${c.bold('A11Y-01')} ${msg}`);
      annotate('warning', 'tokens/tokens.json', undefined, 'A11Y-01', msg);
    }
    summary.push('', '| Result | Pair | Ratio | Needs | Used for |', '| --- | --- | --- | --- | --- |', ...rows);
  }

  // ---- Result --------------------------------------------------------------
  const failed = errors > 0 || (strict && warnings > 0);
  console.log(
    `\n${failed ? c.red('\u2716') : c.green('\u2714')} ${errors} error(s), ${warnings} warning(s).` +
      (failed ? ' See guidelines/GUIDELINES.md for each rule ID.' : ''),
  );

  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(
      process.env.GITHUB_STEP_SUMMARY,
      ['## Design rules', '', `${errors} error(s), ${warnings} warning(s).`, '', ...summary, ''].join('\n'),
    );
  }

  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
