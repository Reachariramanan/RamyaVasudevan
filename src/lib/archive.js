// The imported posts are static files under /archive (built by `npm run archive`). Nothing is
// fetched until a page needs it. The posts written in /admin still come from the API.
import { ApiError, content } from './api.js';
import { isArchiveSlug } from '../data/archive.js';
import { genreOf } from '../data/genres.js';

async function getJson(path) {
  const res = await fetch(`/archive/${path}`);
  // A missing file is answered with the app's own HTML page, so check what came back.
  if (!res.ok || !res.headers.get('content-type')?.includes('json')) throw new ApiError(res.status === 200 ? 404 : res.status, 'Not found');
  return res.json();
}

// Small files that are asked for again when turning pages; a failed fetch is not remembered.
const cache = new Map();
function cached(path) {
  if (!cache.has(path)) cache.set(path, getJson(path).catch((e) => { cache.delete(path); throw e; }));
  return cache.get(path);
}

export const archive = {
  manifest: () => cached('manifest.json'),
  month: (m) => cached(`months/${m}.json`),
  search: () => cached('search.json'),
  series: (id) => (/^[a-z0-9-]+$/.test(id) ? cached(`series/${id}.json`) : Promise.reject(new ApiError(404, 'Not found'))),
  post: (slug) => (isArchiveSlug(slug) ? getJson(`posts/${slug}.json`) : Promise.reject(new ApiError(404, 'Not found'))),
};

const asCard = (p) => ({
  slug: p.slug,
  date: p.date,
  genre: genreOf(p),
  title: p.title,
  excerpt: p.excerpt,
  cover: p.cover,
  minutes: p.readingMinutes,
  tags: p.tags || [],
  images: (p.images || (p.cover ? [p.cover] : [])).map((src) => ({ src, thumb: src })),
});

/** Both collections. Either may fail on its own; only losing both is an error. */
export async function loadCatalogue() {
  const [saved, written] = await Promise.allSettled([archive.manifest(), content.posts()]);
  if (saved.status === 'rejected' && written.status === 'rejected') throw written.reason;
  return {
    months: saved.value?.months || [],
    topTags: saved.value?.tags || [],
    series: saved.value?.series || [],
    extra: (written.value || []).map(asCard),
  };
}
