
import { Router } from 'express';

import {
  login,
  logout,
  me,
  changePassword,
} from '../controllers/authController.js';

import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

import {
  loginSchema,
  changePasswordSchema,
} from '../validators/authValidators.js';

import { loginLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.post('/login', loginLimiter, validate(loginSchema), login);

router.post('/logout', requireAdmin, logout);

router.get('/me', requireAdmin, me);

router.post(
  '/change-password',
  requireAdmin,
  validate(changePasswordSchema),
  changePassword
);

export default router;
