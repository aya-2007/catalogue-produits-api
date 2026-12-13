const request = require('supertest');
const app = require('../app');
const Product = require('../src/models/Product');

const {
  connect,
  disconnect,
  clearDb
} = require('./helpers');

beforeAll(connect);
beforeEach(clearDb);
afterAll(disconnect);

describe('Integration complete', () => {
  test('Inscription → Connexion → Commande', async () => {

    // 1. Creer un produit de test
    const product = await Product.create({
      title: 'Laptop Test',
      category: 'laptops',
      price: 500,
      stock: 10
    });

    // 2. Inscription
    const register = await request(app)
      .post('/api/v1/auth/register')
      .send({
        nom: 'Client Test',
        email: 'integration@test.com',
        password: 'Password123'
      });

    expect(register.status).toBe(201);

    // 3. Connexion
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'integration@test.com',
        password: 'Password123'
      });

    expect(login.status).toBe(200);
    expect(login.body.token).toBeDefined();

    const token = login.body.token;

    // 4. Creation de commande
    const order = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [
          {
            productId: product._id.toString(),
            quantity: 2
          }
        ]
      });

    expect(order.status).toBe(201);
    expect(order.body.total).toBe(1000);
    expect(order.body.status).toBe('pending');

    // 5. Verification du stock
    const updatedProduct = await Product.findById(product._id);

    expect(updatedProduct.stock).toBe(8);

    // 6. Verification des commandes
    const orders = await request(app)
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`);

    expect(orders.status).toBe(200);
    expect(orders.body.data).toHaveLength(1);
    expect(orders.body.data[0].total).toBe(1000);
  });
});