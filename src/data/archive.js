// Rules shared by the archive builder and the site: which month a post is filed under, which
// months a page needs, and how search and tag filters match. Pure functions, unit-tested.

export const ARCHIVE_PREFIX = 'fb-';
export const isArchiveSlug = (slug) => /^fb-\d{5,30}$/.test(String(slug));

export const TAG_KINDS = ['concepts', 'people', 'places', 'works'];

// Her dates, not UTC: an early-morning post in India would otherwise be filed a day early.
export const indiaDay = (iso) => new Date(Date.parse(iso) + 5.5 * 3600_000).toISOString().slice(0, 10);
export const monthOf = (iso) => indiaDay(iso).slice(0, 7);

/** A short pointer to a post: "2024-05-03:fb-123". Sorts by date; the month is its first 7 letters. */
export const refOf = (iso, slug) => `${indiaDay(iso)}:${slug}`;
export const refMonth = (ref) => ref.slice(0, 7);
export const refSlug = (ref) => ref.slice(ref.indexOf(':') + 1);

export const newestFirst = (a, b) => Date.parse(b.date) - Date.parse(a.date);

export const pageCount = (total, size) => Math.max(1, Math.ceil(total / size));

/**
 * Buckets are [{ m: '2024-05', count }] newest first. Returns the slice of each month that falls
 * on the page, so only those month files have to be downloaded.
 */
export function pageSegments(buckets, page, size) {
  const start = (page - 1) * size;
  const end = start + size;
  const out = [];
  let seen = 0;
  for (const { m, count } of buckets) {
    const from = Math.max(0, start - seen);
    const to = Math.min(count, end - seen);
    if (from < to) out.push({ m, from, to });
    seen += count;
    if (seen >= end) break;
  }
  return out;
}

/** Month counts from the archive with other posts' counts added in, newest month first. */
export function mergeBuckets(months, extraByMonth, countOf) {
  const counts = new Map(months.map((month) => [month.m, countOf(month)]));
  for (const [m, n] of Object.entries(extraByMonth)) counts.set(m, (counts.get(m) || 0) + n);
  return [...counts]
    .map(([m, count]) => ({ m, count }))
    .filter((b) => b.count > 0)
    .sort((a, b) => b.m.localeCompare(a.m));
}

export const fold = (text) => String(text || '').normalize('NFC').toLowerCase();

/**
 * Rows are [ref, genre, tagKeys, text]. Every word of the query must appear; genre and tag narrow
 * further. Returns refs, newest first.
 */
export function filterRows(rows, { q = '', tag = '', genre = '' } = {}) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  return rows
    .filter(([, g, tags, text]) => (!genre || g === genre)
      && (!tag || tags.includes(tag))
      && words.every((w) => text.includes(w)))
    .map(([ref]) => ref)
    .sort((a, b) => b.localeCompare(a));
}

// ---- Pages. `loadMonth` fetches one month file, so only the months on screen are downloaded.
// `extra` are posts written in /admin, shaped like archive cards, mixed in by date.

const groupByMonth = (posts) => posts.reduce((acc, p) => ((acc[monthOf(p.date)] ||= []).push(p), acc), {});
const countEach = (groups, size) => Object.fromEntries(Object.entries(groups).map(([m, list]) => [m, size(list)]));
const clamp = (page, total, size) => Math.min(Math.max(1, Math.floor(page) || 1), pageCount(total, size));

async function monthPosts(m, { months, byMonth, loadMonth }) {
  const saved = months.some((month) => month.m === m) ? await loadMonth(m) : [];
  return [...saved, ...(byMonth[m] || [])].sort(newestFirst);
}

/** One page of the newest-first list, optionally of one genre. */
export async function browsePage({ months, extra = [], genre = '', page, size, loadMonth }) {
  const matching = (list) => (genre ? list.filter((p) => p.genre === genre) : list);
  const byMonth = groupByMonth(matching(extra));
  const buckets = mergeBuckets(months, countEach(byMonth, (l) => l.length), (m) => (genre ? m.genres[genre] || 0 : m.count));
  const total = buckets.reduce((n, b) => n + b.count, 0);
  const at = clamp(page, total, size);
  const parts = await Promise.all(pageSegments(buckets, at, size).map(async ({ m, from, to }) =>
    matching(await monthPosts(m, { months, byMonth, loadMonth })).slice(from, to)));
  return { items: parts.flat(), total, page: at };
}

/** One page of a search or tag result, given as refs. */
export async function refsPage({ refs, months, extra = [], page, size, loadMonth }) {
  const at = clamp(page, refs.length, size);
  const wanted = refs.slice((at - 1) * size, at * size);
  const byMonth = groupByMonth(extra);
  const lists = await Promise.all([...new Set(wanted.map(refMonth))].map((m) => monthPosts(m, { months, byMonth, loadMonth })));
  const bySlug = new Map(lists.flat().map((p) => [p.slug, p]));
  return { items: wanted.map((ref) => bySlug.get(refSlug(ref))).filter(Boolean), total: refs.length, page: at };
}

/** One page of the pictures of all posts, newest post first. */
export async function picturePage({ months, extra = [], page, size, loadMonth }) {
  const byMonth = groupByMonth(extra.filter((p) => p.images.length));
  const pictures = (list) => list.reduce((n, p) => n + p.images.length, 0);
  const buckets = mergeBuckets(months, countEach(byMonth, pictures), (m) => m.pictures);
  const total = buckets.reduce((n, b) => n + b.count, 0);
  const at = clamp(page, total, size);
  const parts = await Promise.all(pageSegments(buckets, at, size).map(async ({ m, from, to }) =>
    (await monthPosts(m, { months, byMonth, loadMonth }))
      .flatMap((post) => post.images.map((image, i) => ({ ...image, key: `${post.slug}:${i}`, post })))
      .slice(from, to)));
  return { items: parts.flat(), total, page: at };
}
