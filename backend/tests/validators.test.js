import { createOrderSchema, trackOrderSchema } from '../src/validators/orderValidators.js';
import { createProductSchema } from '../src/validators/productValidators.js';
import { loginSchema, changePasswordSchema } from '../src/validators/authValidators.js';
import { slugify } from '../src/utils/slugify.js';
import { generateOrderNumber } from '../src/utils/orderNumber.js';

describe('Validation schemas (pure, no database)', () => {
  test('createOrderSchema rejects an invalid phone number', () => {
    const result = createOrderSchema.safeParse({
      customer: {
        name: 'Test',
        phone: '12345', // invalid: must be 10 digits starting 6-9
        address: { line1: 'A', city: 'B', state: 'C', pincode: '600001' },
      },
      items: [{ productId: 'abc', quantity: 1 }],
      paymentMethod: 'Cash on Delivery',
    });
    expect(result.success).toBe(false);
  });

  test('createOrderSchema rejects an invalid pincode', () => {
    const result = createOrderSchema.safeParse({
      customer: {
        name: 'Test',
        phone: '9876543210',
        address: { line1: 'A', city: 'B', state: 'C', pincode: '12' },
      },
      items: [{ productId: 'abc', quantity: 1 }],
      paymentMethod: 'Cash on Delivery',
    });
    expect(result.success).toBe(false);
  });

  test('createOrderSchema accepts a valid payload and strips unknown fields', () => {
    const result = createOrderSchema.safeParse({
      customer: {
        name: 'Test Customer',
        phone: '9876543210',
        email: 'a@b.com',
        address: { line1: 'A Street', city: 'Chennai', state: 'TN', pincode: '600001' },
      },
      items: [{ productId: 'abc', quantity: 2, price: 1 }], // price is not a recognized field
      paymentMethod: 'Cash on Delivery',
    });
    expect(result.success).toBe(true);
    expect(result.data.items[0].price).toBeUndefined();
  });

  test('createOrderSchema rejects an empty cart', () => {
    const result = createOrderSchema.safeParse({
      customer: {
        name: 'Test',
        phone: '9876543210',
        address: { line1: 'A', city: 'B', state: 'C', pincode: '600001' },
      },
      items: [],
      paymentMethod: 'Cash on Delivery',
    });
    expect(result.success).toBe(false);
  });

  test('trackOrderSchema requires both an order number and a valid phone', () => {
    expect(trackOrderSchema.safeParse({ orderNumber: '', phone: '9876543210' }).success).toBe(false);
    expect(trackOrderSchema.safeParse({ orderNumber: 'SLHC-1', phone: '123' }).success).toBe(false);
    expect(trackOrderSchema.safeParse({ orderNumber: 'SLHC-1', phone: '9876543210' }).success).toBe(true);
  });

  test('createProductSchema rejects an unknown category', () => {
    const result = createProductSchema.safeParse({
      name: 'Candle',
      description: 'A lovely candle description for testing purposes.',
      price: 100,
      category: 'Not A Real Category',
      stock: 5,
    });
    expect(result.success).toBe(false);
  });

  test('createProductSchema accepts a valid payload with defaults applied', () => {
    const result = createProductSchema.safeParse({
      name: 'Candle',
      description: 'A lovely candle description for testing purposes.',
      price: 100,
      category: 'Jar Candles',
      stock: 5,
    });
    expect(result.success).toBe(true);
    expect(result.data.waxType).toBe('Soy Wax');
    expect(result.data.isAvailable).toBe(true);
  });

  test.each([
    [true, true],
    [false, false],
    ['true', true],
    ['false', false],
  ])('createProductSchema parses boolean input %p as %p', (input, expected) => {
    const result = createProductSchema.safeParse({
      name: 'Candle',
      description: 'A lovely candle description for testing purposes.',
      price: 100,
      category: 'Jar Candles',
      stock: 5,
      isAvailable: input,
    });

    expect(result.success).toBe(true);
    expect(result.data.isAvailable).toBe(expected);
  });

  test('loginSchema lowercases and trims the email', () => {
    const result = loginSchema.safeParse({ email: '  Admin@Example.com  ', password: 'x' });
    expect(result.success).toBe(true);
    expect(result.data.email).toBe('admin@example.com');
  });

  test('changePasswordSchema enforces password complexity and rejects reusing the same password', () => {
    expect(changePasswordSchema.safeParse({ currentPassword: 'old', newPassword: 'short' }).success).toBe(false);
    expect(
      changePasswordSchema.safeParse({ currentPassword: 'Sangee0905@', newPassword: 'Sangee0905@' }).success
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({ currentPassword: 'Sangee0905@', newPassword: 'NewStrongPass1' }).success
    ).toBe(true);
  });
});

describe('Utility functions (pure, no database)', () => {
  test('slugify produces a URL-safe slug', () => {
    expect(slugify('Bloom Rose Candle!')).toBe('bloom-rose-candle');
    expect(slugify('  Multiple   Spaces  ')).toBe('multiple-spaces');
    expect(slugify('Special @#$ Characters')).toBe('special-characters');
  });

  test('generateOrderNumber produces a unique, well-formed order number', () => {
    const a = generateOrderNumber();
    const b = generateOrderNumber();
    expect(a).toMatch(/^SLHC-\d{8}-[A-F0-9]{5}$/);
    expect(a).not.toBe(b);
  });
});
