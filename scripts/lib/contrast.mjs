// WCAG 2.1 contrast math. No dependencies, so it runs in CI without `npm install`.
// Spec: https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio

/**
 * @typedef {{ r: number, g: number, b: number, a: number }} Rgba
 * Channels r/g/b are 0-255, alpha a is 0-1.
 */

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_RE = /^rgba?\(\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)$/i;

/**
 * Parse #rgb, #rgba, #rrggbb, #rrggbbaa, rgb() and rgba() strings.
 * @param {string} input
 * @returns {Rgba}
 */
export function parseColor(input) {
  const value = String(input).trim();

  const hex = HEX_RE.exec(value);
  if (hex) {
    let digits = hex[1];
    if (digits.length <= 4) {
      digits = digits
        .split('')
        .map((d) => d + d)
        .join('');
    }
    const r = parseInt(digits.slice(0, 2), 16);
    const g = parseInt(digits.slice(2, 4), 16);
    const b = parseInt(digits.slice(4, 6), 16);
    const a = digits.length === 8 ? parseInt(digits.slice(6, 8), 16) / 255 : 1;
    return { r, g, b, a };
  }

  const rgb = RGB_RE.exec(value);
  if (rgb) {
    const [, r, g, b, alpha] = rgb;
    let a = 1;
    if (alpha !== undefined) {
      a = alpha.endsWith('%') ? parseFloat(alpha) / 100 : parseFloat(alpha);
    }
    return { r: Number(r), g: Number(g), b: Number(b), a };
  }

  throw new Error(`Unsupported color format: "${input}". Use hex or rgb()/rgba().`);
}

/**
 * Blend a translucent foreground over an opaque background.
 * @param {Rgba} fg
 * @param {Rgba} bg
 * @returns {Rgba}
 */
export function composite(fg, bg) {
  if (fg.a >= 1) return fg;
  const mix = (f, b) => f * fg.a + b * (1 - fg.a);
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a: 1 };
}

/**
 * Relative luminance as defined by WCAG 2.1 (0 = black, 1 = white).
 * @param {Rgba} color
 * @returns {number}
 */
export function relativeLuminance({ r, g, b }) {
  const channel = (c) => {
    const s = c / 255;
    // WCAG 2.1 text says 0.03928; the sRGB spec says 0.04045. The difference
    // never changes a result at 8-bit precision, so we follow the sRGB spec.
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * Contrast ratio between two colors, from 1 (none) to 21 (black on white).
 * A translucent foreground is first blended over the background.
 * @param {string | Rgba} foreground
 * @param {string | Rgba} background
 * @returns {number}
 */
export function contrastRatio(foreground, background) {
  const bg = typeof background === 'string' ? parseColor(background) : background;
  const fgRaw = typeof foreground === 'string' ? parseColor(foreground) : foreground;
  if (bg.a < 1) {
    throw new Error('Background colors must be opaque to compute contrast.');
  }
  const fg = composite(fgRaw, bg);
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const [lighter, darker] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Minimum ratio WCAG 2.1 AA asks for.
 * @param {'text' | 'large-text' | 'non-text'} kind
 * @returns {number}
 */
export function requiredRatio(kind = 'text') {
  return kind === 'text' ? 4.5 : 3;
}

/**
 * Round down to two decimals so a 4.499 ratio never displays as "4.50" and passes.
 * @param {number} ratio
 * @returns {number}
 */
export function floorRatio(ratio) {
  return Math.floor(ratio * 100) / 100;
}
