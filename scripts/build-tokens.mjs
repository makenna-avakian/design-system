#!/usr/bin/env node
// Generates src/tokens/tokens.css and src/tokens/index.ts from tokens/tokens.json.
//
//   npm run tokens          write the generated files
//   npm run tokens:check    fail if the generated files are out of date (used in CI)

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCss, buildTs, flattenTokens, resolveAll } from './lib/tokens.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = resolve(root, 'tokens/tokens.json');
const OUTPUTS = {
  css: resolve(root, 'src/tokens/tokens.css'),
  ts: resolve(root, 'src/tokens/index.ts'),
};

const checkOnly = process.argv.includes('--check');

async function main() {
  let tree;
  try {
    tree = JSON.parse(await readFile(SOURCE, 'utf8'));
  } catch (err) {
    fail(`Could not read tokens/tokens.json: ${err.message}`);
  }

  const flat = flattenTokens(tree);
  try {
    resolveAll(flat); // throws on unknown or circular references
  } catch (err) {
    fail(err.message);
  }

  const files = [
    { path: OUTPUTS.css, text: buildCss(flat) },
    { path: OUTPUTS.ts, text: buildTs(flat) },
  ];

  if (checkOnly) {
    const stale = [];
    for (const file of files) {
      const current = await readFile(file.path, 'utf8').catch(() => '');
      if (current !== file.text) stale.push(file.path.replace(`${root}/`, ''));
    }
    if (stale.length) {
      fail(
        `Generated token files are out of date: ${stale.join(', ')}.\n` +
          '  Run `npm run tokens` and commit the result.',
      );
    }
    console.log(`Tokens: generated files are up to date (${flat.size} tokens).`);
    return;
  }

  for (const file of files) {
    await mkdir(dirname(file.path), { recursive: true });
    await writeFile(file.path, file.text);
  }
  console.log(`Tokens: wrote ${flat.size} tokens to src/tokens/tokens.css and src/tokens/index.ts.`);
}

function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

main();
