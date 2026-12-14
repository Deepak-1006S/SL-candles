import request from 'supertest';
import { createApp } from '../src/app.js';
import { startTestDB, stopTestDB, clearTestDB } from './setup.js';
import { createAdmin, createProduct, sampleCustomer } from './helpers.js';
import Product from '../src/models/Product.js';
import InventoryTransaction from '../src/models/InventoryTransaction.js';

const app = createApp();
let orderRequestNumber = 0;

function postOrder() {
  orderRequestNumber += 1;
  return request(app).post('/api/orders').set('X-Forwarded-For', `192.0.2.${orderRequestNumber}`);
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

describe('Order creation & inventory', () => {
  test('creates an order, deducts stock, and computes totals on the backend', async () => {
    const product = await createProduct({ price: 500, stock: 10 });

    const res = await postOrder()
      .send({
        customer: sampleCustomer(),
        items: [{ productId: product._id.toString(), quantity: 2 }],
        paymentMethod: 'Cash on Delivery',
      });

    expect(res.status).toBe(201);
    expect(res.body.order.subtotal).toBe(1000);
    expect(res.body.order.items[0].priceSnapshot).toBe(500);

    const updatedProduct = await Product.findById(product._id);
    expect(updatedProduct.stock).toBe(8);

    const transactions = await InventoryTransaction.find({ product: product._id });
    expect(transactions).toHaveLength(1);
    expect(transactions[0].type).toBe('order_deduction');
    expect(transactions[0].quantityChange).toBe(-2);
  });

  test('ignores a client-submitted price and uses the database price instead', async () => {
    const product = await createProduct({ price: 500, stock: 10 });

    const res = await postOrder()
      .send({
        customer: sampleCustomer(),
        items: [{ productId: product._id.toString(), quantity: 1, price: 1 }], // attempted tampering
        paymentMethod: 'Cash on Delivery',
      });

    expect(res.status).toBe(201);
    expect(res.body.order.items[0].priceSnapshot).toBe(500);
    expect(res.body.order.subtotal).toBe(500);
  });

  test('rejects an order that would oversell stock', async () => {
    const product = await createProduct({ stock: 2 });

    const res = await postOrder()
      .send({
        customer: sampleCustomer(),
        items: [{ productId: product._id.toString(), quantity: 5 }],
        paymentMethod: 'Cash on Delivery',
      });

    expect(res.status).toBe(409);

    const unchanged = await Product.findById(product._id);
    expect(unchanged.stock).toBe(2);
  });

  test('rejects an order for a product without images', async () => {
    const product = await createProduct({ stock: 2, images: [] });

    const res = await postOrder()
      .send({
        customer: sampleCustomer(),
        items: [{ productId: product._id.toString(), quantity: 1 }],
        paymentMethod: 'Cash on Delivery',
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('not currently available');

    const unchanged = await Product.findById(product._id);
    expect(unchanged.stock).toBe(2);
  });

  test('never oversells under concurrent simultaneous orders for the same product', async () => {
    const product = await createProduct({ stock: 5 });

    const requests = Array.from({ length: 10 }).map(() =>
      postOrder()
        .send({
          customer: sampleCustomer(),
          items: [{ productId: product._id.toString(), quantity: 1 }],
          paymentMethod: 'Cash on Delivery',
        })
    );

    const results = await Promise.all(requests);
    const successes = results.filter((r) => r.status === 201);
    const failures = results.filter((r) => r.status === 409);

    expect(successes).toHaveLength(5);
    expect(failures).toHaveLength(5);

    const finalProduct = await Product.findById(product._id);
    expect(finalProduct.stock).toBe(0);
  });

  test('adds free shipping above the threshold and charges shipping below it', async () => {
    const cheapProduct = await createProduct({ price: 100, stock: 10 });

    const belowThreshold = await postOrder()
      .send({
        customer: sampleCustomer({ phone: '9000000001' }),
        items: [{ productId: cheapProduct._id.toString(), quantity: 1 }],
        paymentMethod: 'Cash on Delivery',
      });
    expect(belowThreshold.body.order.shippingCharge).toBeGreaterThan(0);

    const expensiveProduct = await createProduct({ price: 1500, stock: 10 });
    const aboveThreshold = await postOrder()
      .send({
        customer: sampleCustomer({ phone: '9000000002' }),
        items: [{ productId: expensiveProduct._id.toString(), quantity: 1 }],
        paymentMethod: 'Cash on Delivery',
      });
    expect(aboveThreshold.body.order.shippingCharge).toBe(0);
  });
});

describe('Order tracking', () => {
  test('tracks an order with the correct order number and phone', async () => {
    const product = await createProduct({ stock: 10 });
    const createRes = await postOrder()
      .send({
        customer: sampleCustomer({ phone: '9123456780' }),
        items: [{ productId: product._id.toString(), quantity: 1 }],
        paymentMethod: 'Cash on Delivery',
      });

    const { orderNumber } = createRes.body.order;

    const trackRes = await request(app)
      .post('/api/orders/track')
      .send({ orderNumber, phone: '9123456780' });

    expect(trackRes.status).toBe(200);
    expect(trackRes.body.order.orderNumber).toBe(orderNumber);
  });

  test('refuses to track an order with a mismatched phone number', async () => {
    const product = await createProduct({ stock: 10 });
    const createRes = await postOrder()
      .send({
        customer: sampleCustomer({ phone: '9123456780' }),
        items: [{ productId: product._id.toString(), quantity: 1 }],
        paymentMethod: 'Cash on Delivery',
      });

    const { orderNumber } = createRes.body.order;

    const trackRes = await request(app)
      .post('/api/orders/track')
      .send({ orderNumber, phone: '9999999999' });

    expect(trackRes.status).toBe(404);
  });
});

describe('Order cancellation & stock restoration', () => {
  async function adminAgent() {
    await createAdmin();
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: 'deepak1006.dev@gmail.com', password: 'Test@Password123' });
    return agent;
  }

  test('restores stock exactly once when an order is cancelled', async () => {
    const product = await createProduct({ stock: 10 });
    const createRes = await postOrder()
      .send({
        customer: sampleCustomer(),
        items: [{ productId: product._id.toString(), quantity: 3 }],
        paymentMethod: 'Cash on Delivery',
      });

    const orderId = createRes.body.order._id;
    const agent = await adminAgent();

    const cancelRes = await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'Cancelled' });
    expect(cancelRes.status).toBe(200);

    const afterFirstCancel = await Product.findById(product._id);
    expect(afterFirstCancel.stock).toBe(10); // 10 - 3 + 3 restored

    // Attempting to cancel again must not restore stock a second time.
    const secondCancel = await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'Cancelled' });
    expect(secondCancel.status).toBe(400);

    const afterSecondAttempt = await Product.findById(product._id);
    expect(afterSecondAttempt.stock).toBe(10);

    const restorationTx = await InventoryTransaction.find({ product: product._id, type: 'order_restoration' });
    expect(restorationTx).toHaveLength(1);
  });

  test('a delivered order cannot be cancelled', async () => {
    const product = await createProduct({ stock: 10 });
    const createRes = await postOrder()
      .send({
        customer: sampleCustomer(),
        items: [{ productId: product._id.toString(), quantity: 1 }],
        paymentMethod: 'Cash on Delivery',
      });

    const orderId = createRes.body.order._id;
    const agent = await adminAgent();

    await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'Confirmed' });
    await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'Processing' });
    await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'Shipped' });
    await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'Delivered' });

    const cancelRes = await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'Cancelled' });
    expect(cancelRes.status).toBe(400);
  });

  test('keeps a timestamped status history', async () => {
    const product = await createProduct({ stock: 10 });
    const createRes = await postOrder()
      .send({
        customer: sampleCustomer(),
        items: [{ productId: product._id.toString(), quantity: 1 }],
        paymentMethod: 'Cash on Delivery',
      });

    const orderId = createRes.body.order._id;
    const agent = await adminAgent();
    await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'Confirmed', note: 'Verified by phone' });

    const getRes = await agent.get(`/api/admin/orders/${orderId}`);
    expect(getRes.body.order.statusHistory).toHaveLength(2);
    expect(getRes.body.order.statusHistory[1].status).toBe('Confirmed');
    expect(getRes.body.order.statusHistory[1].note).toBe('Verified by phone');
  });
});
