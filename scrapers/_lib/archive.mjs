// Turns saved posts plus the knowledge file into the static files the site reads:
//   public/archive/manifest.json          months, counts per genre, the commonest tags
//   public/archive/months/<yyyy-mm>.json  card data only
//   public/archive/posts/fb-<id>.json     one post in full. These are also the durable store:
//                                         a post stays even if this PC's saved copy is lost.
//   public/archive/search.json            what search and tag filters need
//   public/archive/series/<id>.json       one playlist: every part, numbered, with its opening line
//   public/archive/seo.json               link previews and sitemap (read by the server)
//   public/archive/img/<hash>.*           pictures, each stored once
// Files are rewritten only when they change, so an update adds little to Git history.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sniffImage } from '../../api/_lib/images.js';
import { readingMinutes } from '../../api/_lib/posts.js';
import { ARCHIVE_PREFIX, TAG_KINDS, fold, monthOf, newestFirst, refOf } from '../../src/data/archive.js';
import { toMarkdown, makeTitle, makeExcerpt, shorten, normalize } from './text.mjs';
import { skipReason } from './import.mjs';
import { autoTag, findSeries } from './knowledge.mjs';

const URL_BASE = '/archive';
const TOP_TAGS = { concepts: 18, people: 12, places: 6, works: 8 };

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const listFiles = (dir) => (existsSync(dir) ? readdirSync(dir) : []);

function writeIfChanged(file, content) {
  const next = Buffer.isBuffer(content) ? content : Buffer.from(content);
  if (existsSync(file) && readFileSync(file).equals(next)) return false;
  writeFileSync(file, next);
  return true;
}

/**
 * Store one picture once, named after its bytes. `convert` returns
 * { full: { buf, ext }, thumb: { buf, ext } | null, w, h }.
 */
async function storePicture(source, imgDir, convert, stored) {
  const bytes = readFileSync(source);
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const known = stored.get(hash);
  if (known && existsSync(join(imgDir, known.src.split('/').pop()))) return known;

  const ext = sniffImage(bytes);
  if (!ext) throw new Error('not a WebP, JPEG or PNG');
  const { full, thumb, w, h } = await convert(bytes, ext);
  writeFileSync(join(imgDir, `${hash}.${full.ext}`), full.buf);
  if (thumb) writeFileSync(join(imgDir, `${hash}-t.${thumb.ext}`), thumb.buf);
  const src = `${URL_BASE}/img/${hash}.${full.ext}`;
  const picture = { src, thumb: thumb ? `${URL_BASE}/img/${hash}-t.${thumb.ext}` : src, w, h };
  stored.set(hash, picture);
  return picture;
}

/** The card shows the title already, so the excerpt starts after it when the title is the first line. */
function excerptAfter(title, text) {
  const [first, ...rest] = normalize(text).split('\n');
  const repeats = first.replace(/\s+/g, ' ').trim().startsWith(title.replace(/…$/, '')) && first.trim().length <= title.length + 2;
  return (repeats && makeExcerpt(rest.join('\n'))) || makeExcerpt(text);
}

/**
 * The line that tells one part of a serial from the next: the first words that are not the series
 * name, the part number or her own name.
 */
