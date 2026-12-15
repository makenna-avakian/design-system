import { describe, expect, it } from 'vitest';
import {
  applyTokenEdits,
  cssVariables,
  diffLineCounts,
  flattenTokens,
  flatWithEdits,
  formatLength,
  groupTokens,
  guidelinesPullRequestSummary,
  locateTokenValues,
  parseDraft,
  parseLength,
  pruneEdits,
  ruleIdChanges,
  summarizeTokenChanges,
  tokensPullRequestSummary,
  toColorInputValue,
  withAlphaOf,
} from '../src/studio/model';

const SOURCE = `{
  "$meta": { "note": "keep me" },

  "color": {
    "palette": {
      "ink": { "100": "#EEEEEE", "900": "#111111" },
      "scrim": "#11111199"
    },
    "text": {
      "$description": "Text colors",
      "default": "{color.palette.ink.900}"
    }
  },
  "space": { "4": "16px" },
  "font": { "size": { "md": "1rem" } },
  "zIndex": { "modal": 1000 },
  "$contrastPairs": [
    { "fg": "color.text.default", "bg": "color.palette.ink.100" }
  ]
}
`;

describe('editing tokens.json in place', () => {
  it('finds every token value but skips $ keys and arrays', () => {
    const paths = [...locateTokenValues(SOURCE).keys()];
    expect(paths).toEqual([...flattenTokens(JSON.parse(SOURCE)).keys()]);
    expect(paths).not.toContain('$meta.note');
  });

  it('changes only the edited values, keeping formatting, $ keys and key order', () => {
    const out = applyTokenEdits(SOURCE, {
      'color.palette.ink.900': '#222222',
      'color.text.default': '{color.palette.ink.100}',
      'space.4': '20px',
    });
    const expected = SOURCE.replace('"900": "#111111"', '"900": "#222222"')
      .replace('"default": "{color.palette.ink.900}"', '"default": "{color.palette.ink.100}"')
      .replace('"4": "16px"', '"4": "20px"');
    expect(out).toBe(expected);
  });

  it('keeps numbers as numbers', () => {
    expect(applyTokenEdits(SOURCE, { 'zIndex.modal': '1200' })).toContain('"modal": 1200');
  });

  it('returns the original text untouched when there are no edits', () => {
    expect(applyTokenEdits(SOURCE, {})).toBe(SOURCE);
  });

  it('agrees with flattening the edited file', () => {
    const edits = { 'color.palette.ink.100': '#FAFAFA', 'font.size.md': '1.125rem' };
    const viaText = flattenTokens(JSON.parse(applyTokenEdits(SOURCE, edits)));
    expect([...flatWithEdits(flattenTokens(JSON.parse(SOURCE)), edits)]).toEqual([...viaText]);
  });

  it('rejects unknown tokens', () => {
    expect(() => applyTokenEdits(SOURCE, { 'color.nope': '#000000' })).toThrow(/Unknown token/);
  });
});

