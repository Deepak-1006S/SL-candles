import request from 'supertest';
import { createApp } from '../src/app.js';
import { startTestDB, stopTestDB, clearTestDB } from './setup.js';
import SiteSettings from '../src/models/SiteSettings.js';

const app = createApp();

beforeAll(async () => {
  await startTestDB();
});

afterAll(async () => {
  await stopTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

test('creates exactly one settings singleton under concurrent requests', async () => {
  const responses = await Promise.all(
    Array.from({ length: 10 }, () => request(app).get('/api/settings'))
  );

  expect(responses.every((res) => res.status === 200)).toBe(true);
  expect(await SiteSettings.countDocuments({ singleton: 'main' })).toBe(1);

  const settings = await SiteSettings.findOne({ singleton: 'main' });
  expect(settings.businessName).toBe('SL Handmade Candles');
  expect(settings.shippingCharge).toBe(49);
  expect(settings.freeShippingThreshold).toBe(999);
  expect(settings.codEnabled).toBe(true);
});
