const request = require('supertest');
const app = require('../app');

const {
  connect,
  disconnect,
  clearDb,
  createUser
} = require('./helpers');

beforeAll(connect);
beforeEach(clearDb);
afterAll(disconnect);

describe('Refresh Token', () => {

  test('Login retourne un cookie HttpOnly', async () => {
    await createUser();

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'user@test.com',
        password: 'password123'
      });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();

    const cookie = res.headers['set-cookie'][0];

    expect(cookie).toContain('refreshToken=');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(res.body.user.refreshTokenHash).toBeUndefined();
  });

  test('Renouveler le token avec le cookie', async () => {
    await createUser();

    const agent = request.agent(app);

    await agent
      .post('/api/v1/auth/login')
      .send({
        email: 'user@test.com',
        password: 'password123'
      })
      .expect(200);

    const res = await agent
      .post('/api/v1/auth/refresh');

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();

    await agent
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${res.body.token}`)
      .expect(200);
  });

  test('Refresh sans cookie retourne 401', async () => {
    await request(app)
      .post('/api/v1/auth/refresh')
      .expect(401);
  });

  test('Ancien refresh token refuse apres rotation', async () => {
    await createUser();

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'user@test.com',
        password: 'password123'
      })
      .expect(200);

    const cookie = login.headers['set-cookie'][0]
      .split(';')[0];

    await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .expect(200);

    await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .expect(401);
  });

  test('Logout revoque le refresh token', async () => {
    await createUser();

    const agent = request.agent(app);

    const login = await agent
      .post('/api/v1/auth/login')
      .send({
        email: 'user@test.com',
        password: 'password123'
      })
      .expect(200);

    const cookie = login.headers['set-cookie'][0]
      .split(';')[0];

    await agent
      .post('/api/v1/auth/logout')
      .expect(200);

    await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .expect(401);
  });
});