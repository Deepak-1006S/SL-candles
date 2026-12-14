import request from 'supertest';
import { createApp } from '../src/app.js';
import { startTestDB, stopTestDB, clearTestDB } from './setup.js';
import { createAdmin, createProduct } from './helpers.js';
import Product from '../src/models/Product.js';

const app = createApp();

async function adminAgent() {
  await createAdmin();
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email: 'deepak1006.dev@gmail.com', password: 'Test@Password123' });
  return agent;
}

beforeAll(async () => {
  await startTestDB();
});

afterAll(async () => {
  await stopTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

describe('Public product browsing', () => {
  test('lists only available products with pagination', async () => {
    await createProduct({ name: 'Candle A' });
    await createProduct({ name: 'Candle B', isAvailable: false, stock: 0 });
    await createProduct({ name: 'Candle C', images: [] });

    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].name).toBe('Candle A');
    expect(res.body.pagination).toHaveProperty('total');
  });

  test('fetches a product by slug with related products', async () => {
    const product = await createProduct({ name: 'Unique Candle Name', category: 'Jar Candles' });
    await createProduct({ name: 'Another Jar Candle', category: 'Jar Candles' });

    const res = await request(app).get(`/api/products/${product.slug}`);
    expect(res.status).toBe(200);
    expect(res.body.product.name).toBe('Unique Candle Name');
    expect(Array.isArray(res.body.related)).toBe(true);
  });

  test('returns 404 for an unknown slug', async () => {
    const res = await request(app).get('/api/products/does-not-exist');
    expect(res.status).toBe(404);
  });
});

describe('Admin product management authorization', () => {
  test('blocks product creation without admin auth', async () => {
    const res = await request(app).post('/api/admin/products').send({
      name: 'Hacked Candle',
      description: 'Should not be created without auth.',
      price: 100,
      category: 'Jar Candles',
      stock: 5,
    });
    expect(res.status).toBe(401);
  });

  test('allows an authorized admin to create, update and delete a product', async () => {
    const agent = await adminAgent();

    const createRes = await agent.post('/api/admin/products').send({
      name: 'Admin Created Candle',
      description: 'A candle created through the admin API in tests.',
      price: 349,
      category: 'Jar Candles',
      stock: 15,
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.product.images).toHaveLength(0);
    const productId = createRes.body.product._id;

    const publicRes = await request(app).get(`/api/products/${createRes.body.product.slug}`);
    expect(publicRes.status).toBe(404);

    const updateRes = await agent.patch(`/api/admin/products/${productId}`).send({ price: 399 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.product.price).toBe(399);

    const deleteRes = await agent.delete(`/api/admin/products/${productId}`);
    expect(deleteRes.status).toBe(200);

    const check = await Product.findById(productId);
    expect(check).toBeNull();
  });
});

describe('Admin get product by id', () => {
  test('returns the product for an authorized admin', async () => {
    const product = await createProduct({ name: 'Findable Candle' });
    const agent = await adminAgent();
    const res = await agent.get(`/api/admin/products/${product._id}`);
    expect(res.status).toBe(200);
    expect(res.body.product.name).toBe('Findable Candle');
  });

  test('blocks access without admin auth', async () => {
    const product = await createProduct();
    const res = await request(app).get(`/api/admin/products/${product._id}`);
    expect(res.status).toBe(401);
  });
});

describe('Inventory management', () => {
  test('adds stock via a manual adjustment and records a transaction', async () => {
    const product = await createProduct({ stock: 5 });
    const agent = await adminAgent();

    const res = await agent
      .post(`/api/admin/products/${product._id}/stock`)
      .send({ quantityChange: 20, reason: 'New batch arrived' });

    expect(res.status).toBe(200);
    expect(res.body.product.stock).toBe(25);

    const historyRes = await agent.get(`/api/admin/products/${product._id}/stock-history`);
    expect(historyRes.body.transactions[0].quantityChange).toBe(20);
  });

  test('refuses to reduce stock below zero', async () => {
    const product = await createProduct({ stock: 3 });
    const agent = await adminAgent();

    const res = await agent
      .post(`/api/admin/products/${product._id}/stock`)
      .send({ quantityChange: -10 });

    expect(res.status).toBe(400);

    const unchanged = await Product.findById(product._id);
    expect(unchanged.stock).toBe(3);
  });

  test('surfaces low-stock products', async () => {
    await createProduct({ name: 'Low Stock Candle', stock: 2, lowStockThreshold: 5 });
    await createProduct({ name: 'Well Stocked Candle', stock: 50, lowStockThreshold: 5 });

    const agent = await adminAgent();
    const res = await agent.get('/api/admin/products/low-stock');
    expect(res.status).toBe(200);
    const names = res.body.products.map((p) => p.name);
    expect(names).toContain('Low Stock Candle');
    expect(names).not.toContain('Well Stocked Candle');
  });
});
