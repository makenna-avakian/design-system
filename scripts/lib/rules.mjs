// The deterministic design checks. Each finding cites a rule ID from
// guidelines/GUIDELINES.md so engineers can look up the "why".
//
// These are intentionally simple, line-based checks: fast, predictable and easy
// for a designer to read. They catch the clear-cut rules. Judgment calls
// ("is this the only primary button on the page?") go to the AI reviewer.

/** @typedef {'error' | 'warning'} Severity */
/**
 * @typedef {object} Finding
 * @property {string} rule      Rule ID, e.g. "TOK-01"
 * @property {Severity} severity
 * @property {string} file
 * @property {number} line      1-based
 * @property {string} message
 */
/**
 * @typedef {object} RuleContext
 * @property {Map<number, string>} spacingPx  px values on the spacing scale -> CSS variable
 * @property {Map<number, string>} tokenPx    px values of any other token (sizes, radii, borders) -> CSS variable
 */

export const RULES = {
  'TOK-01': 'Colors come from semantic color tokens',
  'TOK-02': 'Spacing, sizes and radii come from the scale',
  'TOK-03': 'Type uses the type scale',
  'TOK-04': 'Components use semantic tokens, not the raw palette',
  'TOK-05': 'Shadows come from elevation tokens',
  'TOK-06': 'Motion uses motion tokens',
  'A11Y-04': 'Images have alt text',
  'GOV-01': 'Exceptions are written down',
};

