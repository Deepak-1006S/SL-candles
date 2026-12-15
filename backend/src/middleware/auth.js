import { env } from '../config/env.js';
import { verifyToken } from '../utils/jwt.js';
import Admin from '../models/Admin.js';

function logAuthDiagnostic(message) {
  if (env.nodeEnv === 'production') {
    // eslint-disable-next-line no-console
    console.info(`[auth] ${message}`);
  }
}

/**
 * Verifies the admin session on EVERY protected request:
 *   1. A valid, unexpired JWT must be present in the HTTP-only cookie.
 *   2. The admin record must still exist and be active.
 *   3. The admin's email must still be in the current ADMIN_EMAILS allowlist
 *      (so revoking access in env vars takes effect immediately, even for
 *      sessions issued before the change).
 *
 * Never trust the frontend's route guarding alone — this is the real gate.
 */
export async function requireAdmin(req, res, next) {
  try {
    const token = req.cookies?.[env.cookieName];
    logAuthDiagnostic(`cookie present: ${Boolean(token)}`);
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      logAuthDiagnostic('JWT verification failed');
      return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    }
    logAuthDiagnostic('JWT verification succeeded');

    if (payload.role !== 'admin') {
      logAuthDiagnostic('authorization denied: invalid role');
      return res.status(403).json({ error: 'Not authorized.' });
    }

    const admin = await Admin.findById(payload.sub);
    if (!admin) {
      logAuthDiagnostic('admin database lookup failed');
      return res.status(401).json({ error: 'Account not found or deactivated.' });
    }
    logAuthDiagnostic('admin database lookup succeeded');

    if (!admin.isActive) {
      logAuthDiagnostic('authorization denied: inactive admin');
      return res.status(401).json({ error: 'Account not found or deactivated.' });
    }

    if (!env.adminEmails.includes(admin.email.toLowerCase())) {
      logAuthDiagnostic('authorization denied: admin not allowlisted');
      return res.status(403).json({ error: 'This account is no longer authorized.' });
    }

    req.admin = admin;
    logAuthDiagnostic('admin authorization succeeded');
    next();
  } catch (err) {
    next(err);
  }
}
