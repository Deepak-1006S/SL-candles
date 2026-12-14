import { env } from '../config/env.js';
import { verifyToken } from '../utils/jwt.js';
import Admin from '../models/Admin.js';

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
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    }

    if (payload.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    const admin = await Admin.findById(payload.sub);
    if (!admin || !admin.isActive) {
      return res.status(401).json({ error: 'Account not found or deactivated.' });
    }

    if (!env.adminEmails.includes(admin.email.toLowerCase())) {
      return res.status(403).json({ error: 'This account is no longer authorized.' });
    }

    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
}
