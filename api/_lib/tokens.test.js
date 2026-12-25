import { describe, it, expect } from 'vitest';
import { signLoginToken, signSession, verifyToken, LOGIN_TTL_SECONDS } from './tokens.js';

const SECRET = 'x'.repeat(48);
const OTHER = 'y'.repeat(48);

describe('login + session tokens', () => {
  it('round-trips a login token with a unique jti', async () => {
    const a = await signLoginToken('Ramya@Example.com', { secret: SECRET });
    const b = await signLoginToken('ramya@example.com', { secret: SECRET });
    expect(a.jti).not.toBe(b.jti);
    const payload = await verifyToken(a.token, 'login', { secret: SECRET });
    expect(payload.email).toBe('ramya@example.com');
    expect(payload.jti).toBe(a.jti);
  });

  it('rejects an expired login token', async () => {
    const past = Date.now() - (LOGIN_TTL_SECONDS + 60) * 1000;
    const { token } = await signLoginToken('a@b.co', { secret: SECRET, now: past });
    expect(await verifyToken(token, 'login', { secret: SECRET })).toBeNull();
  });

  it('rejects a token signed with a different secret', async () => {
    const { token } = await signLoginToken('a@b.co', { secret: OTHER });
    expect(await verifyToken(token, 'login', { secret: SECRET })).toBeNull();
  });

  it('does not accept a login token as a session (or the reverse)', async () => {
    const { token } = await signLoginToken('a@b.co', { secret: SECRET });
    const session = await signSession('a@b.co', { secret: SECRET });
    expect(await verifyToken(token, 'session', { secret: SECRET })).toBeNull();
    expect(await verifyToken(session, 'login', { secret: SECRET })).toBeNull();
    expect((await verifyToken(session, 'session', { secret: SECRET })).email).toBe('a@b.co');
  });

  it('rejects garbage and tampered tokens', async () => {
    expect(await verifyToken('', 'session', { secret: SECRET })).toBeNull();
    expect(await verifyToken('not.a.jwt', 'session', { secret: SECRET })).toBeNull();
    const session = await signSession('a@b.co', { secret: SECRET });
    const tampered = session.slice(0, -3) + (session.endsWith('AAA') ? 'BBB' : 'AAA');
    expect(await verifyToken(tampered, 'session', { secret: SECRET })).toBeNull();
  });

  it('refuses to sign with a weak secret', async () => {
    await expect(signSession('a@b.co', { secret: 'short' })).rejects.toThrow(/AUTH_SECRET/);
  });
});
