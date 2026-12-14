import rateLimit from 'express-rate-limit';

// Generic API rate limit — generous, just a safety net against abuse.
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict limiter for the admin login endpoint, in addition to the
// per-account lockout implemented in the Admin model/controller.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
});

// Order creation limiter — slows down scripted checkout abuse.
export const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many orders placed from this network. Please try again shortly.' },
});

// Order tracking limiter — this endpoint takes a phone number, so throttle
// it to make phone-number guessing impractical.
export const trackingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many tracking requests. Please try again later.' },
});