export function teaser(body, series) {
  const lines = String(body || '')
    .replace(/!\[\]\([^)]*\)/g, '')
    .replace(/<https?:[^>]*>/g, '')
    .replace(/\\$/gm, '')
    .replace(/\\([^\p{L}\p{N}\s])/gu, '$1')
    .split('\n');
  for (const line of lines) {
    let rest = line.replace(/^[\s#*_>]+/, '');
    if (findSeries(rest, { series }).series) rest = rest.replace(/^[^0-9]*[0-9]{1,3}/, '');
    rest = rest
      .replace(/ரம்யா வாசுதேவன்|(?:பகுதி|chapter)\s*[0-9]+/giu, '')
      .replace(/^[^\p{L}\p{N}"'“‘(]+/u, '')
      .replace(/[\s*_]+$/, '')
      .trim();
    const isName = (series.match || []).some((name) => rest.replace(/[^\p{L}\p{M}]/gu, '') === name.replace(/[^\p{L}\p{M}]/gu, ''));
    if (rest.length > 3 && !isName) return shorten(rest, 90);
  }
  return '';
}

const picturesMarkdown = (images) => images.slice(1).map((p) => `![](${p.src})`).join('\n\n');

async function recordFor(post, previous, { pictureFile, imgDir, convert, stored, warnings }) {
  const images = [];
  for (const url of post.images || []) {
    const file = pictureFile(url);
    if (!file) {
      warnings.push(`${post.url}: a picture is not saved on this computer`);
      continue;
    }
    try {
      const picture = await storePicture(file, imgDir, convert, stored);
      if (!images.some((p) => p.src === picture.src)) images.push(picture);
    } catch (e) {
      warnings.push(`${post.url}: a picture was left out (${e.message})`);
    }
  }
  // Never lose pictures a post already has just because the local copies have gone.
  const kept = images.length || !previous ? images : previous.images;
  const body = [toMarkdown(post.text), picturesMarkdown(kept)].filter(Boolean).join('\n\n');
  const title = makeTitle(post.text, post.createdAt);
  return {
    slug: `${ARCHIVE_PREFIX}${post.id}`,
    meta: {
      title,
      excerpt: excerptAfter(title, post.text),
      date: post.createdAt,
      cover: kept[0]?.src || '',
      source: { platform: 'facebook', url: post.url },
      minutes: readingMinutes(normalize(post.text)),
    },
    body,
    images: kept,
  };
}

const postId = (slug) => slug.slice(ARCHIVE_PREFIX.length);
const tagKeys = (entry) => TAG_KINDS.flatMap((kind) => (entry[kind] || []).map((id) => `${kind}:${id}`));

/** The three posts sharing the most tags; a shared person or book says more than a shared theme. */
function relatedTo(record, all, keysOf) {
  const mine = keysOf.get(record.slug);
  // Parts of its own series are already linked as previous and next, so suggest something else.
  return all
    .filter((other) => other !== record && !(record.meta.series && other.meta.series?.id === record.meta.series.id))
    .map((other) => {
      const shared = keysOf.get(other.slug).filter((k) => mine.includes(k));
      const score = shared.reduce((sum, k) => sum + (k.startsWith('concepts:') ? 1 : 3), 0);
      return { other, score: score + (score && other.meta.genre === record.meta.genre ? 0.5 : 0) };
    })
    .filter((s) => s.score >= 2)
    .sort((a, b) => b.score - a.score || newestFirst(a.other.meta, b.other.meta))
    .slice(0, 3)
    .map(({ other }) => ({ slug: other.slug, title: other.meta.title, date: other.meta.date }));
}

/**
 * Build or update the archive in `outDir`. Posts are the scraper's shape; `knowledge` is updated
 * in place with entries for posts nobody has catalogued yet.
 */
export async function buildArchive({ posts, knowledge, outDir, pictureFile, convert }) {
  const postsDir = join(outDir, 'posts');
  const monthsDir = join(outDir, 'months');
  const imgDir = join(outDir, 'img');
  const seriesDir = join(outDir, 'series');
  for (const dir of [postsDir, monthsDir, imgDir, seriesDir]) mkdirSync(dir, { recursive: true });

  const warnings = [];
  const autoTagged = [];
  const records = new Map(listFiles(postsDir).filter((f) => f.endsWith('.json')).map((f) => {
    const record = readJson(join(postsDir, f));
    return [record.slug, record];
  }));
  const stored = new Map([...records.values()].flatMap((r) => r.images)
    .map((p) => [p.src.split('/').pop().split('.')[0], p]));

  for (const post of posts) {
    const slug = `${ARCHIVE_PREFIX}${post.id}`;
    if (skipReason(post) || knowledge.posts[post.id]?.hidden) continue;
    records.set(slug, await recordFor(post, records.get(slug), { pictureFile, imgDir, convert, stored, warnings }));
    if (!knowledge.posts[post.id]) {
      knowledge.posts[post.id] = autoTag(post.text, knowledge.labels, knowledge.series);
      autoTagged.push(post.url);
    }
  }
  for (const [slug] of records) if (knowledge.posts[postId(slug)]?.hidden) records.delete(slug);

  const all = [...records.values()].sort((a, b) => newestFirst(a.meta, b.meta) || a.slug.localeCompare(b.slug));
  const keysOf = new Map();
  const label = (key) => {
    const [kind, id] = key.split(':');
    return knowledge.labels[kind]?.[id] || { en: id, ta: '' };
  };
  for (const record of all) {
    const entry = knowledge.posts[postId(record.slug)] || autoTag(record.body, knowledge.labels);
    keysOf.set(record.slug, tagKeys(entry));
    record.meta.genre = entry.genre;
    record.meta.type = entry.type;
    record.meta.summary = entry.summary;
    record.meta.topics = tagKeys(entry).map((key) => ({ key, ...label(key) }));
    const series = knowledge.series?.[entry.series];
    if (series) record.meta.series = { id: entry.series, ta: series.ta, en: series.en, part: entry.part };
    else delete record.meta.series;
    delete record.series;
  }

  // Playlists: parts in the order she numbered them, with each post linked to its neighbours.
  const playlists = new Map();
  for (const record of all) {
    if (!record.meta.series) continue;
    const { id } = record.meta.series;
    if (!playlists.has(id)) playlists.set(id, []);
    playlists.get(id).push(record);
  }
  for (const parts of playlists.values()) {
    parts.sort((a, b) => a.meta.series.part - b.meta.series.part || newestFirst(b.meta, a.meta));
    const link = (r) => (r ? { slug: r.slug, title: r.meta.title, part: r.meta.series.part } : null);
    parts.forEach((record, i) => { record.series = { count: parts.length, prev: link(parts[i - 1]), next: link(parts[i + 1]) }; });
  }
  // The series with the newest part comes first.
  const latest = (parts) => Math.max(...parts.map((r) => Date.parse(r.meta.date)));
  const ordered = [...playlists].sort((a, b) => latest(b[1]) - latest(a[1]));
  for (const record of all) record.related = relatedTo(record, all, keysOf);

  let written = 0;
  const write = (file, data) => { if (writeIfChanged(file, `${JSON.stringify(data)}\n`)) written++; };

  for (const record of all) write(join(postsDir, `${record.slug}.json`), record);

  const months = new Map();
  for (const { slug, meta, images } of all) {
    const m = monthOf(meta.date);
    if (!months.has(m)) months.set(m, []);
    months.get(m).push({
      slug,
      date: meta.date,
      genre: meta.genre,
      title: meta.title,
      excerpt: meta.excerpt,
      cover: images[0]?.thumb || '',
      minutes: meta.minutes,
      ...(meta.series ? { series: { id: meta.series.id, ta: meta.series.ta, part: meta.series.part } } : {}),
      images: images.map(({ src, thumb }) => ({ src, thumb })),
    });
  }
  for (const [m, list] of months) write(join(monthsDir, `${m}.json`), list);

  const counts = {};
  for (const keys of keysOf.values()) for (const key of keys) counts[key] = (counts[key] || 0) + 1;
  const top = TAG_KINDS.flatMap((kind) => Object.entries(counts)
    .filter(([key, n]) => key.startsWith(`${kind}:`) && n > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, TOP_TAGS[kind])
    .map(([key, count]) => ({ key, ...label(key), count })));

  // Each series is listed under the genre most of its parts have.
  const mainGenre = (parts) => {
    const n = {};
    for (const r of parts) n[r.meta.genre] = (n[r.meta.genre] || 0) + 1;
    return Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
  };

  write(join(outDir, 'manifest.json'), {
    total: all.length,
    months: [...months].sort((a, b) => b[0].localeCompare(a[0])).map(([m, list]) => ({
      m,
      count: list.length,
      pictures: list.reduce((n, p) => n + p.images.length, 0),
      genres: list.reduce((acc, p) => ({ ...acc, [p.genre]: (acc[p.genre] || 0) + 1 }), {}),
    })),
    tags: top,
    series: ordered.map(([id, parts]) => ({
      id,
      ta: knowledge.series[id].ta,
      en: knowledge.series[id].en,
      about: knowledge.series[id].about || '',
      count: parts.length,
      genre: mainGenre(parts),
      cover: parts.find((r) => r.images.length)?.images[0].thumb || '',
    })),
  });

  for (const [id, parts] of ordered) {
    write(join(seriesDir, `${id}.json`), parts.map((r) => ({
      slug: r.slug, part: r.meta.series.part, date: r.meta.date, line: teaser(r.body, knowledge.series[id]),
    })));
  }

  write(join(outDir, 'search.json'), {
    labels: Object.fromEntries(Object.keys(counts).sort().map((key) => [key, [label(key).en, label(key).ta]])),
    rows: all.map(({ slug, meta }) => [
      refOf(meta.date, slug),
      meta.genre,
      keysOf.get(slug),
      fold([meta.title, meta.excerpt, meta.summary, meta.series?.ta, meta.series?.en, ...meta.topics.flatMap((t) => [t.en, t.ta])].join(' ')),
    ]),
  });

  write(join(outDir, 'seo.json'), Object.fromEntries(all.map(({ slug, meta }) => [slug, [meta.title, meta.excerpt, meta.cover, meta.date]])));

  // Remove what no longer belongs: hidden posts, emptied months, pictures nothing uses.
  const used = new Set(all.flatMap((r) => r.images.flatMap((p) => [p.src, p.thumb])).map((u) => u.split('/').pop()));
  const stale = [
    ...listFiles(postsDir).filter((f) => !records.has(f.replace(/\.json$/, ''))).map((f) => join(postsDir, f)),
    ...listFiles(monthsDir).filter((f) => !months.has(f.replace(/\.json$/, ''))).map((f) => join(monthsDir, f)),
    ...listFiles(imgDir).filter((f) => !used.has(f)).map((f) => join(imgDir, f)),
    ...listFiles(seriesDir).filter((f) => !playlists.has(f.replace(/\.json$/, ''))).map((f) => join(seriesDir, f)),
  ];
  for (const file of stale) rmSync(file);

  return { posts: all.length, pictures: used.size, written, removed: stale.length, autoTagged, warnings };
}
