import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

// This single-user notebook remembers a trusted browser for one year.
// Renew active sessions automatically before they expire.
export const SESSION_TTL_SECONDS = 365 * 24 * 60 * 60;
const RENEW_BEFORE_SECONDS = 30 * 24 * 60 * 60;
const VERSION = 'v1';

function validPassword(password) {
  return typeof password === 'string' && password.length > 0;
}

function signature(payload, password) {
  // Domain separation prevents this token from being used for other purposes.
  return createHmac('sha256', password)
    .update('daynote-browser-session:' + payload)
    .digest('base64url');
}

export function issueSession(password, now = Date.now()) {
  if (!validPassword(password)) {
    throw new TypeError('A non-empty session password is required');
  }
  if (!Number.isFinite(now)) {
    throw new TypeError('A finite session timestamp is required');
  }
  const expires = Math.floor(now / 1000) + SESSION_TTL_SECONDS;
  const nonce = randomBytes(24).toString('base64url');
  const payload = `${VERSION}.${expires}.${nonce}`;
  return `${payload}.${signature(payload, password)}`;
}

export function verifySession(token, password, now = Date.now()) {
  if (!validPassword(password) || !Number.isFinite(now)) return null;
  if (typeof token !== 'string' || token.length > 200) return null;
  const match = token.match(/^v1\.(\d{1,12})\.([A-Za-z0-9_-]{32})\.([A-Za-z0-9_-]{43})$/);
  if (!match) return null;

  const expires = Number(match[1]);
  const nowSeconds = Math.floor(now / 1000);
  if (expires <= nowSeconds || expires > nowSeconds + SESSION_TTL_SECONDS + 60) return null;

  const payload = `${VERSION}.${match[1]}.${match[2]}`;
  const expected = Buffer.from(signature(payload, password));
  const supplied = Buffer.from(match[3]);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;

  return { expires, needsRenewal: expires - nowSeconds <= RENEW_BEFORE_SECONDS };
}

export function sessionCookieName(secure) {
  // The __Host- prefix requires HTTPS, no Domain, and Path=/.
  return secure ? '__Host-daynote_session' : 'daynote_session_dev';
}

export function readSessionCookie(req, secure) {
  const name = sessionCookieName(secure);
  const cookie = (req.get('cookie') || '').split(';')
    .map(part => part.trim())
    .find(part => part.startsWith(name + '='));
  return cookie ? cookie.slice(name.length + 1) : null;
}

export function rememberBrowser(res, password, secure) {
  res.cookie(sessionCookieName(secure), issueSession(password), {
    httpOnly: true,
    secure,
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
}
