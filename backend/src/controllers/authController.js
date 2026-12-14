
import Admin from '../models/Admin.js';
import { env } from '../config/env.js';
import { signAdminToken } from '../utils/jwt.js';
import { setAuthCookie, clearAuthCookie } from '../utils/cookies.js';
import { ApiError } from '../middleware/errorHandler.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!env.adminEmails.includes(email)) {
      return res.status(401).json({
        error: 'Invalid email or password.',
      });
    }

    const admin = await Admin.findOne({ email }).select('+passwordHash');

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        error: 'Invalid email or password.',
      });
    }

    if (admin.isLocked()) {
      const minutesLeft = Math.ceil(
        (admin.lockedUntil.getTime() - Date.now()) / 60000
      );

      return res.status(423).json({
        error: `Too many failed attempts. Try again in ${minutesLeft} minute(s).`,
      });
    }

    const valid = await admin.comparePassword(password);

    if (!valid) {
      admin.failedLoginAttempts += 1;

      if (admin.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        admin.lockedUntil = new Date(Date.now() + LOCKOUT_MS);
        admin.failedLoginAttempts = 0;
      }

      await admin.save();

      return res.status(401).json({
        error: 'Invalid email or password.',
      });
    }

    admin.failedLoginAttempts = 0;
    admin.lockedUntil = null;
    admin.lastLoginAt = new Date();

    await admin.save();

    const token = signAdminToken(admin);
    setAuthCookie(res, token);

    return res.json({
      success: true,
      admin: {
        id: admin._id,
        email: admin.email,
        name: admin.name,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  clearAuthCookie(res);

  return res.json({
    success: true,
  });
}

export async function me(req, res) {
  const { admin } = req;

  return res.json({
    admin: {
      id: admin._id,
      email: admin.email,
      name: admin.name,
      lastLoginAt: admin.lastLoginAt,
    },
  });
}

// Optional voluntary password change.
export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    const admin = await Admin.findById(req.admin._id).select('+passwordHash');

    if (!admin) {
      throw new ApiError(404, 'Admin account not found.');
    }

    const valid = await admin.comparePassword(currentPassword);

    if (!valid) {
      throw new ApiError(401, 'Current password is incorrect.');
    }

    await admin.setPassword(newPassword);

    // Retained for backward compatibility with existing Admin documents.
    admin.mustChangePassword = false;

    await admin.save();

    return res.json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (err) {
    next(err);
  }
}
