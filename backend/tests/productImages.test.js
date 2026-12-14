import { jest } from '@jest/globals';
import request from 'supertest';
import { startTestDB, stopTestDB, clearTestDB } from './setup.js';
import { createAdmin, createProduct } from './helpers.js';
import Product from '../src/models/Product.js';

const deleteImageMock = jest.fn();
const uploadImageBufferMock = jest.fn();

jest.unstable_mockModule('../src/config/cloudinary.js', () => ({
  deleteImage: deleteImageMock,
  uploadImageBuffer: uploadImageBufferMock,
}));

const { createApp } = await import('../src/app.js');
const app = createApp();

async function adminAgent() {
  await createAdmin();
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({
    email: 'deepak1006.dev@gmail.com',
    password: 'Test@Password123',
  });
  return agent;
}

beforeAll(async () => {
  await startTestDB();
});

afterAll(async () => {
  await stopTestDB();
});

beforeEach(() => {
  deleteImageMock.mockReset();
  uploadImageBufferMock.mockReset();
  uploadImageBufferMock.mockImplementation(async (_buffer, _folder) => ({
    url: 'https://example.com/uploaded-image.jpg',
    publicId: `test-${uploadImageBufferMock.mock.calls.length}`,
  }));
});

afterEach(async () => {
  jest.restoreAllMocks();
  await clearTestDB();
});

describe('Product image lifecycle', () => {
  test('deletes only the requested image and its Cloudinary asset', async () => {
    const product = await createProduct({
      images: [
        { url: 'https://example.com/one.jpg', publicId: 'product/one' },
        { url: 'https://example.com/two.jpg', publicId: 'product/two' },
      ],
    });
    const deletedImageId = product.images[0]._id.toString();
    const agent = await adminAgent();

    const res = await agent.delete(`/api/admin/products/${product._id}/images/${deletedImageId}`);

    expect(res.status).toBe(200);
    expect(res.body.product.images).toHaveLength(1);
    expect(res.body.product.images[0].publicId).toBe('product/two');
    expect(deleteImageMock).toHaveBeenCalledTimes(1);
    expect(deleteImageMock).toHaveBeenCalledWith('product/one');

    const persisted = await Product.findById(product._id);
    expect(persisted.images).toHaveLength(1);
    expect(persisted.images[0]._id.toString()).not.toBe(deletedImageId);
  });

  test('returns 404 and does not delete a Cloudinary asset for an unknown image id', async () => {
    const product = await createProduct({
      images: [{ url: 'https://example.com/one.jpg', publicId: 'product/one' }],
    });
    const agent = await adminAgent();

    const res = await agent.delete(`/api/admin/products/${product._id}/images/507f1f77bcf86cd799439011`);

    expect(res.status).toBe(404);
    expect(deleteImageMock).not.toHaveBeenCalled();
  });

  test('does not delete a Cloudinary asset when the database save fails', async () => {
    const product = await createProduct({
      images: [{ url: 'https://example.com/one.jpg', publicId: 'product/one' }],
    });
    const imageId = product.images[0]._id.toString();
    const agent = await adminAgent();
    jest.spyOn(Product.prototype, 'save').mockRejectedValueOnce(new Error('database unavailable'));

    const res = await agent.delete(`/api/admin/products/${product._id}/images/${imageId}`);

    expect(res.status).toBe(500);
    expect(deleteImageMock).not.toHaveBeenCalled();
  });

  test.each([
    ['image/jpeg', 'photo.jpg'],
    ['image/png', 'photo.png'],
    ['image/webp', 'photo.webp'],
    ['image/avif', 'photo.avif'],
  ])('accepts %s uploads', async (contentType, filename) => {
    const product = await createProduct({ images: [] });
    const agent = await adminAgent();

    const res = await agent
      .post(`/api/admin/products/${product._id}/images`)
      .attach('images', Buffer.from('image-data'), { filename, contentType });

    expect(res.status).toBe(200);
    expect(res.body.product.images).toHaveLength(1);
    expect(uploadImageBufferMock).toHaveBeenCalledTimes(1);
  });

  test('rejects unsupported image types with a meaningful error', async () => {
    const product = await createProduct({ images: [] });
    const agent = await adminAgent();

    const res = await agent
      .post(`/api/admin/products/${product._id}/images`)
      .attach('images', Buffer.from('not-an-image'), { filename: 'photo.gif', contentType: 'image/gif' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Only JPEG, PNG, WEBP or AVIF images are allowed.');
  });

  test('rejects images larger than 5 MB', async () => {
    const product = await createProduct({ images: [] });
    const agent = await adminAgent();

    const res = await agent
      .post(`/api/admin/products/${product._id}/images`)
      .attach('images', Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: 'large.jpg',
        contentType: 'image/jpeg',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Each image must be 5 MB or smaller.');
  });

  test('rejects more than 6 images per upload', async () => {
    const product = await createProduct({ images: [] });
    const agent = await adminAgent();
    let upload = agent.post(`/api/admin/products/${product._id}/images`);
    for (let index = 0; index < 7; index += 1) {
      upload = upload.attach('images', Buffer.from('image-data'), {
        filename: `photo-${index}.jpg`,
        contentType: 'image/jpeg',
      });
    }

    const res = await upload;

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('You can upload up to 6 images at a time.');
  });
});
