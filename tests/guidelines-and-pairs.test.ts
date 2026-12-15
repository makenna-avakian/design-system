import { describe, expect, it } from 'vitest';
import { checkContrastPairs, referenceChain, tokensInFailingPairs, uncoveredTextTokens } from '../scripts/lib/contrast-pairs.mjs';
import { parseGuidelineHeadings, validateGuidelines } from '../scripts/lib/guidelines.mjs';
import { flattenTokens } from '../scripts/lib/tokens.mjs';
import { isSafeHref, parseInline, parseMarkdown } from '../src/studio/markdown';

describe('guideline validation', () => {
  const doc = [
    '# Guidelines',
    '## Buttons',
    '### BTN-01 One primary button per view',
    '### BTN-02 Labels are verbs',
    '### Keep it short',
    '### BTN-01 Another rule',
    '```',
    '### Not a heading, inside code',
    '```',
  ].join('\n');

  it('reads IDs and titles from headings, ignoring code blocks', () => {
    const headings = parseGuidelineHeadings(doc);
    expect(headings.map((h) => h.id)).toEqual([null, null, 'BTN-01', 'BTN-02', null, 'BTN-01']);
    expect(headings[2]?.title).toBe('One primary button per view');
  });

  it('flags duplicated IDs and rule headings without an ID', () => {
    const { ids, issues } = validateGuidelines(doc);
    expect(ids).toEqual(['BTN-01', 'BTN-02']);
    expect(issues.map((i) => [i.line, i.kind])).toEqual([
      [5, 'missing-id'],
      [6, 'duplicate-id'],
    ]);
  });

  it('does not flag section headings', () => {
    expect(validateGuidelines('## Buttons\n### BTN-01 Rule').issues).toEqual([]);
  });
});

describe('contrast pairs', () => {
  const flat = flattenTokens({
    color: {
      palette: { light: '#EEEEEE', dark: '#111111', mid: '#999999' },
      text: { default: '{color.palette.dark}', muted: '{color.palette.mid}', extra: '{color.palette.dark}' },
      surface: { default: '{color.palette.light}' },
    },
  });
  const pairs = [
    { fg: 'color.text.default', bg: 'color.surface.default' },
    { fg: 'color.text.muted', bg: 'color.surface.default', usage: 'Hints' },
    { fg: 'color.text.muted', bg: 'color.surface.default', kind: 'non-text' as const },
    { fg: 'color.text.missing', bg: 'color.surface.default' },
  ];
  const results = checkContrastPairs(pairs, flat);

  it('passes, fails and cites the right rule', () => {
    expect(results.map((r) => [r.pass, r.rule, r.required])).toEqual([
      [true, 'A11Y-01', 4.5],
      [false, 'A11Y-01', 4.5],
      [false, 'A11Y-02', 3],
      [false, 'A11Y-01', 4.5],
    ]);
    expect(results[3]?.ratio).toBeNull();
    expect(results[3]?.error).toMatch(/Unknown token/);
  });

  it('follows references to find every token behind a failing pair', () => {
    expect(referenceChain('color.text.muted', flat)).toEqual(['color.text.muted', 'color.palette.mid']);
    const flagged = tokensInFailingPairs(results, flat);
    expect(flagged.has('color.palette.mid')).toBe(true);
    expect(flagged.has('color.palette.light')).toBe(true);
    expect(flagged.has('color.palette.dark')).toBe(false);
  });

  it('lists text colors without a pair', () => {
    expect(uncoveredTextTokens(pairs, [], flat.keys())).toEqual(['color.text.extra']);
    expect(uncoveredTextTokens(pairs, [{ token: 'color.text.extra' }], flat.keys())).toEqual([]);
  });
});

describe('markdown preview', () => {
  it('parses headings, lists, tables and inline formatting', () => {
    const blocks = parseMarkdown('### BTN-01 Title\n\n- one\n- **two**\n\n| A | B |\n| --- | --- |\n| 1 | `x` |\n\n*Why:* because.');
    expect(blocks.map((b) => b.type)).toEqual(['heading', 'list', 'table', 'paragraph']);
    expect(blocks[0]).toMatchObject({ type: 'heading', level: 3, line: 1 });
  });

  it('keeps raw HTML as plain text', () => {
    expect(parseInline('<img src=x onerror=alert(1)>')).toEqual([{ type: 'text', text: '<img src=x onerror=alert(1)>' }]);
  });

  it('only allows safe links', () => {
    expect(isSafeHref('https://www.w3.org/TR/WCAG21/')).toBe(true);
    expect(isSafeHref('#tok-01')).toBe(true);
    expect(isSafeHref('javascript:alert(1)')).toBe(false);
  });
});
