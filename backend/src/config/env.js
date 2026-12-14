import dotenv from 'dotenv';
dotenv.config();

function requireEnv(name, fallback = undefined) {
  const value = process.env[name] ?? fallback;
  if (value === undefined && process.env.NODE_ENV !== 'test') {
    // eslint-disable-next-line no-console
    console.warn(`[config] Missing environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl: requireEnv('CLIENT_URL', 'http://localhost:5173'),
  // Only used as a fallback by the seed script when Cloudinary isn't
  // configured yet, so sample product photos still resolve to a real URL.
  backendPublicUrl: requireEnv('BACKEND_PUBLIC_URL', `http://localhost:${process.env.PORT || 5000}`),
  mongodbUri: requireEnv('MONGODB_URI'),
  jwtSecret: requireEnv('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'sl_session',
  adminEmails: (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  initialAdminPassword: process.env.INITIAL_ADMIN_PASSWORD,
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  defaults: {
    currency: process.env.DEFAULT_CURRENCY || 'INR',
    shippingCharge: Number(process.env.DEFAULT_SHIPPING_CHARGE) || 49,
    freeShippingThreshold: Number(process.env.DEFAULT_FREE_SHIPPING_THRESHOLD) || 999,
  },
};
