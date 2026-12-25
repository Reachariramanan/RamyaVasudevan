// Applies the site background colour Ramya chose. The last value is cached in localStorage and
// applied before first paint so the page never flashes the default colour.
import { content } from './api.js';
import { contrastRatio, shade } from './contrast.js';

const KEY = 'rv.site.settings';
const INK = '#1f302d'; // body text colour in site.css; backgrounds must keep it readable
export const MIN_INK_CONTRAST = 7;

export const isReadableBackground = (hex) => /^#[0-9a-f]{6}$/i.test(hex) && contrastRatio(hex, INK) >= MIN_INK_CONTRAST;

export function applySiteSettings(settings) {
  const root = document.documentElement;
  const bg = settings?.background;
  if (bg && isReadableBackground(bg)) {
    root.style.setProperty('--paper', bg);
    root.style.setProperty('--paper-soft', shade(bg, 0.35));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', bg);
  } else {
    root.style.removeProperty('--paper');
    root.style.removeProperty('--paper-soft');
  }
}

export function loadCachedSettings() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}

export async function refreshSiteSettings() {
  try {
    const settings = await content.settings();
    localStorage.setItem(KEY, JSON.stringify(settings));
    applySiteSettings(settings);
    return settings;
  } catch {
    return null; // keep whatever is applied; the site works without the API
  }
}
