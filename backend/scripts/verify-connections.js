
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';

async function verifyConnections() {
  try {
    if (!env.jwtSecret) {
      throw new Error('JWT_SECRET is missing from .env');
    }

    console.log('[verify] JWT_SECRET is configured.');
    console.log('[verify] Connecting to MongoDB...');

    await connectDB();
    await mongoose.connection.db.admin().ping();

    console.log('[verify] MongoDB ping successful.');
    console.log('[verify] All required connections verified.');
  } catch (error) {
    console.error('[verify] Verification failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await disconnectDB();
      console.log('[verify] MongoDB connection closed.');
    }
  }
}

await verifyConnections();
