// WCAG contrast helpers. Used so that whatever background colour is picked, text stays readable.

export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

export function luminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Dark green-black ink for light backgrounds, warm white for dark ones: whichever reads better. */
export function readableInk(bg, dark = '#1f302d', light = '#fff7e4') {
  return contrastRatio(bg, dark) >= contrastRatio(bg, light) ? dark : light;
}

/** Mix `hex` toward white (amount > 0) or black (amount < 0). */
export function shade(hex, amount) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const target = amount >= 0 ? 255 : 0;
  const t = Math.abs(amount);
  return toHex(rgb.map((v) => v + (target - v) * t));
}

export const MIN_BODY_CONTRAST = 4.5;
export const passesBodyContrast = (bg, ink) => contrastRatio(bg, ink) >= MIN_BODY_CONTRAST;
