const request = require('supertest');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');

const {
  app, connect, disconnect,
  clearDb, tokenFor, createUser
} = require('./helpers');

beforeAll(connect);
afterAll(disconnect);
beforeEach(clearDb);

const routes = [
  '/api/v1/stats/top-customers',
  '/api/v1/stats/sales-by-category',
  '/api/v1/stats/monthly-revenue'
];

describe('API des statistiques', () => {

  it('403 : statistiques interdites au user', async () => {
    const { token } = await tokenFor();

    for (const route of routes) {
      const res = await request(app)
        .get(route)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    }
  });

  it('200 : statistiques admin sans password', async () => {
    const { token } = await tokenFor({
      email: 'admin@test.com',
      role: 'admin'
    });

    const product = await Product.create({
      title: 'Produit Stats',
      category: 'phones',
      price: 100,
      stock: 50
    });

    for (let i = 1; i <= 6; i++) {
      const user = await createUser({
        email: `stats${i}@test.com`
      });

      await Order.create({
        user: user._id,
        items: [{
          product: product._id,
          title: product.title,
          price: 100,
          quantity: i
        }],
        total: 100 * i,
        status: 'paid'
      });
    }

    const top = await request(app)
      .get(routes[0])
      .set('Authorization', `Bearer ${token}`);

    expect(top.status).toBe(200);
    expect(top.body.data).toHaveLength(5);

    expect(top.body.data[0].totalSpent).toBe(600);

    for (const customer of top.body.data) {
      expect(customer).not.toHaveProperty('password');
      expect(customer).not.toHaveProperty('refreshTokenHash');
    }

    const categories = await request(app)
      .get(routes[1])
      .set('Authorization', `Bearer ${token}`);

    expect(categories.status).toBe(200);
    expect(categories.body.data).toHaveLength(1);
    expect(categories.body.data[0].category).toBe('phones');
    expect(categories.body.data[0].revenue).toBe(2100);

    const monthly = await request(app)
      .get(routes[2])
      .set('Authorization', `Bearer ${token}`);

    expect(monthly.status).toBe(200);
    expect(monthly.body.data).toHaveLength(1);
    expect(monthly.body.data[0].revenue).toBe(2100);
  });

});