#!/usr/bin/env node
// AI design review: reads a pull request diff and guidelines/GUIDELINES.md, asks an
// Anthropic model for structured findings that cite rule IDs, and posts them as ONE
// pull request comment (updated in place on each push).
//
// Advisory only: this script always exits 0, even if the API call fails, so it can
// never block a merge. Deterministic rules are enforced by check-design-rules.mjs.
//
// Environment:
//   ANTHROPIC_API_KEY   required; if missing, the review is skipped with a notice
//   AI_REVIEW_MODEL     model id (default: claude-sonnet-5-5)
//   GITHUB_TOKEN        to post the comment (provided by GitHub Actions)
//   GITHUB_REPOSITORY   owner/repo (provided by GitHub Actions)
//   GITHUB_EVENT_PATH   pull_request event payload (provided by GitHub Actions)
//   BASE_REF            base branch to diff against (default: main)
//   PR_NUMBER           override the pull request number
//
// Local use:
//   ANTHROPIC_API_KEY=... node scripts/ai-design-review.mjs --dry-run
//   ANTHROPIC_API_KEY=... node scripts/ai-design-review.mjs --diff-file my.diff --dry-run

import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseGuidelineHeadings } from './lib/guidelines.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const DEFAULT_MODEL = 'claude-sonnet-5-5';
const API_URL = 'https://api.anthropic.com/v1/messages';
const API_VERSION = '2023-06-01';
const MAX_DIFF_CHARS = Number(process.env.AI_REVIEW_MAX_DIFF_CHARS || 60_000);
const MAX_FINDINGS = 10;
const COMMENT_MARKER = '<!-- fernwick-ai-design-review -->';
const SEVERITIES = ['high', 'medium', 'low'];

// Files the AI should not read: generated, vendored, or noise.
const DIFF_EXCLUDES = [
  ':(exclude)package-lock.json',
  ':(exclude)src/tokens/tokens.css',
  ':(exclude)src/tokens/index.ts',
  ':(exclude)storybook-static',
];

const inCI = process.env.GITHUB_ACTIONS === 'true';

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const args = { dryRun: false, diffFile: undefined, base: undefined };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--diff-file') args.diffFile = argv[++i];
    else if (arg === '--base') args.base = argv[++i];
  }
  return args;
}

function notice(message) {
  console.log(inCI ? `::notice title=AI design review::${message}` : `[ai-review] ${message}`);
}

function warn(message) {
  console.log(inCI ? `::warning title=AI design review::${message}` : `[ai-review] warning: ${message}`);
}

/** Pull the text between <!-- BEGIN X --> and <!-- END X --> markers. */
function section(markdown, name) {
  const re = new RegExp(`<!--\\s*BEGIN ${name}\\s*-->([\\s\\S]*?)<!--\\s*END ${name}\\s*-->`);
  const match = re.exec(markdown);
  if (!match) throw new Error(`scripts/review-prompt.md is missing the "${name}" section.`);
  return match[1].trim();
}

function fill(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? '');
}

/** GitHub's heading anchor: lowercase, strip punctuation, spaces to dashes. */
function githubAnchor(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replace(/ /g, '-');
}

/** Map rule ID -> { title, anchor } from "### BTN-01 One primary button per view" headings. */
function readRules(guidelines) {
  const rules = new Map();
  for (const heading of parseGuidelineHeadings(guidelines)) {
    if (heading.id && !rules.has(heading.id)) {
      rules.set(heading.id, { title: heading.title, anchor: githubAnchor(heading.text) });
    }
  }
  return rules;
}

