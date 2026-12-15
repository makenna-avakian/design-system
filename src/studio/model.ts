// Pure logic for the Design Studio. No React, no DOM: everything here is unit-tested.
// Token resolution and contrast come from scripts/lib, the same code CI runs.

import { cssVarName, flattenTokens, referenceOf, resolveToken } from '../../scripts/lib/tokens.mjs';

/** Token path -> new raw value, e.g. a new hex color for color.palette.ink.500. */
export type TokenEdits = Record<string, string>;

// ---------------------------------------------------------------------------
// Editing tokens.json without reformatting it
// ---------------------------------------------------------------------------

interface Span {
  start: number;
  end: number;
}

/**
 * Find where every token value sits in the JSON text, keyed by token path.
 * Keys starting with "$" (notes, contrast pairs) and anything inside arrays are skipped,
 * exactly like flattenTokens(). Throws on invalid JSON.
 */
export function locateTokenValues(text: string): Map<string, Span> {
  const spans = new Map<string, Span>();
  let i = 0;

  const fail = (what: string): never => {
    throw new Error(`Invalid JSON at character ${i}: expected ${what}.`);
  };
  const skipSpace = () => {
    while (i < text.length && /\s/.test(text[i]!)) i++;
  };
  const readString = (): string => {
    if (text[i] !== '"') fail('a string');
    const start = i++;
    while (i < text.length && text[i] !== '"') i += text[i] === '\\' ? 2 : 1;
    if (i >= text.length) fail('a closing quote');
    i++;
    return JSON.parse(text.slice(start, i)) as string;
  };
  const parseValue = (path: string | null): void => {
    skipSpace();
    const ch = text[i];
    if (ch === '{') {
      i++;
      skipSpace();
      if (text[i] === '}') {
        i++;
        return;
      }
      for (;;) {
        skipSpace();
        const key = readString();
        skipSpace();
        if (text[i] !== ':') fail('":"');
        i++;
        const child = path === null || key.startsWith('$') ? null : path ? `${path}.${key}` : key;
        parseValue(child);
        skipSpace();
        if (text[i] === ',') {
          i++;
          continue;
        }
        if (text[i] === '}') {
          i++;
          return;
        }
        fail('"," or "}"');
      }
    }
    if (ch === '[') {
      i++;
      skipSpace();
      if (text[i] === ']') {
        i++;
        return;
      }
      for (;;) {
        parseValue(null);
        skipSpace();
        if (text[i] === ',') {
          i++;
          continue;
        }
        if (text[i] === ']') {
          i++;
          return;
        }
        fail('"," or "]"');
      }
    }
    const start = i;
    if (ch === '"') readString();
    else {
      while (i < text.length && !/[\s,}\]]/.test(text[i]!)) i++;
      if (i === start) fail('a value');
    }
    if (path) spans.set(path, { start, end: i });
  };

  parseValue('');
  return spans;
}

/**
 * Apply edits to the original tokens.json text, changing only the edited values.
 * Indentation, key order, "$" keys and one-line objects all stay exactly as they were.
 */
export function applyTokenEdits(text: string, edits: TokenEdits): string {
  const spans = locateTokenValues(text);
  const ordered = Object.entries(edits)
    .map(([path, value]) => {
      const span = spans.get(path);
      if (!span) throw new Error(`Unknown token "${path}".`);
      return { span, value };
    })
    .sort((a, b) => b.span.start - a.span.start);

  let out = text;
  for (const { span, value } of ordered) {
    const wasNumber = out[span.start] !== '"';
    const literal = wasNumber && /^-?\d+(\.\d+)?$/.test(value) ? value : JSON.stringify(value);
    out = out.slice(0, span.start) + literal + out.slice(span.end);
  }
  return out;
}

/** Flat token map of the original file with edits applied. */
export function flatWithEdits(original: Map<string, string>, edits: TokenEdits): Map<string, string> {
  const out = new Map(original);
  for (const [path, value] of Object.entries(edits)) if (out.has(path)) out.set(path, value);
  return out;
}

/** Drop edits that put a token back to its original value. */
export function pruneEdits(original: Map<string, string>, edits: TokenEdits): TokenEdits {
  return Object.fromEntries(Object.entries(edits).filter(([path, value]) => original.has(path) && original.get(path) !== value));
}