describe('edit helpers', () => {
  const original = flattenTokens(JSON.parse(SOURCE));

  it('drops edits that match the original or unknown paths', () => {
    expect(pruneEdits(original, { 'space.4': '16px', 'space.9': '1px', 'font.size.md': '2rem' })).toEqual({
      'font.size.md': '2rem',
    });
  });

  it('summarizes changes as old -> new', () => {
    expect(summarizeTokenChanges(original, { 'space.4': '24px', 'font.size.md': '1rem' })).toEqual([
      { path: 'space.4', from: '16px', to: '24px' },
    ]);
  });

  it('builds CSS variables with the same names and references as tokens.css', () => {
    const vars = cssVariables(original);
    expect(vars['--fw-color-text-default']).toBe('var(--fw-color-palette-ink-900)');
    expect(vars['--fw-space-4']).toBe('16px');
  });

  it('groups palette colors, semantic references and number scales', () => {
    const groups = groupTokens(original);
    expect(groups.palette).toEqual(['color.palette.ink.100', 'color.palette.ink.900', 'color.palette.scrim']);
    expect(groups.semantic).toEqual(['color.text.default']);
    expect(groups.scales.find((s) => s.prefix === 'space.')?.paths).toEqual(['space.4']);
    expect(groups.scales.find((s) => s.prefix === 'font.size.')?.paths).toEqual(['font.size.md']);
  });

  it('converts colors for the color picker and keeps alpha', () => {
    expect(toColorInputValue('#ABC')).toBe('#aabbcc');
    expect(toColorInputValue('#11111199')).toBe('#111111');
    expect(withAlphaOf('#334455', '#11111199')).toBe('#33445599');
    expect(withAlphaOf('#334455', '#111111')).toBe('#334455');
  });

  it('parses and formats lengths', () => {
    expect(parseLength('0.875rem')).toEqual({ value: 0.875, unit: 'rem' });
    expect(parseLength('auto')).toBeNull();
    expect(formatLength(0.1 + 0.2, 'rem')).toBe('0.3rem');
  });
});

describe('guideline diffs', () => {
  it('counts added and removed lines', () => {
    expect(diffLineCounts('a\nb\nc', 'a\nb\nc')).toEqual({ added: 0, removed: 0 });
    expect(diffLineCounts('a\nb\nc', 'a\nB\nc\nd')).toEqual({ added: 2, removed: 1 });
    expect(diffLineCounts('a\nb\nc', 'a\nc')).toEqual({ added: 0, removed: 1 });
  });

  it('lists rule IDs added and removed', () => {
    expect(ruleIdChanges(['BTN-01', 'BTN-02'], ['BTN-01', 'BTN-04'])).toEqual({ added: ['BTN-04'], removed: ['BTN-02'] });
  });
});

describe('stored drafts', () => {
  it('ignores missing or malformed drafts', () => {
    expect(parseDraft(null)).toBeNull();
    expect(parseDraft('not json')).toBeNull();
    expect(parseDraft('{"version":2}')).toBeNull();
  });

  it('keeps only string edits', () => {
    const draft = parseDraft(JSON.stringify({ version: 1, tokenEdits: { a: 'x', b: 3 }, guidelines: null }));
    expect(draft?.tokenEdits).toEqual({ a: 'x' });
    expect(draft?.guidelines).toBeNull();
  });
});

describe('pull request descriptions', () => {
  const change = { path: 'color.text.muted', from: '{color.palette.ink.500}', to: '{color.palette.ink.400}' };
  const pair = { fg: 'color.text.muted', bg: 'color.surface.default' };

  it('lists token changes, says contrast passes, and asks for the reason', () => {
    const text = tokensPullRequestSummary([change], [{ pass: true, ratio: 5.2, required: 4.5, rule: 'A11Y-01', pair }]);
    expect(text).toContain('`color.text.muted`: `{color.palette.ink.500}` → `{color.palette.ink.400}`');
    expect(text).toContain('all 1 declared pairs pass');
    expect(text).toContain('**Why:**');
  });

  it('names failing pairs and that CI will fail', () => {
    const text = tokensPullRequestSummary([change], [{ pass: false, ratio: 3.39, required: 4.5, rule: 'A11Y-01', pair }]);
    expect(text).toContain('1 of 1 declared pairs fail');
    expect(text).toContain('3.39:1, needs 4.5:1 (A11Y-01)');
    expect(text).toContain('CI will fail');
  });

  it('summarizes guideline edits and rule ID changes', () => {
    const text = guidelinesPullRequestSummary({ added: 3, removed: 1 }, { added: ['BTN-04'], removed: ['CNT-02'] });
    expect(text).toContain('3 lines added, 1 removed');
    expect(text).toContain('New rules: BTN-04');
    expect(text).toContain('Removed rules: CNT-02');
  });
});
