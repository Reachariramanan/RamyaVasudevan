// /api/auth/request | verify | logout | me
import { route, send, allow, readBody, setCookie, siteOrigin, isProd, HttpError } from '../_lib/http.js';
import { adminEmail, requireAdmin, requireSameOrigin, isBurned, burn, allowLinkRequest, passwordLoginEnabled, passwordMatches } from '../_lib/auth.js';
import { signLoginToken, signSession, verifyToken, normalizeEmail, SESSION_COOKIE, SESSION_TTL_SECONDS } from '../_lib/tokens.js';
import { sendLoginEmail } from '../_lib/mail.js';

const GENERIC = { ok: true, message: 'If that address is allowed, a sign-in link is on its way.' };

export default route(async (req, res) => {
  const action = req.query.action;

  if (action === 'request') {
    allow(req, ['POST']);
    requireSameOrigin(req);
    const { email } = await readBody(req);
    // Same answer whatever the address is, so nobody can discover which one is allowed.
    if (typeof email === 'string' && email.length <= 254 && adminEmail() && normalizeEmail(email) === adminEmail()) {
      if (await allowLinkRequest()) {
        const { token } = await signLoginToken(adminEmail());
        const link = `${siteOrigin(req)}/admin/login?token=${encodeURIComponent(token)}`;
        await sendLoginEmail(adminEmail(), link);
      }
    }
    return send(res, 200, GENERIC);
  }

  if (action === 'verify') {
    // POST (from a button on the login page), not GET: mail scanners that pre-open links
    // would otherwise use up the single-use token before Ramya clicks it.
    allow(req, ['POST']);
    requireSameOrigin(req);
    const { token } = await readBody(req);
    const payload = await verifyToken(token, 'login');
    if (!payload || payload.email !== adminEmail() || !payload.jti) {
      throw new HttpError(400, 'This link has expired. Please request a new one.');
    }
    if (await isBurned(payload.jti)) {
      throw new HttpError(400, 'This link was already used. Please request a new one.');
    }
    await burn(payload.jti);
    setCookie(res, SESSION_COOKIE, await signSession(adminEmail()), {
      maxAge: SESSION_TTL_SECONDS,
      secure: isProd() || req.headers['x-forwarded-proto'] === 'https',
    });
    return send(res, 200, { ok: true });
  }

  if (action === 'password') {
    // Temporary sign-in while e-mail links are being set up. Off unless ADMIN_PASSWORD is set.
    allow(req, ['POST']);
    requireSameOrigin(req);
    const { password } = await readBody(req);
    if (!passwordLoginEnabled() || !adminEmail()) throw new HttpError(404, 'Not found');
    if (!(await allowLinkRequest(10, Date.now(), 'pwtries'))) {
      throw new HttpError(429, 'Too many attempts. Please wait an hour, or use the e-mail link.');
    }
    if (!passwordMatches(password)) throw new HttpError(401, 'That password is not right.');
    setCookie(res, SESSION_COOKIE, await signSession(adminEmail()), {
      maxAge: SESSION_TTL_SECONDS,
      secure: isProd() || req.headers['x-forwarded-proto'] === 'https',
    });
    return send(res, 200, { ok: true });
  }

  if (action === 'options') {
    allow(req, ['GET']);
    return send(res, 200, { password: passwordLoginEnabled() }, { 'Cache-Control': 'no-store' });
  }

  if (action === 'logout') {
    allow(req, ['POST']);
    requireSameOrigin(req);
    setCookie(res, SESSION_COOKIE, '', { maxAge: 0, secure: isProd() });
    return send(res, 200, { ok: true });
  }

  if (action === 'me') {
    allow(req, ['GET']);
    try {
      await requireAdmin(req);
      return send(res, 200, { authenticated: true }, { 'Cache-Control': 'no-store' });
    } catch {
      return send(res, 200, { authenticated: false }, { 'Cache-Control': 'no-store' });
    }
  }

  throw new HttpError(404, 'Not found');
});
