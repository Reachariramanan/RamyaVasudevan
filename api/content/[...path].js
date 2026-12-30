// Public, read-only content: /api/content/posts | posts/<slug> | settings | media | featured
// Responses are cached at Vercel's edge for a minute, so visitors never wait on storage.
import { route, send, allow, segments, HttpError } from '../_lib/http.js';
import { readJson } from '../_lib/blob.js';
import { getIndex, readPublished } from '../_lib/store.js';
import { isLive, isValidSlug } from '../_lib/posts.js';
import { cleanSettings } from '../_lib/site.js';
import { cleanSource } from '../../src/data/sources.js';

const CACHE = { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' };

export default route(async (req, res) => {
  allow(req, ['GET']);
  const [what, slug] = segments(req, 'content');

  if (what === 'posts' && !slug) {
    const posts = (await getIndex()).filter((p) => isLive(p));
    return send(res, 200, { posts }, CACHE);
  }

  if (what === 'posts' && slug) {
    if (!isValidSlug(slug)) throw new HttpError(404, 'Not found');
    const entry = (await getIndex()).find((p) => p.slug === slug);
    if (!entry || !isLive(entry)) throw new HttpError(404, 'Not found'); // drafts/scheduled posts stay hidden
    const post = await readPublished(slug);
    if (!post) throw new HttpError(404, 'Not found');
    const { title, excerpt, tags, theme, cover, publishedAt, updatedAt, genre } = post.meta;
    return send(res, 200, {
      slug,
      meta: { title, excerpt, tags: tags || [], theme: theme || '', cover: cover || '', date: entry.date, publishedAt, updatedAt, genre: genre || '', source: cleanSource(post.meta.source) },
      body: post.body,
    }, CACHE);
  }

  // Re-validated on the way out, so even a bad stored value can never reach visitors.
  if (what === 'settings') return send(res, 200, cleanSettings((await readJson('site/settings.json', {})) || {}), CACHE);
  if (what === 'media') return send(res, 200, { items: (await readJson('site/media.json', { items: [] }))?.items || [] }, CACHE);
  if (what === 'featured') return send(res, 200, { items: (await readJson('site/featured.json', { items: [] }))?.items || [] }, CACHE);

  throw new HttpError(404, 'Not found');
});
