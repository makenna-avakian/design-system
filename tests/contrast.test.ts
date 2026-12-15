import { describe, expect, it } from 'vitest';
import {
  composite,
  contrastRatio,
  floorRatio,
  parseColor,
  relativeLuminance,
  requiredRatio,
} from '../scripts/lib/contrast.mjs';

describe('parseColor', () => {
  it('reads 3-, 6- and 8-digit hex', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('#1B5E33')).toEqual({ r: 27, g: 94, b: 51, a: 1 });
    expect(parseColor('#00000080').a).toBeCloseTo(128 / 255, 5);
  });

  it('reads rgb() and rgba()', () => {
    expect(parseColor('rgb(10, 20, 30)')).toEqual({ r: 10, g: 20, b: 30, a: 1 });
    expect(parseColor('rgba(0, 0, 0, 0.5)').a).toBe(0.5);
    expect(parseColor('rgb(0 0 0 / 50%)').a).toBe(0.5);
  });

  it('rejects formats it cannot check', () => {
    expect(() => parseColor('tomato')).toThrow(/Unsupported color/);
  });
});

describe('relativeLuminance', () => {
  it('is 0 for black and 1 for white', () => {
    expect(relativeLuminance(parseColor('#000'))).toBe(0);
    expect(relativeLuminance(parseColor('#fff'))).toBeCloseTo(1, 10);
  });
});

describe('contrastRatio', () => {
  it('is 21:1 for black on white, either way round', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
  });

  it('is 1:1 for identical colors', () => {
    expect(contrastRatio('#777777', '#777777')).toBe(1);
  });

  it('matches known WCAG reference values', () => {
    // #767676 on white is the classic "lightest gray that passes AA" (4.54:1).
    expect(floorRatio(contrastRatio('#767676', '#ffffff'))).toBe(4.54);
    // #777777 on white just fails (4.47:1).
    expect(contrastRatio('#777777', '#ffffff')).toBeLessThan(4.5);
  });

  it('blends translucent text over its background first', () => {
    const blended = composite(parseColor('rgba(0, 0, 0, 0.5)'), parseColor('#ffffff'));
    expect(blended.r).toBeCloseTo(127.5, 5);
    expect(contrastRatio('rgba(0, 0, 0, 0.5)', '#ffffff')).toBeCloseTo(contrastRatio(blended, '#ffffff'), 10);
  });

  it('refuses translucent backgrounds, which have no single answer', () => {
    expect(() => contrastRatio('#000', 'rgba(255, 255, 255, 0.5)')).toThrow(/opaque/);
  });
});

describe('thresholds', () => {
  it('uses WCAG 2.1 AA minimums', () => {
    expect(requiredRatio('text')).toBe(4.5);
    expect(requiredRatio('large-text')).toBe(3);
    expect(requiredRatio('non-text')).toBe(3);
  });

  it('rounds down, so 4.499 never passes as 4.50', () => {
    expect(floorRatio(4.4999)).toBe(4.49);
  });
});
