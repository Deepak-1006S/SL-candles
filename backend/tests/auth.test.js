import request from 'supertest';
import { createApp } from '../src/app.js';
import { startTestDB, stopTestDB, clearTestDB } from './setup.js';
import { createAdmin } from './helpers.js';
import { getAuthCookieOptions } from '../src/utils/cookies.js';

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

describe('Admin authentication', () => {
  test('uses secure cross-origin cookie options in production', () => {
    expect(getAuthCookieOptions('production')).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/',
    });
  });

  test('rejects an email not on the admin allowlist', async () => {
    await createAdmin();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'random.person@gmail.com', password: 'Test@Password123' });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid email or password/i);
  });

  test('rejects a correct allowlisted email with the wrong password', async () => {
    await createAdmin();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'deepak1006.dev@gmail.com', password: 'WrongPassword1' });

    expect(res.status).toBe(401);
  });

  test('logs in with correct allowlisted credentials and sets an HTTP-only cookie', async () => {
    await createAdmin();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'deepak1006.dev@gmail.com', password: 'Test@Password123' });

    expect(res.status).toBe(200);
    expect(res.body.admin.email).toBe('deepak1006.dev@gmail.com');
    expect(res.body.admin.passwordHash).toBeUndefined();

    const setCookie = res.headers['set-cookie'][0];
    expect(setCookie).toMatch(/HttpOnly/);
  });

  test('locks the account after repeated failed attempts', async () => {
    await createAdmin();
    const agent = request.agent(app);

    for (let i = 0; i < 5; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await agent
        .post('/api/auth/login')
        .send({ email: 'deepak1006.dev@gmail.com', password: 'WrongPassword1' });
    }

    const res = await agent
      .post('/api/auth/login')
      .send({ email: 'deepak1006.dev@gmail.com', password: 'Test@Password123' });

    expect(res.status).toBe(423);
    expect(res.body.error).toMatch(/too many failed attempts/i);
  });

  test('rejects protected admin APIs without a session', async () => {
    const responses = await Promise.all([
      request(app).get('/api/admin/dashboard/overview'),
      request(app).get('/api/admin/products'),
      request(app).get('/api/admin/orders'),
      request(app).get('/api/admin/settings'),
    ]);

    expect(responses.map((response) => response.status)).toEqual([401, 401, 401, 401]);
  });

  test('allows access to protected admin APIs with a valid session', async () => {
    await createAdmin();
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: 'deepak1006.dev@gmail.com', password: 'Test@Password123' });

    const responses = await Promise.all([
      agent.get('/api/auth/me'),
      agent.get('/api/admin/dashboard/overview'),
      agent.get('/api/admin/products'),
      agent.get('/api/admin/orders'),
      agent.get('/api/admin/settings'),
    ]);

    expect(responses.map((response) => response.status)).toEqual([200, 200, 200, 200, 200]);
    expect(responses[0].body.admin.email).toBe('deepak1006.dev@gmail.com');
  });

  test('logout clears the session so subsequent requests are unauthorized', async () => {
    await createAdmin();
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: 'deepak1006.dev@gmail.com', password: 'Test@Password123' });
    await agent.post('/api/auth/logout');

    const res = await agent.get('/api/admin/dashboard/overview');
    expect(res.status).toBe(401);
  });
});
