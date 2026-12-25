// Small helpers shared by every API route: JSON replies, errors, body parsing, cookies.

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function send(res, status, data, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(data));
}

/** Wrap a route so thrown HttpErrors become clean JSON and anything else becomes a plain 500. */
export function route(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      if (err instanceof HttpError) {
        send(res, err.status, { error: err.message });
      } else {
        console.error('[api] unexpected error:', err?.stack || err);
        send(res, 500, { error: 'Something went wrong. Please try again.' });
      }
    }
  };
}

export function allow(req, methods) {
  if (!methods.includes(req.method)) {
    throw new HttpError(405, `Method ${req.method} not allowed`);
  }
}

const MAX_BODY_BYTES = 1_000_000; // post bodies are text; image uploads pass a larger limit

/** JSON body as an object. Vercel pre-parses JSON bodies; we still enforce type and size. */
export async function readBody(req, maxBytes = MAX_BODY_BYTES) {
  const type = String(req.headers['content-type'] || '');
  if (!type.includes('application/json')) throw new HttpError(415, 'Send JSON');
  if (Number(req.headers['content-length'] || 0) > maxBytes) throw new HttpError(413, 'Too large');
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      throw new HttpError(400, 'Invalid JSON');
    }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Invalid body');
  return body;
}

export function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function setCookie(res, name, value, { maxAge, secure = true } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (secure) parts.push('Secure');
  if (maxAge !== undefined) parts.push(`Max-Age=${maxAge}`);
  res.setHeader('Set-Cookie', parts.join('; '));
}

/** Path segments after the route's own folder, e.g. /api/admin/posts/abc -> ['posts','abc'] */
export function segments(req, base) {
  const url = new URL(req.url, 'http://localhost');
  // On Vercel, deeper paths are rewritten (see vercel.json) to /api/<base>/r?__p=<the real path>.
  const p = url.searchParams.get('__p');
  if (p) return p.split('/').filter(Boolean);
  const rest = url.pathname.replace(/^\/api\//, '').replace(new RegExp(`^${base}/?`), '');
  return rest.split('/').filter(Boolean).map(decodeURIComponent);
}

export const isProd = () => process.env.VERCEL_ENV === 'production';

/** Canonical public origin. Fixed in production so links in e-mails can never be redirected. */
export function siteOrigin(req) {
  if (isProd()) return (process.env.SITE_URL || 'https://ramyavasudevan.com').replace(/\/$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  const proto = req.headers['x-forwarded-proto'] || (String(host).startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}
