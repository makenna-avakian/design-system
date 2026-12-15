// Checks the $contrastPairs declared in tokens/tokens.json. Shared by the CI check
// (scripts/check-design-rules.mjs) and the Design Studio in Storybook, so both always
// give the same answer. Pure: no Node or browser APIs.

import { contrastRatio, floorRatio, requiredRatio } from './contrast.mjs';
import { referenceOf, resolveToken } from './tokens.mjs';

/**
 * @typedef {object} ContrastPair
 * @property {string} fg      token path of the foreground, e.g. "color.text.muted"
 * @property {string} bg      token path of the background
 * @property {number} [min]   required ratio; defaults from `kind`
 * @property {'text' | 'large-text' | 'non-text'} [kind]
 * @property {string} [usage] what the pair is used for, in plain words
 */

/**
 * @typedef {object} ContrastResult
 * @property {ContrastPair} pair
 * @property {'A11Y-01' | 'A11Y-02'} rule
 * @property {number} required   minimum ratio
 * @property {number | null} ratio  rounded down to 2 decimals; null if it could not be computed
 * @property {boolean} pass
 * @property {string} [fgValue]  resolved color
 * @property {string} [bgValue]
 * @property {string} [error]    why the ratio could not be computed
 */

/**
 * @param {ContrastPair} pair
 * @returns {'A11Y-01' | 'A11Y-02'}
 */
export function ruleForPair(pair) {
  return pair.kind === 'non-text' ? 'A11Y-02' : 'A11Y-01';
}

/**
 * Check every declared pair against resolved token values.
 * @param {ContrastPair[]} pairs
 * @param {Map<string, string>} flat  flat (unresolved) tokens, e.g. from flattenTokens()
 * @returns {ContrastResult[]}
 */
export function checkContrastPairs(pairs, flat) {
  return pairs.map((pair) => {
    const rule = ruleForPair(pair);
    const required = pair.min ?? requiredRatio(pair.kind ?? 'text');
    try {
      const fgValue = resolveToken(pair.fg, flat);
      const bgValue = resolveToken(pair.bg, flat);
      const ratio = floorRatio(contrastRatio(fgValue, bgValue));
      return { pair, rule, required, ratio, pass: ratio >= required, fgValue, bgValue };
    } catch (err) {
      return { pair, rule, required, ratio: null, pass: false, error: err instanceof Error ? err.message : String(err) };
    }
  });
}

/**
 * The token and every token it points at: "color.text.muted" -> ["color.text.muted", "color.palette.ink.500"].
 * @param {string} path
 * @param {Map<string, string>} flat
 * @returns {string[]}
 */
export function referenceChain(path, flat) {
  const chain = [];
  let current = path;
  while (current && flat.has(current) && !chain.includes(current)) {
    chain.push(current);
    current = referenceOf(/** @type {string} */ (flat.get(current))) ?? '';
  }
  return chain;
}

/**
 * Every token that feeds a failing pair, including palette colors reached through references.
 * @param {ContrastResult[]} results
 * @param {Map<string, string>} flat
 * @returns {Map<string, ContrastResult[]>} token path -> failing results it takes part in
 */
export function tokensInFailingPairs(results, flat) {
  /** @type {Map<string, ContrastResult[]>} */
  const out = new Map();
  for (const result of results) {
    if (result.pass) continue;
    for (const path of [...referenceChain(result.pair.fg, flat), ...referenceChain(result.pair.bg, flat)]) {
      const list = out.get(path) ?? [];
      if (!list.includes(result)) list.push(result);
      out.set(path, list);
    }
  }
  return out;
}

/**
 * Text color tokens that are not covered by any pair and not exempt.
 * @param {ContrastPair[]} pairs
 * @param {Array<{ token: string }>} exempt
 * @param {Iterable<string>} paths
 * @returns {string[]}
 */
export function uncoveredTextTokens(pairs, exempt, paths) {
  const covered = new Set(pairs.map((p) => p.fg));
  const skip = new Set(exempt.map((e) => e.token));
  return [...paths].filter((path) => {
    const isText = path.startsWith('color.text.') || /^color\.(action|feedback)\.[^.]+\.text$/.test(path);
    return isText && !covered.has(path) && !skip.has(path);
  });
}
