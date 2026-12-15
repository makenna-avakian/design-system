import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, requiredRatio } from '../scripts/lib/contrast.mjs';
import { cssVarName, flattenTokens, resolveAll, resolveToken } from '../scripts/lib/tokens.mjs';

const tree = JSON.parse(readFileSync(new URL('../tokens/tokens.json', import.meta.url), 'utf8'));

describe('token references', () => {
  it('names CSS variables in kebab case', () => {
    expect(cssVarName('font.lineHeight.tight')).toBe('--fw-font-line-height-tight');
    expect(cssVarName('color.action.primary.bgHover')).toBe('--fw-color-action-primary-bg-hover');
  });

  it('follows chains of references', () => {
    const flat = flattenTokens({ a: '#111111', b: '{a}', c: { d: '{b}' } });
    expect(resolveToken('c.d', flat)).toBe('#111111');
  });

  it('reports unknown and circular references', () => {
    expect(() => resolveToken('x', flattenTokens({ x: '{nope}' }))).toThrow(/Unknown token "nope"/);
    expect(() => resolveToken('a', flattenTokens({ a: '{b}', b: '{a}' }))).toThrow(/Circular/);
  });

  it('skips $-prefixed documentation keys', () => {
    const flat = flattenTokens({ $meta: { note: 'hi' }, color: { $description: 'x', red: '#f00' } });
    expect([...flat.keys()]).toEqual(['color.red']);
  });
});

describe('tokens/tokens.json', () => {
  const resolved = resolveAll(flattenTokens(tree));

  it('resolves every token', () => {
    expect(resolved.size).toBeGreaterThan(50);
  });

  it('meets WCAG 2.1 AA for every declared contrast pair', () => {
    for (const pair of tree.$contrastPairs as Array<{ fg: string; bg: string; min?: number; kind?: 'text' | 'non-text' }>) {
      const ratio = contrastRatio(resolved.get(pair.fg)!, resolved.get(pair.bg)!);
      expect(ratio, `${pair.fg} on ${pair.bg}`).toBeGreaterThanOrEqual(pair.min ?? requiredRatio(pair.kind ?? 'text'));
    }
  });
});