/** Files and added-line numbers in a unified diff. */
function parseDiff(diff) {
  /** @type {Map<string, Set<number>>} */
  const files = new Map();
  let current = null;
  let newLine = 0;
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ ')) {
      const path = line.slice(4).replace(/^b\//, '').trim();
      current = path === '/dev/null' ? null : path;
      if (current && !files.has(current)) files.set(current, new Set());
      continue;
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (hunk) {
      newLine = Number(hunk[1]);
      continue;
    }
    if (!current || line.startsWith('--- ') || line.startsWith('diff --git')) continue;
    if (line.startsWith('+')) {
      files.get(current).add(newLine);
      newLine++;
    } else if (line.startsWith(' ')) {
      newLine++;
    }
    // "-" lines do not exist in the new file; "\ No newline" lines are ignored.
  }
  return files;
}

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------

async function readEvent() {
  const path = process.env.GITHUB_EVENT_PATH;
  if (!path) return null;
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return null;
  }
}

async function getDiff({ diffFile, base }) {
  if (diffFile) return readFile(diffFile, 'utf8');
  const baseRef = base || process.env.BASE_REF || 'main';
  const range = `origin/${baseRef}...HEAD`;
  try {
    return execFileSync('git', ['diff', '--no-color', '--unified=3', range, '--', '.', ...DIFF_EXCLUDES], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    });
  } catch (err) {
    throw new Error(
      `Could not run "git diff ${range}". In CI, check out with fetch-depth: 0. ` +
        `Locally, run "git fetch origin ${baseRef}" or pass --diff-file. (${err.message})`,
    );
  }
}

// ---------------------------------------------------------------------------
// Anthropic Messages API
// ---------------------------------------------------------------------------

const FINDINGS_TOOL = {
  name: 'report_design_findings',
  description: 'Report design guideline findings for this pull request diff. Call exactly once.',
  input_schema: {
    type: 'object',
    properties: {
      summary: {
        type: 'string',
        description: 'One or two sentences summarizing the review for the PR author.',
      },
      findings: {
        type: 'array',
        maxItems: MAX_FINDINGS,
        items: {
          type: 'object',
          properties: {
            rule_id: { type: 'string', description: 'A rule ID from the guidelines, e.g. BTN-01.' },
            file: { type: 'string', description: 'Path of the file, exactly as in the diff.' },
            line: { type: 'integer', description: 'Line number in the new version of the file.' },
            severity: { type: 'string', enum: SEVERITIES },
            issue: { type: 'string', description: 'What is wrong, in one sentence.' },
            suggestion: { type: 'string', description: 'A concrete fix.' },
          },
          required: ['rule_id', 'file', 'line', 'severity', 'issue', 'suggestion'],
        },
      },
    },
    required: ['summary', 'findings'],
  },
};

async function callModel({ apiKey, model, system, user }) {
  const body = {
    model,
    max_tokens: 4096,
    system,
    messages: [{ role: 'user', content: user }],
    tools: [FINDINGS_TOOL],
    tool_choice: { type: 'tool', name: FINDINGS_TOOL.name },
  };

  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': API_VERSION,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
    });

    // Retry on rate limits and temporary overloads.
    if ((response.status === 429 || response.status >= 500) && attempt < 3) {
      const wait = 2 ** attempt * 1000;
      warn(`Anthropic API returned ${response.status}; retrying in ${wait / 1000}s.`);
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data?.error?.message ?? response.statusText;
      throw new Error(`Anthropic API error ${response.status}: ${detail}`);
    }

    const toolUse = data.content?.find((block) => block.type === 'tool_use' && block.name === FINDINGS_TOOL.name);
    if (toolUse?.input) return { result: toolUse.input, usage: data.usage };

    // Fallback: a plain JSON text answer.
    const text = data.content?.find((block) => block.type === 'text')?.text ?? '';
    const json = /\{[\s\S]*\}/.exec(text)?.[0];
    if (json) return { result: JSON.parse(json), usage: data.usage };
    throw new Error('The model did not return structured findings.');
  }
  throw new Error('Anthropic API did not respond successfully after 3 attempts.');
}

// ---------------------------------------------------------------------------
// Validation and formatting
// ---------------------------------------------------------------------------

