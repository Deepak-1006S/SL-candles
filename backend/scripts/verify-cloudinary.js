
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../src/config/env.js';

async function verifyCloudinary() {
  try {
    const { cloudName, apiKey, apiSecret } = env.cloudinary;

    if (!cloudName || !apiKey || !apiSecret) {
      throw new Error('Cloudinary credentials are missing from backend/.env');
    }

    console.log('[verify] Cloudinary credentials are configured.');

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });

    console.log('[verify] Testing Cloudinary API...');

    const result = await cloudinary.api.ping();

    if (result.status !== 'ok') {
      throw new Error('Cloudinary API ping was unsuccessful.');
    }

    console.log('[verify] Cloudinary API ping successful.');
    console.log('[verify] Cloudinary connection verified.');
  } catch (error) {
    console.error('[verify] Cloudinary verification failed:', error.message);
    process.exitCode = 1;
  }
}

await verifyCloudinary();
