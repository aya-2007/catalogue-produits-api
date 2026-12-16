const request = require('supertest');
const Product = require('../src/models/Product');
const Review = require('../src/models/Review');

const {
  app, connect, disconnect,
  clearDb, tokenFor, createUser
} = require('./helpers');

beforeAll(connect);
afterAll(disconnect);
beforeEach(clearDb);

let product;

beforeEach(async () => {
  product = await Product.create({
    title: 'Produit Test',
    category: 'phones',
    price: 100,
    stock: 10,
    rating: 0,
    ratingCount: 0
  });
});

function publish(token, rating = 5) {
  return request(app)
    .post(`/api/v1/products/${product.id}/reviews`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      rating,
      comment: 'Bon produit'
    });
}

describe('API des avis', () => {

  it('201 : creation d un avis', async () => {
    const { token } = await tokenFor();

    const res = await publish(token);

    expect(res.status).toBe(201);
    expect(await Review.countDocuments()).toBe(1);
  });

  it('400 : note invalide', async () => {
    const { token } = await tokenFor();

    const res = await publish(token, 6);

    expect(res.status).toBe(400);
    expect(await Review.countDocuments()).toBe(0);
  });

  it('401 : sans authentification', async () => {
    const res = await request(app)
      .post(`/api/v1/products/${product.id}/reviews`)
      .send({ rating: 5 });

    expect(res.status).toBe(401);
  });

  it('409 : avis en double', async () => {
    const { token } = await tokenFor();

    expect((await publish(token)).status).toBe(201);
    expect((await publish(token)).status).toBe(409);

    expect(await Review.countDocuments()).toBe(1);
  });

  it('403 : suppression par un autre utilisateur', async () => {
    const owner = await tokenFor({
      email: 'owner@test.com'
    });

    const other = await tokenFor({
      email: 'other@test.com'
    });

    expect((await publish(owner.token)).status).toBe(201);

    const review = await Review.findOne();

    const res = await request(app)
      .delete(`/api/v1/reviews/${review.id}`)
      .set('Authorization', `Bearer ${other.token}`);

    expect(res.status).toBe(403);
    expect(await Review.countDocuments()).toBe(1);
  });

  it('204 : suppression par le proprietaire', async () => {
    const { token } = await tokenFor();

    expect((await publish(token)).status).toBe(201);

    const review = await Review.findOne();

    const res = await request(app)
      .delete(`/api/v1/reviews/${review.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(204);
    expect(await Review.countDocuments()).toBe(0);

    const updated = await Product.findById(product.id);

    expect(updated.rating).toBe(0);
    expect(updated.ratingCount).toBe(0);
  });

  it('recalcule rating et ratingCount', async () => {
    const u1 = await tokenFor({
      email: 'u1@test.com'
    });

    const u2 = await tokenFor({
      email: 'u2@test.com'
    });

    expect((await publish(u1.token, 5)).status).toBe(201);
    expect((await publish(u2.token, 3)).status).toBe(201);

    const updated = await Product.findById(product.id);

    expect(updated.rating).toBe(4);
    expect(updated.ratingCount).toBe(2);
  });

  it('pagination par curseur sans doublons', async () => {
    for (let i = 0; i < 3; i++) {
      const user = await createUser({
        email: `client${i}@test.com`
      });

      await Review.create({
        product: product._id,
        user: user._id,
        rating: 4,
        comment: `Avis ${i}`
      });
    }

    const first = await request(app)
      .get(`/api/v1/products/${product.id}/reviews`)
      .query({ limit: 2 });

    expect(first.status).toBe(200);
    expect(first.body.data).toHaveLength(2);
    expect(first.body.nextCursor).toBeTruthy();

    const second = await request(app)
      .get(`/api/v1/products/${product.id}/reviews`)
      .query({
        limit: 2,
        cursor: first.body.nextCursor
      });

    expect(second.status).toBe(200);
    expect(second.body.data).toHaveLength(1);
    expect(second.body.nextCursor).toBeNull();

    const ids = [
      ...first.body.data,
      ...second.body.data
    ].map(r => r.id || r._id);

    expect(new Set(ids).size).toBe(3);
  });

  it('400 : curseur invalide', async () => {
    const res = await request(app)
      .get(`/api/v1/products/${product.id}/reviews`)
      .query({ cursor: 'invalide' });

    expect(res.status).toBe(400);
  });

});