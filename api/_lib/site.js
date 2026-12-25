// Validation for the small site-wide JSON documents: settings, media library, featured carousel items.
import { randomBytes } from 'node:crypto';

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const httpUrl = (v, max = 500) => {
  const s = str(v, max);
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
};

export const MEDIA_TYPES = ['interview', 'speech', 'talk', 'podcast', 'press', 'video'];

// Same rule as the browser (src/lib/siteTheme.js): the page text colour must stay readable (WCAG >= 7:1).
const INK = '#1f302d';
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function isReadableBackground(hex) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex || '')) return false;
  const [hi, lo] = [luminance(hex), luminance(INK)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05) >= 7;
}

export function cleanSettings(input = {}) {
  return {
    background: isReadableBackground(input.background) ? input.background.toLowerCase() : '',
    defaultTheme: /^[a-z0-9-]{1,40}$/.test(input.defaultTheme || '') ? input.defaultTheme : '',
  };
}

export function cleanMediaItem(input = {}) {
  const url = httpUrl(input.url);
  if (!url) return null;
  const title = str(input.title, 200);
  if (!title) return null;
  const date = str(input.date, 40);
  return {
    id: /^[a-z0-9-]{4,40}$/.test(input.id || '') ? input.id : `m-${randomBytes(5).toString('hex')}`,
    type: MEDIA_TYPES.includes(input.type) ? input.type : 'video',
    title,
    url,
    source: str(input.source, 100),
    description: str(input.description, 400),
    date: Number.isNaN(new Date(date).getTime()) ? '' : date,
    thumb: httpUrl(input.thumb),
    tags: (Array.isArray(input.tags) ? input.tags : []).map((t) => str(t, 40)).filter(Boolean).slice(0, 10),
  };
}

export function cleanMediaList(input) {
  const list = Array.isArray(input) ? input : [];
  const seen = new Set();
  const out = [];
  for (const raw of list.slice(0, 500)) {
    const item = cleanMediaItem(raw);
    if (item && !seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

/** Items Ramya pins to the front of the home-page carousel. */
export function cleanFeatured(input) {
  const list = Array.isArray(input) ? input : [];
  return list
    .slice(0, 12)
    .map((f) => ({ kind: f?.kind === 'media' ? 'media' : 'post', ref: str(f?.ref, 120) }))
    .filter((f) => f.ref);
}

/** YouTube video id from the usual URL shapes; null for anything else. */
export function youtubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    let id = null;
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v');
      else {
        const m = /^\/(?:embed|shorts|live|v)\/([^/?]+)/.exec(u.pathname);
        id = m ? m[1] : null;
      }
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
