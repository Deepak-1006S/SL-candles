
import { env } from '../config/env.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function getAuthCookieOptions(nodeEnv = env.nodeEnv) {
  return {
    httpOnly: true,
    secure: nodeEnv === 'production',
    sameSite: nodeEnv === 'production' ? 'none' : 'lax',
    path: '/',
  };
}

export function setAuthCookie(res, token) {
  res.cookie(env.cookieName, token, {
    ...getAuthCookieOptions(),
    maxAge: SEVEN_DAYS_MS,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(env.cookieName, getAuthCookieOptions());
}
