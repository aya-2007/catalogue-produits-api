const request = require('supertest');
const mongoose = require('mongoose');
const Order = require('../src/models/Order');
const {
  app, connect, disconnect,
  clearDb, tokenFor
} = require('./helpers');

const Product = require('../src/models/Product');

beforeAll(connect);
afterAll(disconnect);
beforeEach(clearDb);

const mkProduct = (over = {}) =>
  Product.create({
    title: 'Casque',
    category: 'audio',
    price: 19.99,
    stock: 5,
    ...over
  });

describe('POST /orders', () => {
  it('201 : recalcule le total côté serveur et décrémente le stock', async () => {
    const p = await mkProduct();
    const { token } = await tokenFor();

    const res = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{
          productId: p.id,
          quantity: 2,
          price: 0.01
        }],
        total: 0.01
      });

    expect(res.status).toBe(201);
    expect(res.body.total).toBe(39.98);

    expect(res.body.items[0]).toMatchObject({
      title: 'Casque',
      price: 19.99,
      quantity: 2
    });

    expect(res.body.status).toBe('pending');

    expect((await Product.findById(p.id))
      .stock).toBe(3);
  });

  it('400 : rollback de la transaction si stock insuffisant', async () => {
  const a = await mkProduct({
    title: 'Produit A',
    stock: 10
  });

  const b = await mkProduct({
    title: 'Produit B',
    stock: 0
  });

  const { token } = await tokenFor();

  const res = await request(app)
    .post('/api/v1/orders')
    .set('Authorization', `Bearer ${token}`)
    .send({
      items: [
        { productId: a.id, quantity: 2 },
        { productId: b.id, quantity: 1 }
      ]
    });

  expect(res.status).toBe(400);

  // Verification du rollback
  const productA = await Product.findById(a.id);
  const productB = await Product.findById(b.id);

  expect(productA.stock).toBe(10);
  expect(productB.stock).toBe(0);

  // Aucune commande creee
  expect(await Order.countDocuments()).toBe(0);
});

  it('404 : produit inexistant ; 400 : corps invalide ; 401 : sans jeton', async () => {
    const { token } = await tokenFor();

    const auth = {
      Authorization: `Bearer ${token}`
    };

    const missing = await request(app)
      .post('/api/v1/orders')
      .set(auth)
      .send({
        items: [{
          productId: new mongoose.Types.ObjectId().toString(),
          quantity: 1
        }]
      });

    expect(missing.status).toBe(404);

    expect((await request(app)
      .post('/api/v1/orders')
      .set(auth)
      .send({ items: [] }))
      .status).toBe(400);

    expect((await request(app)
      .post('/api/v1/orders')
      .send({}))
      .status).toBe(401);
  });
});

describe('GET /orders et /orders/:id', () => {
  it('un user ne voit que ses commandes, un admin les voit toutes', async () => {
    const p = await mkProduct({ stock: 50 });

    const u1 = await tokenFor({
      email: 'u1@test.com'
    });

    const u2 = await tokenFor({
      email: 'u2@test.com'
    });

    const adm = await tokenFor({
      email: 'a@test.com',
      role: 'admin'
    });

    const order = (t) =>
      request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${t}`)
        .send({
          items: [{
            productId: p.id,
            quantity: 1
          }]
        });

    const o1 = (await order(u1.token)).body;

    await order(u2.token);

    const mine = await request(app)
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${u1.token}`);

    expect(mine.body.data).toHaveLength(1);

    const all = await request(app)
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${adm.token}`);

    expect(all.body.data).toHaveLength(2);

    expect((await request(app)
      .get(`/api/v1/orders/${o1.id}`)
      .set('Authorization', `Bearer ${u1.token}`))
      .status).toBe(200);

    expect((await request(app)
      .get(`/api/v1/orders/${o1.id}`)
      .set('Authorization', `Bearer ${u2.token}`))
      .status).toBe(403);

    expect((await request(app)
      .get(`/api/v1/orders/${o1.id}`)
      .set('Authorization', `Bearer ${adm.token}`))
      .status).toBe(200);

    expect((await request(app)
      .get(`/api/v1/orders/${new mongoose.Types.ObjectId()}`)
      .set('Authorization', `Bearer ${u1.token}`))
      .status).toBe(404);
  });
});