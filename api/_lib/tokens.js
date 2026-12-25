// Signed tokens for the e-mail sign-in link and the login session cookie (HS256 via jose).
import { SignJWT, jwtVerify } from 'jose';
import { randomUUID } from 'node:crypto';

export const SESSION_COOKIE = 'rv_session';
export const LOGIN_TTL_SECONDS = 15 * 60;
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

function key(secret = process.env.AUTH_SECRET) {
  if (!secret || secret.length < 32) throw new Error('AUTH_SECRET must be set to at least 32 characters');
  return new TextEncoder().encode(secret);
}

export const normalizeEmail = (e) => String(e || '').trim().toLowerCase();

export async function signLoginToken(email, { secret, now = Date.now() } = {}) {
  const jti = randomUUID();
  const iat = Math.floor(now / 1000);
  const token = await new SignJWT({ typ: 'login', email: normalizeEmail(email) })
    .setProtectedHeader({ alg: 'HS256' })
    .setJti(jti)
    .setIssuedAt(iat)
    .setExpirationTime(iat + LOGIN_TTL_SECONDS)
    .sign(key(secret));
  return { token, jti };
}

export async function signSession(email, { secret, now = Date.now() } = {}) {
  const iat = Math.floor(now / 1000);
  return new SignJWT({ typ: 'session', email: normalizeEmail(email) })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(iat)
    .setExpirationTime(iat + SESSION_TTL_SECONDS)
    .sign(key(secret));
}

/** Returns the payload when the token is valid, correctly typed and unexpired; otherwise null. */
export async function verifyToken(token, expectedType, { secret, now = Date.now() } = {}) {
  try {
    const { payload } = await jwtVerify(String(token || ''), key(secret), {
      algorithms: ['HS256'],
      currentDate: new Date(now),
    });
    return payload.typ === expectedType ? payload : null;
  } catch {
    return null;
  }
}
