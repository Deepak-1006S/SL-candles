import Admin from '../src/models/Admin.js';
import Product from '../src/models/Product.js';
import { uniqueSlug } from '../src/utils/slugify.js';

export async function createAdmin(email = 'deepak1006.dev@gmail.com', password = 'Test@Password123') {
  const admin = new Admin({ email, mustChangePassword: false });
  await admin.setPassword(password);
  await admin.save();
  return admin;
}

export async function loginAsAdmin(agent, email = 'deepak1006.dev@gmail.com', password = 'Test@Password123') {
  const res = await agent.post('/api/auth/login').send({ email, password });
  return res;
}

export async function createProduct(overrides = {}) {
  const name = overrides.name || `Test Candle ${Math.random().toString(36).slice(2, 8)}`;
  const slug = await uniqueSlug(Product, name);
  return Product.create({
    name,
    slug,
    description: 'A lovely test candle used only in automated tests.',
    price: 299,
    category: 'Jar Candles',
    waxType: 'Soy Wax',
    images: [{ url: 'https://example.com/test.jpg' }],
    stock: 10,
    lowStockThreshold: 2,
    isAvailable: true,
    ...overrides,
  });
}

export function sampleCustomer(overrides = {}) {
  return {
    name: 'Test Customer',
    phone: '9876543210',
    email: 'customer@example.com',
    address: {
      line1: '123 Test Street',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600001',
    },
    ...overrides,
  };
}