function validate(raw, { rules, diffFiles }) {
  const kept = [];
  const dropped = [];
  for (const f of Array.isArray(raw?.findings) ? raw.findings : []) {
    const ruleId = String(f.rule_id ?? '').trim().toUpperCase();
    const file = String(f.file ?? '').replace(/^[ab]\//, '').trim();
    const line = Number.parseInt(f.line, 10);
    const severity = SEVERITIES.includes(f.severity) ? f.severity : 'low';
    if (!rules.has(ruleId)) {
      dropped.push(`unknown rule "${ruleId}"`);
      continue;
    }
    if (!diffFiles.has(file)) {
      dropped.push(`${ruleId} on "${file}", which is not in this diff`);
      continue;
    }
    kept.push({
      ruleId,
      file,
      line: Number.isFinite(line) && line > 0 ? line : undefined,
      onChangedLine: Number.isFinite(line) && diffFiles.get(file).has(line),
      severity,
      issue: String(f.issue ?? '').trim(),
      suggestion: String(f.suggestion ?? '').trim(),
    });
  }
  kept.sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity));
  return { findings: kept.slice(0, MAX_FINDINGS), dropped };
}

function oneLine(text) {
  return text.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|');
}

function formatComment({ summary, findings, dropped, model, repo, sha, rules, truncated }) {
  const blob = (path, line) =>
    repo && sha ? `https://github.com/${repo}/blob/${sha}/${path}${line ? `#L${line}` : ''}` : null;
  const ruleLink = (id) => {
    const href = blob('guidelines/GUIDELINES.md');
    const rule = rules.get(id);
    return href && rule ? `[\`${id}\`](${href}#${rule.anchor})` : `\`${id}\``;
  };
  const label = { high: 'High', medium: 'Medium', low: 'Low' };

  const lines = [COMMENT_MARKER, '## AI design review', ''];
  lines.push(
    '> **Advisory only.** These are suggestions from an AI model, checked against `guidelines/GUIDELINES.md`. ' +
      'They never block a merge. Use your judgment, and ask design if you disagree with a rule.',
    '',
  );
  if (summary) lines.push(oneLine(String(summary)), '');

  if (findings.length === 0) {
    lines.push('No guideline issues found in the changed lines. Nice work.');
  } else {
    lines.push('| Severity | Rule | Where | Issue | Suggestion |', '| --- | --- | --- | --- | --- |');
    for (const f of findings) {
      const where = `${f.file}${f.line ? `:${f.line}` : ''}`;
      const href = blob(f.file, f.line);
      lines.push(
        `| ${label[f.severity]} | ${ruleLink(f.ruleId)} ${oneLine(rules.get(f.ruleId)?.title ?? '')} | ${href ? `[${where}](${href})` : `\`${where}\``} | ${oneLine(f.issue)} | ${oneLine(f.suggestion)} |`,
      );
    }
  }

  const notes = [];
  if (truncated) notes.push(`The diff was longer than ${MAX_DIFF_CHARS.toLocaleString('en-US')} characters, so only the first part was reviewed.`);
  if (dropped.length) notes.push(`${dropped.length} finding(s) were discarded because they cited an unknown rule or a file outside this diff.`);
  lines.push(
    '',
    '<sub>',
    [`Model: \`${model}\`.`, ...notes, 'Hard rules (tokens, contrast, alt text) are enforced separately by `npm run check`.'].join(' '),
    'Updated on every push.</sub>',
  );
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// GitHub
// ---------------------------------------------------------------------------

async function github(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${token}`,
      'x-github-api-version': '2022-11-28',
      'user-agent': 'fernwick-ai-design-review',
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    throw new Error(`GitHub API ${method} ${path} failed: ${response.status} ${await response.text()}`);
  }
  return response.status === 204 ? null : response.json();
}

async function upsertComment({ token, repo, prNumber, body }) {
  // Look for our previous comment so we update it instead of adding a new one per push.
  let existing = null;
  for (let page = 1; page <= 10 && !existing; page++) {
    const comments = await github(`/repos/${repo}/issues/${prNumber}/comments?per_page=100&page=${page}`, { token });
    existing = comments.find((c) => typeof c.body === 'string' && c.body.includes(COMMENT_MARKER));
    if (comments.length < 100) break;
  }
  if (existing) {
    await github(`/repos/${repo}/issues/comments/${existing.id}`, { token, method: 'PATCH', body: { body } });
    return existing.html_url;
  }
  const created = await github(`/repos/${repo}/issues/${prNumber}/comments`, { token, method: 'POST', body: { body } });
  return created.html_url;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const model = process.env.AI_REVIEW_MODEL || DEFAULT_MODEL;

  if (!apiKey) {
    notice(
      'Skipped: ANTHROPIC_API_KEY is not set. Add it under Settings > Secrets and variables > Actions to enable AI review. ' +
        '(Secrets are also unavailable to pull requests from forks.)',
    );
    return;
  }

  const event = await readEvent();
  const repo = process.env.GITHUB_REPOSITORY;
  const prNumber = Number(process.env.PR_NUMBER || event?.pull_request?.number) || undefined;
  const sha = event?.pull_request?.head?.sha || process.env.GITHUB_SHA;
  const base = args.base || event?.pull_request?.base?.ref;

  const [guidelines, promptFile] = await Promise.all([
    readFile(join(root, 'guidelines/GUIDELINES.md'), 'utf8'),
    readFile(join(root, 'scripts/review-prompt.md'), 'utf8'),
  ]);
  const rules = readRules(guidelines);

  let diff = await getDiff({ diffFile: args.diffFile, base });
  if (!diff.trim()) {
    notice('No changes to review.');
    return;
  }
  const diffFiles = parseDiff(diff);
  const truncated = diff.length > MAX_DIFF_CHARS;
  if (truncated) diff = `${diff.slice(0, MAX_DIFF_CHARS)}\n\n[diff truncated]`;

  const system = section(promptFile, 'SYSTEM PROMPT');
  const user = fill(section(promptFile, 'USER MESSAGE'), {
    GUIDELINES: guidelines,
    RULE_IDS: [...rules.keys()].join(', '),
    DIFF: diff,
  });

  console.log(`[ai-review] Reviewing ${diffFiles.size} changed file(s) with ${model}...`);
  const { result, usage } = await callModel({ apiKey, model, system, user });
  const { findings, dropped } = validate(result, { rules, diffFiles });
  if (usage) console.log(`[ai-review] Tokens: ${usage.input_tokens ?? '?'} in, ${usage.output_tokens ?? '?'} out.`);
  for (const reason of dropped) console.log(`[ai-review] Dropped finding: ${reason}`);

  const comment = formatComment({ summary: result?.summary, findings, dropped, model, repo, sha, rules, truncated });

  if (args.dryRun || !process.env.GITHUB_TOKEN || !repo || !prNumber) {
    if (!args.dryRun) notice('Not running on a pull request with GITHUB_TOKEN; printing the review instead of posting it.');
    console.log(`\n${comment}\n`);
    return;
  }

  const url = await upsertComment({ token: process.env.GITHUB_TOKEN, repo, prNumber, body: comment });
  console.log(`[ai-review] ${findings.length} finding(s) posted: ${url}`);
  if (inCI) {
    for (const f of findings) {
      const props = [`file=${f.file}`, f.onChangedLine ? `line=${f.line}` : null, `title=${f.ruleId} (AI, advisory)`]
        .filter(Boolean)
        .join(',');
      console.log(`::notice ${props}::${oneLine(f.issue)} Suggestion: ${oneLine(f.suggestion)}`);
    }
  }
}

main().catch((err) => {
  // Advisory: report the problem but never fail the pull request.
  warn(`AI review did not complete: ${err.message}`);
  process.exitCode = 0;
});
