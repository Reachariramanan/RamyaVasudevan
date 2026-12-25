// Serves uploaded images from the private store at /api/img/<yyyymm>/<name>.<ext>.
// Markdown only ever contains these site-relative URLs, so content stays portable
// (moving hosts means changing this one route, not rewriting every post).
import { Readable } from 'node:stream';
import { route, allow, segments, HttpError } from '../_lib/http.js';
import { readBlob } from '../_lib/blob.js';

const PATH_RE = /^\d{6}\/[a-z0-9][a-z0-9._-]{0,80}\.(webp|jpg|png)$/;
const TYPES = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

export default route(async (req, res) => {
  allow(req, ['GET', 'HEAD']);
  const rest = segments(req, 'img').join('/');
  if (!PATH_RE.test(rest)) throw new HttpError(404, 'Not found');
  const blob = await readBlob(`img/${rest}`, { fresh: false });
  if (!blob) throw new HttpError(404, 'Not found');

  res.statusCode = 200;
  res.setHeader('Content-Type', TYPES[rest.split('.').pop()]);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  // File names contain random ids and are never overwritten, so they can be cached forever.
  res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
  if (req.method === 'HEAD') return res.end();
  Readable.fromWeb(blob.stream).pipe(res);
});