/** The CSS custom properties for a token map, using the same names and form as src/tokens/tokens.css. */
export function cssVariables(flat: Map<string, string>): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [path, raw] of flat) {
    const ref = referenceOf(raw);
    vars[cssVarName(path)] = ref ? `var(${cssVarName(ref)})` : raw;
  }
  return vars;
}

/** Resolve a token, or return undefined if it cannot be resolved. */
export function tryResolve(path: string, flat: Map<string, string>): string | undefined {
  try {
    return resolveToken(path, flat);
  } catch {
    return undefined;
  }
}

export { flattenTokens };

// ---------------------------------------------------------------------------
// What the editor shows
// ---------------------------------------------------------------------------

export interface TokenGroups {
  /** Raw colors: edited with a color picker and a hex field. */
  palette: string[];
  /** Semantic colors that point at a palette color: edited with a dropdown. */
  semantic: string[];
  /** Number scales, by group title. */
  scales: Array<{ title: string; prefix: string; paths: string[] }>;
}

const SCALES = [
  { title: 'Spacing', prefix: 'space.' },
  { title: 'Type sizes', prefix: 'font.size.' },
  { title: 'Corner radius', prefix: 'radius.' },
];

export function groupTokens(flat: Map<string, string>): TokenGroups {
  const paths = [...flat.keys()];
  return {
    palette: paths.filter((p) => p.startsWith('color.palette.') && isHexColor(flat.get(p)!)),
    semantic: paths.filter((p) => {
      if (!p.startsWith('color.') || p.startsWith('color.palette.')) return false;
      return referenceOf(flat.get(p)!)?.startsWith('color.palette.') ?? false;
    }),
    scales: SCALES.map((s) => ({
      ...s,
      paths: paths.filter((p) => p.startsWith(s.prefix) && parseLength(flat.get(p)!) !== null),
    })),
  };
}

const HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export function isHexColor(value: string): boolean {
  return HEX_RE.test(value.trim());
}

/** Expand any 3-, 4-, 6- or 8-digit hex color to 6 lowercase digits: the only format <input type="color"> accepts. */
export function toColorInputValue(hex: string): string {
  let digits = hex.trim().replace('#', '');
  if (digits.length === 3 || digits.length === 4) digits = digits.slice(0, 3).split('').map((d) => d + d).join('');
  return `#${digits.slice(0, 6).toLowerCase()}`;
}

/** Keep the alpha of the old color when the picker (which has no alpha) sets a new one. */
export function withAlphaOf(pickedHex6: string, previous: string): string {
  const prev = previous.trim().replace('#', '');
  const alpha = prev.length === 8 ? prev.slice(6) : prev.length === 4 ? prev[3]! + prev[3]! : '';
  const upper = pickedHex6.toUpperCase();
  return alpha ? `${upper}${alpha.toUpperCase()}` : upper;
}

export interface Length {
  value: number;
  unit: string;
}

/** Split a CSS length into number and unit (px, rem or em). Returns null for anything else. */
export function parseLength(raw: string): Length | null {
  const m = /^(-?\d*\.?\d+)(px|rem|em)$/.exec(raw.trim());
  return m ? { value: Number(m[1]), unit: m[2]! } : null;
}

export function formatLength(value: number, unit: string): string {
  // Avoid floating point noise like 0.30000000000000004rem.
  return `${Number(value.toFixed(4))}${unit}`;
}

/** The palette tokens a semantic color may point at, as "{color.palette.x.y}" references. */
export function paletteReferences(groups: TokenGroups): string[] {
  return groups.palette.map((p) => `{${p}}`);
}

// ---------------------------------------------------------------------------
// Change summaries
// ---------------------------------------------------------------------------

export interface TokenChange {
  path: string;
  from: string;
  to: string;
}

export function summarizeTokenChanges(original: Map<string, string>, edits: TokenEdits): TokenChange[] {
  return [...original.keys()]
    .filter((path) => path in edits && edits[path] !== original.get(path))
    .map((path) => ({ path, from: original.get(path)!, to: edits[path]! }));
}

export interface LineDiff {
  added: number;
  removed: number;
}

