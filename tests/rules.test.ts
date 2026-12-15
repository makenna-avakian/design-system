import { describe, expect, it } from 'vitest';
import { checkSource } from '../scripts/lib/rules.mjs';

const ctx = {
  spacingPx: new Map([
    [4, '--fw-space-1'],
    [8, '--fw-space-2'],
    [16, '--fw-space-4'],
  ]),
  tokenPx: new Map([[44, '--fw-size-touch-target']]),
};

const rulesIn = (file: string, text: string) => checkSource(file, text, ctx).map((f) => `${f.rule}:${f.severity}`);

describe('design rule checks', () => {
  it('passes token-only CSS', () => {
    expect(rulesIn('a.css', '.a {\n  color: var(--fw-color-text-default);\n  padding: var(--fw-space-4);\n}')).toEqual([]);
  });

  it('flags hardcoded colors (TOK-01)', () => {
    expect(rulesIn('a.css', '.a { color: #ff0000; }')).toContain('TOK-01:error');
    expect(rulesIn('a.css', '.a { background: rgba(0, 0, 0, 0.5); }')).toContain('TOK-01:error');
    expect(rulesIn('a.tsx', "const s = { color: '#fff' };")).toContain('TOK-01:error');
  });

  it('errors on off-scale px and warns on raw on-scale px (TOK-02)', () => {
    expect(rulesIn('a.css', '.a { padding: 13px; }')).toEqual(['TOK-02:error']);
    expect(rulesIn('a.css', '.a { padding: 16px; }')).toEqual(['TOK-02:warning']);
    expect(rulesIn('a.tsx', 'const s = { padding: 13 };')).toEqual(['TOK-02:error']);
  });

  it('flags palette use in components (TOK-04)', () => {
    expect(rulesIn('a.css', '.a { color: var(--fw-color-palette-fern-700); }')).toEqual(['TOK-04:error']);
  });

  it('flags hardcoded durations (TOK-06)', () => {
    expect(rulesIn('a.css', '.a {\n  transition: opacity 200ms ease;\n}')).toEqual(['TOK-06:error']);
  });

  it('flags images without alt (A11Y-04)', () => {
    expect(rulesIn('a.tsx', '<img src="x.png" />')).toEqual(['A11Y-04:error']);
    expect(rulesIn('a.tsx', '<img src="x.png" alt="" />')).toEqual([]);
  });

  it('honours written-down exceptions and rejects ones without a reason (GOV-01)', () => {
    const waived = '/* design-rules-ignore-next-line TOK-02 -- hairline divider */\n.a { height: 1px; }';
    expect(rulesIn('a.css', waived)).toEqual([]);
    const noReason = '/* design-rules-ignore-next-line TOK-02 */\n.a { height: 1px; }';
    expect(rulesIn('a.css', noReason)).toEqual(['GOV-01:error', 'TOK-02:error']);
  });
});
