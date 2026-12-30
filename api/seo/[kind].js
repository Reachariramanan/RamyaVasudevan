// /api/seo/post?slug=...  -> the app's index.html with that post's title/description/preview image
// /api/seo/sitemap        -> sitemap.xml including every live post
// vercel.json rewrites /blog/:slug and /sitemap.xml here.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { route, send, allow, siteOrigin, HttpError } from '../_lib/http.js';
import { getIndex, readPublished } from '../_lib/store.js';
import { isLive, isValidSlug } from '../_lib/posts.js';
import { isArchiveSlug } from '../../src/data/archive.js';
import { injectPostMeta, buildSitemap } from '../_lib/seo.js';

const CACHE = 'public, s-maxage=60, stale-while-revalidate=300';

async function appShell(req) {
  // Preferred: the file bundled with this function (see "includeFiles" in vercel.json).
  try {
    return await readFile(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
  } catch {
    /* fall through to fetching the deployed copy */
  }
  const origin = `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
  const r = await fetch(`${origin}/`, { headers: { 'x-seo-shell': '1' } });
  if (!r.ok) throw new Error(`Could not load app shell (${r.status})`);
  return r.text();
}

// Imported posts are static files; the server only needs their titles and pictures:
// { "fb-123": [title, description, image, date] }.
async function archiveSeo(req) {
  try {
    return JSON.parse(await readFile(path.join(process.cwd(), 'dist', 'archive', 'seo.json'), 'utf8'));
  } catch {
    try {
      const r = await fetch(`https://${req.headers['x-forwarded-host'] || req.headers.host}/archive/seo.json`);
      return await r.json();
    } catch {
      return {};
    }
  }
}

export default route(async (req, res) => {
  allow(req, ['GET', 'HEAD']);
  const origin = siteOrigin(req);

  if (req.query.kind === 'sitemap') {
    const posts = (await getIndex()).filter((p) => isLive(p));
    const saved = Object.entries(await archiveSeo(req)).map(([slug, [, , , date]]) => ({ slug, date }));
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', CACHE);
    return res.end(buildSitemap(origin, [...posts, ...saved]));
  }

  if (req.query.kind === 'post') {
    const slug = String(req.query.slug || '');
    const shell = await appShell(req);
    if (isArchiveSlug(slug)) {
      const found = (await archiveSeo(req))[slug];
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.statusCode = found ? 200 : 404;
      res.setHeader('Cache-Control', found ? CACHE : 'no-store');
      if (!found) return res.end(shell);
      const [title, description, image] = found;
      return res.end(injectPostMeta(shell, { origin, slug, title, description, image }));
    }
    const entry = isValidSlug(slug) ? (await getIndex()).find((p) => p.slug === slug) : null;
    const post = entry && isLive(entry) ? await readPublished(slug) : null;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (!post) {
      // Unknown, draft or not-yet-scheduled: let the app show its own "not found" page, but tell crawlers 404.
      res.statusCode = 404;
      res.setHeader('Cache-Control', 'no-store');
      return res.end(shell);
    }
    const description = post.meta.excerpt || post.body.replace(/[#*_>`\[\]()!-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
    res.statusCode = 200;
    res.setHeader('Cache-Control', CACHE);
    return res.end(injectPostMeta(shell, { origin, slug, title: post.meta.title, description, image: post.meta.cover }));
  }

  throw new HttpError(404, 'Not found');
});