/** Count added and removed lines with a longest-common-subsequence diff. */
export function diffLineCounts(before: string, after: string): LineDiff {
  if (before === after) return { added: 0, removed: 0 };
  let a = before.split('\n');
  let b = after.split('\n');
  // Trim the common head and tail first: edits are usually small.
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  a = a.slice(head, a.length - tail);
  b = b.slice(head, b.length - tail);

  const row = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = 0;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j]!;
      row[j] = a[i - 1] === b[j - 1] ? diagonal + 1 : Math.max(above, row[j - 1]!);
      diagonal = above;
    }
  }
  const common = row[b.length]!;
  return { added: b.length - common, removed: a.length - common };
}

/** Rule IDs that appear in one version of the guidelines but not the other. */
export function ruleIdChanges(beforeIds: string[], afterIds: string[]): { added: string[]; removed: string[] } {
  const before = new Set(beforeIds);
  const after = new Set(afterIds);
  return {
    added: afterIds.filter((id) => !before.has(id)),
    removed: beforeIds.filter((id) => !after.has(id)),
  };
}

// ---------------------------------------------------------------------------
// Pull request descriptions
// ---------------------------------------------------------------------------

/** The parts of a contrast result the PR description needs (see scripts/lib/contrast-pairs.mjs). */
export interface ContrastOutcome {
  pass: boolean;
  ratio: number | null;
  required: number;
  rule: string;
  pair: { fg: string; bg: string };
}

const WHY_PROMPT = '**Why:** _Add the reason for this change, so reviewers know what problem it solves._';

/** A starting point for the pull request description of a token change. */
export function tokensPullRequestSummary(changes: TokenChange[], contrast: ContrastOutcome[]): string {
  const failing = contrast.filter((r) => !r.pass);
  const lines = [
    'Proposed from the Design Studio.',
    '',
    '**Changes to `tokens/tokens.json`**',
    ...changes.map((c) => `- \`${c.path}\`: \`${c.from}\` → \`${c.to}\``),
    '',
    failing.length === 0
      ? `**Contrast:** all ${contrast.length} declared pairs pass in the Design Studio.`
      : `**Contrast:** ${failing.length} of ${contrast.length} declared pairs fail. Proposed anyway to discuss; CI will fail until they pass.`,
    ...failing.map(
      (r) =>
        `- \`${r.pair.fg}\` on \`${r.pair.bg}\`: ${r.ratio === null ? 'cannot compute' : `${r.ratio.toFixed(2)}:1`}, needs ${r.required}:1 (${r.rule})`,
    ),
    '',
    WHY_PROMPT,
  ];
  return lines.join('\n');
}

/** A starting point for the pull request description of a guidelines change. */
export function guidelinesPullRequestSummary(diff: LineDiff, ids: { added: string[]; removed: string[] }): string {
  const lines = [
    'Proposed from the Design Studio.',
    '',
    `**Changes to \`guidelines/GUIDELINES.md\`:** ${diff.added} line${diff.added === 1 ? '' : 's'} added, ${diff.removed} removed.`,
    ...(ids.added.length ? [`- New rules: ${ids.added.join(', ')}`] : []),
    ...(ids.removed.length
      ? [`- Removed rules: ${ids.removed.join(', ')}. Code checks, stories or the AI prompt that cite them need updating.`]
      : []),
    '',
    WHY_PROMPT,
  ];
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Drafts
// ---------------------------------------------------------------------------

/** Short, stable fingerprint of a file, to notice when a draft was made against an older version. */
export function fingerprint(text: string): string {
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}

export interface Draft {
  version: 1;
  tokenEdits: TokenEdits;
  /** Edited GUIDELINES.md text, or null if unchanged. */
  guidelines: string | null;
  tokensBase: string;
  guidelinesBase: string;
}

/** Parse a stored draft, ignoring anything malformed. */
export function parseDraft(raw: string | null): Draft | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<Draft>;
    if (data.version !== 1 || typeof data.tokenEdits !== 'object' || data.tokenEdits === null) return null;
    const tokenEdits = Object.fromEntries(
      Object.entries(data.tokenEdits).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    );
    return {
      version: 1,
      tokenEdits,
      guidelines: typeof data.guidelines === 'string' ? data.guidelines : null,
      tokensBase: String(data.tokensBase ?? ''),
      guidelinesBase: String(data.guidelinesBase ?? ''),
    };
  } catch {
    return null;
  }
}
