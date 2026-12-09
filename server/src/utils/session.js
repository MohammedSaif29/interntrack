import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const SESSION_COOKIE = 'interntrack_session';

const cookieOptions = {
  httpOnly: true, // JavaScript in the page can't read it, so an XSS bug can't steal the session
  sameSite: 'lax', // not sent on cross-site POST/PATCH/DELETE requests, which blocks basic CSRF
  secure: env.isProduction, // HTTPS only in production
  path: '/',
};

/** Signs a JWT for the user and stores it in an httpOnly cookie. */
export function setSessionCookie(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, env.JWT_SECRET, {
    expiresIn: `${env.SESSION_DAYS}d`,
  });
  res.cookie(SESSION_COOKIE, token, {
    ...cookieOptions,
    maxAge: env.SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

/** Returns the user id stored in a valid token, or null if it is missing, tampered with or expired. */
export function readUserIdFromToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, env.JWT_SECRET).sub;
  } catch {
    return null;
  }
}