const HEX = '#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})';
const CSS_HEX_RE = new RegExp(`(?<![\\w&-])${HEX}(?![\\w-])`, 'g');
const JS_HEX_RE = new RegExp(`(['"\`])${HEX}\\1`, 'g');
const COLOR_FN_RE = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/g;
const JS_COLOR_FN_RE = /(['"`])[^'"`]*\b(?:rgba?|hsla?|hwb|oklch)\(/g;
const PX_RE = /(?<![\w.-])(-?\d*\.?\d+)px\b/g;
const JS_PX_STRING_RE = /(['"`])\s*(-?\d*\.?\d+px(?:\s+-?\d*\.?\d+px)*)\s*\1/g;
const JS_NUMERIC_STYLE_RE =
  /\b(padding|margin|gap|rowGap|columnGap|top|right|bottom|left|inset|width|height|minWidth|minHeight|maxWidth|maxHeight|borderRadius|fontSize)(?:Top|Right|Bottom|Left|Inline|Block)?\s*:\s*(-?\d+(?:\.\d+)?)(?![\w.%])/g;
const COLOR_PROPS_RE =
  /\b(color|background(?:-color)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|text-decoration-color|caret-color|accent-color)\s*:\s*([^;{}]+)/g;
const NAMED_COLORS = new Set([
  'black', 'white', 'red', 'green', 'blue', 'yellow', 'orange', 'purple', 'pink',
  'gray', 'grey', 'silver', 'maroon', 'navy', 'teal', 'olive', 'lime', 'aqua',
  'fuchsia', 'brown', 'gold', 'indigo', 'violet', 'tomato', 'coral', 'crimson',
]);
const IGNORE_RE = /design-rules-ignore(-next-line)?\s+((?:[A-Z0-9]+-\d+[\s,]*)+)(?:(?:--|:)\s*(.*?))?\s*(?:\*\/|\}|$)/;

/** Replace CSS block comments with spaces, keeping line numbers intact. */
export function stripCssComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}

/**
 * Read "design-rules-ignore" comments. Returns a function that says whether a
 * rule is waived on a given line, plus findings for waivers without a reason.
 */
function readWaivers(file, lines) {
  /** @type {Map<number, Set<string>>} */
  const waived = new Map();
  /** @type {Finding[]} */
  const findings = [];
  lines.forEach((text, i) => {
    const m = IGNORE_RE.exec(text);
    if (!m) return;
    const ids = m[2].split(/[\s,]+/).filter(Boolean);
    const reason = (m[3] ?? '').trim();
    const target = m[1] ? i + 2 : i + 1;
    if (!reason) {
      findings.push({
        rule: 'GOV-01',
        severity: 'error',
        file,
        line: i + 1,
        message: `Exception for ${ids.join(', ')} has no reason. Write one after "--", e.g. "design-rules-ignore${m[1] ?? ''} ${ids[0]} -- why this is needed".`,
      });
      return;
    }
    const set = waived.get(target) ?? new Set();
    ids.forEach((id) => set.add(id));
    waived.set(target, set);
  });
  return { isWaived: (rule, line) => waived.get(line)?.has(rule) ?? false, findings };
}

/** Shared px logic for CSS and JS. */
function checkPx(value, push, ctx) {
  const n = Math.abs(Number(value));
  if (n === 0) return;
  const spaceVar = ctx.spacingPx.get(n);
  const tokenVar = ctx.tokenPx.get(n);
  if (spaceVar || tokenVar) {
    const v = spaceVar ?? tokenVar;
    const sign = Number(value) < 0 ? `calc(-1 * var(${v}))` : `var(${v})`;
    push('TOK-02', 'warning', `${value}px matches a token. Use ${sign} so it follows the scale if the scale changes.`);
  } else {
    const scale = [...ctx.spacingPx.keys()].sort((a, b) => a - b).join(', ');
    push('TOK-02', 'error', `${value}px is not on the spacing scale (${scale}). Pick the nearest space token or ask design to add one.`);
  }
}

/**
 * @param {string} file  path relative to the repo root
 * @param {string} line
 * @param {(rule: string, severity: Severity, message: string) => void} push
 * @param {RuleContext} ctx
 */
function checkCssLine(file, line, push, ctx) {
  const isSelector = /\{\s*$/.test(line) && !/:\s*[^{]*;/.test(line);
  const isAtRule = /^\s*@(media|container|supports)/.test(line);
  if (isSelector || isAtRule) return;

  for (const m of line.matchAll(CSS_HEX_RE)) {
    push('TOK-01', 'error', `Hardcoded color ${m[0]}. Use a semantic color token such as var(--fw-color-text-default).`);
  }
  for (const m of line.matchAll(COLOR_FN_RE)) {
    push('TOK-01', 'error', `Hardcoded color ${m[0]}...). Use a semantic color token.`);
  }
  for (const m of line.matchAll(COLOR_PROPS_RE)) {
    const words = m[2].toLowerCase().split(/[\s,()]+/);
    const named = words.find((w) => NAMED_COLORS.has(w));
    if (named) push('TOK-01', 'error', `Named color "${named}" in ${m[1]}. Use a semantic color token.`);
  }
  if (line.includes(':')) {
    for (const m of line.matchAll(PX_RE)) checkPx(m[1], push, ctx);
  }
  if (/\bvar\(--fw-color-palette-/.test(line)) {
    push('TOK-04', 'error', 'Palette colors are for building semantic tokens. Use a semantic token (e.g. --fw-color-action-primary-bg) instead.');
  }

  const decl = /^\s*([a-z-]+)\s*:\s*(.+?)\s*;?\s*$/.exec(line);
  if (!decl) return;
  const [, prop, value] = decl;
  const usesToken = /^(?:var\(.*|inherit|initial|unset|none|0)$/.test(value);

  if (prop === 'font-size' && !usesToken && !/^(1em|100%)$/.test(value)) {
    push('TOK-03', 'error', `font-size: ${value} is not on the type scale. Use var(--fw-font-size-*).`);
  }
  if (prop === 'font-family' && !usesToken) {
    push('TOK-03', 'error', 'Use var(--fw-font-family-sans) or var(--fw-font-family-mono).');
  }
  if (prop === 'font-weight' && /^\d/.test(value)) {
    push('TOK-03', 'error', `font-weight: ${value}. Use var(--fw-font-weight-*).`);
  }
  if (prop === 'line-height' && /^\d/.test(value) && value !== '1') {
    push('TOK-03', 'warning', `line-height: ${value}. Prefer var(--fw-font-line-height-*).`);
  }
  if (prop === 'box-shadow' && !usesToken) {
    push('TOK-05', 'error', 'Custom shadow. Use var(--fw-shadow-sm|md|lg).');
  }
  if (/^(transition|transition-duration|animation|animation-duration)$/.test(prop) && /(?<![\w-])\d*\.?\d+m?s\b/.test(value)) {
    push('TOK-06', 'error', `Hardcoded duration in ${prop}. Use var(--fw-motion-duration-*), which is turned off for people who prefer reduced motion.`);
  }
}

function checkJsLine(file, line, push, ctx) {
  for (const m of line.matchAll(JS_HEX_RE)) {
    push('TOK-01', 'error', `Hardcoded color ${m[0]}. Use vars.color.* from src/tokens.`);
  }
  for (const _ of line.matchAll(JS_COLOR_FN_RE)) {
    push('TOK-01', 'error', 'Hardcoded rgb()/hsl() color in a string. Use vars.color.* from src/tokens.');
  }
  for (const m of line.matchAll(JS_PX_STRING_RE)) {
    for (const px of m[2].matchAll(PX_RE)) checkPx(px[1], push, ctx);
  }
  for (const m of line.matchAll(JS_NUMERIC_STYLE_RE)) {
    // React treats a bare number in these style props as px.
    checkPx(m[2], push, ctx);
  }
  if (/--fw-color-palette-|\b(?:vars|tokens)\.color\.palette\b/.test(line)) {
    push('TOK-04', 'error', 'Palette colors are for building semantic tokens. Use vars.color.<semantic> instead.');
  }
  if (/<img\b(?![^>]*\balt=)/.test(line)) {
    push('A11Y-04', 'error', '<img> without alt. Describe the image, or use alt="" if it is decorative.');
  }
}

/**
 * Check one source file.
 * @param {string} file  path relative to the repo root (used in messages)
 * @param {string} text  file contents
 * @param {RuleContext} ctx
 * @returns {Finding[]}
 */
export function checkSource(file, text, ctx) {
  const isCss = /\.css$/.test(file);
  const isJs = /\.(m?[jt]sx?|mdx)$/.test(file);
  if (!isCss && !isJs) return [];

  const rawLines = text.split('\n');
  const { isWaived, findings } = readWaivers(file, rawLines);
  const lines = isCss ? stripCssComments(text).split('\n') : rawLines;

  lines.forEach((line, i) => {
    const lineNo = i + 1;
    const push = (rule, severity, message) => {
      if (!isWaived(rule, lineNo)) findings.push({ rule, severity, file, line: lineNo, message });
    };
    if (isCss) checkCssLine(file, line, push, ctx);
    else checkJsLine(file, line, push, ctx);
  });

  return findings.sort((a, b) => a.line - b.line);
}
