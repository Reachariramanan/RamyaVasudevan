// Pure helpers for blog posts: slugs, input cleaning, index entries. No I/O, so they are unit-tested.
import { randomBytes } from 'node:crypto';

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX = { title: 200, excerpt: 400, tag: 40, tags: 10, body: 200_000 };

export function isValidSlug(slug) {
  return typeof slug === 'string' && slug.length <= 80 && SLUG_RE.test(slug);
}

/** English titles become readable slugs. Tamil-only titles have no ASCII letters, so use a dated fallback. */
export function slugify(title, now = new Date()) {
  const base = String(title || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  if (base.length >= 3) return base;
  const d = now.toISOString().slice(0, 10).replace(/-/g, '');
  return `post-${d}-${randomBytes(2).toString('hex')}`;
}

export const newDraftId = () => `d${Date.now().toString(36)}${randomBytes(4).toString('hex')}`;
export const isDraftId = (id) => /^d[a-z0-9]{10,24}$/.test(String(id));

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function isoOrEmpty(v) {
  if (!v) return '';
  const t = new Date(v);
  return Number.isNaN(t.getTime()) ? '' : t.toISOString();
}

/** Accept only known fields, with length limits. Everything the browser sends is untrusted. */
export function cleanMeta(input = {}) {
  const tags = Array.isArray(input.tags) ? input.tags : [];
  const cover = str(input.cover, 300);
  return {
    title: str(input.title, MAX.title),
    slug: isValidSlug(input.slug) ? input.slug : '',
    excerpt: str(input.excerpt, MAX.excerpt),
    tags: [...new Set(tags.map((t) => str(t, MAX.tag)).filter(Boolean))].slice(0, MAX.tags),
    theme: /^[a-z0-9-]{1,40}$/.test(input.theme || '') ? input.theme : '',
    cover: cover.startsWith('/api/img/') ? cover : '', // only our own image URLs
    publishAt: isoOrEmpty(input.publishAt),
  };
}

export function cleanBody(body) {
  return typeof body === 'string' ? body.slice(0, MAX.body) : '';
}

export function readingMinutes(body) {
  const words = String(body || '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

/** Entry stored in blog/index.json for a published post. */
export function indexEntry(slug, meta, body) {
  return {
    slug,
    title: meta.title,
    excerpt: meta.excerpt,
    tags: meta.tags || [],
    theme: meta.theme || '',
    cover: meta.cover || '',
    date: meta.publishAt || meta.publishedAt,
    readingMinutes: readingMinutes(body),
  };
}

/** A post is visible to readers once its date has passed. This is what makes scheduling cron-free. */
export const isLive = (entry, now = Date.now()) => !!entry.date && new Date(entry.date).getTime() <= now;

export const sortNewestFirst = (entries) =>
  [...entries].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
