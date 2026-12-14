import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;

  if (env.nodeEnv !== 'test') {
    // eslint-disable-next-line no-console
    console.error('[error]', err);
  }

  const payload = {
    error: err.publicMessage || (status === 500 ? 'Something went wrong. Please try again.' : err.message),
  };

  if (env.nodeEnv === 'development') {
    payload.stack = err.stack;
  }

  res.status(status).json(payload);
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.publicMessage = message;
  }
}
