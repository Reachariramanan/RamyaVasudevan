// Guards for admin-only endpoints, plus the single-use and rate-limit bookkeeping for sign-in links.
import { createHash, timingSafeEqual } from 'node:crypto';
import { HttpError, parseCookies } from './http.js';
import { readJson, writeJson, readText, writeText } from './blob.js';
import { SESSION_COOKIE, verifyToken, normalizeEmail } from './tokens.js';

export const adminEmail = () => normalizeEmail(process.env.ADMIN_EMAIL);

/** Throws 401 unless the request carries a valid session for the one allowed e-mail. */
export async function requireAdmin(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  const session = await verifyToken(token, 'session');
  if (!session || !adminEmail() || session.email !== adminEmail()) {
    throw new HttpError(401, 'Please sign in');
  }
  return session;
}

/** Same-origin check for anything that changes data (belt and braces on top of SameSite cookies). */
export function requireSameOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (origin) {
    let ok = false;
    try {
      ok = new URL(origin).host === host;
    } catch {
      ok = false;
    }
    if (!ok) throw new HttpError(403, 'Cross-site request blocked');
    return;
  }
  if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') {
    throw new HttpError(403, 'Cross-site request blocked');
  }
}

/** Every state-changing admin request goes through this. */
export async function requireAdminWrite(req) {
  requireSameOrigin(req);
  return requireAdmin(req);
}

// --- temporary password sign-in (only active while ADMIN_PASSWORD is set) ---------------------

export const passwordLoginEnabled = () => String(process.env.ADMIN_PASSWORD || '').length >= 8;

/** Constant-time comparison (hashing first makes both sides the same length). */
export function passwordMatches(input) {
  if (!passwordLoginEnabled() || typeof input !== 'string' || input.length > 200) return false;
  const a = createHash('sha256').update(input).digest();
  const b = createHash('sha256').update(String(process.env.ADMIN_PASSWORD)).digest();
  return timingSafeEqual(a, b);
}

// --- single-use sign-in links -------------------------------------------------

export async function isBurned(jti) {
  return (await readText(`auth/used/${jti}`)) !== null;
}

export async function burn(jti) {
  await writeText(`auth/used/${jti}`, new Date().toISOString());
}

// --- tiny rate limit: at most 5 link requests per clock hour (there is only one valid address) ---

export async function allowLinkRequest(limit = 5, now = Date.now(), kind = 'rate') {
  const bucket = new Date(now).toISOString().slice(0, 13); // 2026-12-25T06
  const path = `auth/${kind}/${bucket}.json`;
  const state = (await readJson(path, { count: 0 })) || { count: 0 };
  if (state.count >= limit) return false;
  await writeJson(path, { count: state.count + 1 });
  return true;
}
