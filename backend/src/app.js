import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

import { env } from './config/env.js';
import { generalLimiter } from './middleware/rateLimiters.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';

import productAdminRoutes from './routes/admin/productAdminRoutes.js';
import orderAdminRoutes from './routes/admin/orderAdminRoutes.js';
import settingsAdminRoutes from './routes/admin/settingsAdminRoutes.js';
import dashboardAdminRoutes from './routes/admin/dashboardAdminRoutes.js';
import sitemapRoutes from './routes/sitemapRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1); // needed behind Render's proxy for secure cookies

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());
  app.use(mongoSanitize());

  if (env.nodeEnv !== 'test') {
    app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  }

  app.use(generalLimiter);

  // Serves backend/public — only used as a fallback for sample product
  // photos when Cloudinary isn't configured yet (see src/seed/seed.js).
  app.use('/static', express.static(path.join(__dirname, '..', 'public')));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use(sitemapRoutes);

  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/settings', settingsRoutes);

  app.use('/api/admin/products', productAdminRoutes);
  app.use('/api/admin/orders', orderAdminRoutes);
  app.use('/api/admin/settings', settingsAdminRoutes);
  app.use('/api/admin/dashboard', dashboardAdminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
