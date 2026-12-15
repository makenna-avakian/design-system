// Reads rule headings from guidelines/GUIDELINES.md. Shared by the CI check, the AI
// reviewer and the Design Studio. Pure: no Node or browser APIs.

/** A rule ID: 2-5 capitals/digits, a dash, two digits. "BTN-01", "A11Y-04". */
export const RULE_ID_PATTERN = '[A-Z0-9]{2,5}-\\d{2}';
const HEADING_RE = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const LEADING_ID_RE = new RegExp(`^(${RULE_ID_PATTERN})\\b`);

/** Level of the headings that hold one rule each ("### BTN-01 ..."). */
export const RULE_HEADING_LEVEL = 3;

/**
 * @typedef {object} GuidelineHeading
 * @property {number} line   1-based
 * @property {number} level  number of #'s
 * @property {string} text   heading text without the #'s
 * @property {string | null} id  rule ID at the start of the heading, if any
 * @property {string} title  text after the ID
 */

/**
 * All headings, skipping fenced code blocks.
 * @param {string} markdown
 * @returns {GuidelineHeading[]}
 */
export function parseGuidelineHeadings(markdown) {
  const out = [];
  let inFence = false;
  markdown.split('\n').forEach((raw, i) => {
    if (/^\s*(```|~~~)/.test(raw)) inFence = !inFence;
    if (inFence) return;
    const m = HEADING_RE.exec(raw);
    if (!m) return;
    const text = m[2];
    const id = LEADING_ID_RE.exec(text)?.[1] ?? null;
    out.push({ line: i + 1, level: m[1].length, text, id, title: id ? text.slice(id.length).trim() : text });
  });
  return out;
}

/**
 * @typedef {object} GuidelineIssue
 * @property {number} line
 * @property {'duplicate-id' | 'missing-id'} kind
 * @property {string} message
 */

/**
 * Find duplicated rule IDs and rule headings without an ID.
 * @param {string} markdown
 * @returns {{ ids: string[], issues: GuidelineIssue[] }}
 */
export function validateGuidelines(markdown) {
  const headings = parseGuidelineHeadings(markdown);
  /** @type {GuidelineIssue[]} */
  const issues = [];
  /** @type {Map<string, number>} */
  const firstSeen = new Map();
  for (const h of headings) {
    if (h.id) {
      const first = firstSeen.get(h.id);
      if (first !== undefined) {
        issues.push({ line: h.line, kind: 'duplicate-id', message: `${h.id} is used twice (first on line ${first}). Give each rule its own ID.` });
      } else {
        firstSeen.set(h.id, h.line);
      }
    } else if (h.level === RULE_HEADING_LEVEL) {
      issues.push({ line: h.line, kind: 'missing-id', message: `Rule heading "${h.text}" has no ID. Start it with one, e.g. "### BTN-04 ${h.text}".` });
    }
  }
  return { ids: [...firstSeen.keys()], issues };
}
