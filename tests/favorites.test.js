const request = require('supertest');
const Product = require('../src/models/Product');
const User = require('../src/models/User');

const {
  app, connect, disconnect,
  clearDb, tokenFor
} = require('./helpers');

beforeAll(connect);
afterAll(disconnect);
beforeEach(clearDb);

const URL = '/api/v1/users/me/favorites';

let product;

beforeEach(async () => {
  product = await Product.create({
    title: 'Telephone Test',
    category: 'phones',
    price: 200,
    stock: 10
  });
});

describe('API des favoris', () => {

  it('ajout aux favoris sans doublon', async () => {
    const { token, user } = await tokenFor();

    for (let i = 0; i < 2; i++) {
      const res = await request(app)
        .post(`${URL}/${product.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
    }

    const updated = await User.findById(user.id);

    expect(updated.favorites).toHaveLength(1);

    const res = await request(app)
      .get(URL)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Telephone Test');
  });

  it('retire un produit des favoris', async () => {
    const { token, user } = await tokenFor();

    const added = await request(app)
      .post(`${URL}/${product.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(added.status).toBe(200);

    const res = await request(app)
      .delete(`${URL}/${product.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(204);

    const updated = await User.findById(user.id);

    expect(updated.favorites).toHaveLength(0);

    const list = await request(app)
      .get(URL)
      .set('Authorization', `Bearer ${token}`);

    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(0);
  });

  it('401 : favoris sans authentification', async () => {
    const res = await request(app).get(URL);

    expect(res.status).toBe(401);
  });

});