const request = require('supertest');
const app = require('../app');

describe('Securite NoSQL', () => {

  it('400 : injection NoSQL dans le body', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: { $ne: null },
        password: 'x'
      });

    expect(res.status).toBe(400);
    expect(res.body.message)
      .toBe('Operateur MongoDB interdit');
  });

  it('400 : operateur interdit dans la query', async () => {
    const res = await request(app)
      .get('/api/v1/products')
      .query({ $where: 'test' });

    expect(res.status).toBe(400);
  });

  it('400 : cle contenant un point', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        'email.value': 'test@example.com',
        password: 'password123'
      });

    expect(res.status).toBe(400);
  });

});