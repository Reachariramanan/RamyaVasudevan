// Thin wrapper over @vercel/blob. All content lives in ONE private store, as plain files.
// Outside production everything is written under "dev/" so previews never touch live data.
import { put, get, list, del } from '@vercel/blob';

export const prefix = () => (process.env.VERCEL_ENV === 'production' ? '' : 'dev/');
const key = (path) => prefix() + String(path).replace(/^\/+/, '');
const unkey = (pathname) => (pathname.startsWith(prefix()) ? pathname.slice(prefix().length) : pathname);

/** Full blob result ({stream, headers, blob}) or null when the file does not exist. */
export async function readBlob(path, { fresh = true } = {}) {
  const r = await get(key(path), { access: 'private', useCache: !fresh });
  return r && r.statusCode === 200 ? r : null;
}

export async function readText(path, opts) {
  const r = await readBlob(path, opts);
  return r ? new Response(r.stream).text() : null;
}

export async function readJson(path, fallback = null, opts) {
  const text = await readText(path, opts);
  if (text == null) return fallback;
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

export function writeBlob(path, body, { contentType = 'application/octet-stream', cacheSeconds = 60 } = {}) {
  return put(key(path), body, {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType,
    cacheControlMaxAge: Math.max(60, cacheSeconds), // Blob minimum is 60 s
  });
}

export const writeText = (path, text, opts) =>
  writeBlob(path, text, { contentType: 'text/plain; charset=utf-8', ...opts });

export const writeJson = (path, data, opts) =>
  writeBlob(path, JSON.stringify(data, null, 2), { contentType: 'application/json; charset=utf-8', ...opts });

export async function remove(paths) {
  const keys = [].concat(paths).map(key);
  if (keys.length) await del(keys);
}

/** Every blob under a prefix, with the environment prefix stripped from pathnames. */
export async function listAll(folder) {
  const out = [];
  let cursor;
  do {
    const page = await list({ prefix: key(folder), cursor, limit: 1000 });
    for (const b of page.blobs) out.push({ ...b, pathname: unkey(b.pathname) });
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}
