const request = require('supertest');
const mongoose = require('mongoose');
const Product = require('../src/models/Product');

const {
  app, connect, disconnect, clearDb,
  tokenFor, seedProducts
} = require('./helpers');

beforeAll(connect);
afterAll(disconnect);
beforeEach(clearDb);

const newProduct = {
  title: 'Nouveau',
  category: 'phones',
  price: 99.9,
  stock: 3
};

describe('GET /products', () => {
  it('200 : liste paginée', async () => {
    await seedProducts(15);

    const res = await request(app)
      .get('/api/v1/products?page=2&limit=10');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      page: 2,
      total: 15,
      pages: 2
    });

    expect(res.body.data).toHaveLength(5);
    expect(res.body.data[0].id).toBeDefined();
  });

  it('plafonne limit à 50', async () => {
    await seedProducts(3);

    const res = await request(app)
      .get('/api/v1/products?limit=1000');

    expect(res.status).toBe(200);
    expect(res.body.pages).toBe(1);
  });

  it('filtre par catégorie, recherche et tri', async () => {
    await seedProducts(15);

    const cat = await request(app)
      .get('/api/v1/products?category=phones');

    expect(cat.body.total).toBe(8);
    expect(cat.body.data.every(
      p => p.category === 'phones'
    )).toBe(true);

    const q = await request(app)
      .get('/api/v1/products?q=produit 1');

    expect(q.body.data.every(
      p => /produit 1/i.test(p.title)
    )).toBe(true);

    const sorted = await request(app)
      .get('/api/v1/products?sort=-price&limit=3');

    const prices = sorted.body.data.map(p => p.price);

    expect(prices).toEqual(
      [...prices].sort((a, b) => b - a)
    );
  });

  it('la recherche ne casse pas sur des caractères spéciaux (regex)', async () => {
    const res = await request(app)
      .get('/api/v1/products?q=(*');

    expect(res.status).toBe(200);
  });
});

describe('GET /products/categories', () => {
  it('liste les catégories distinctes', async () => {
    await seedProducts(4);

    const res = await request(app)
      .get('/api/v1/products/categories');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(['laptops', 'phones']);
  });
});

describe('GET /products/:id', () => {
  it('200 puis 404 puis 400', async () => {
    const [p] = await seedProducts(1);

    expect((await request(app)
      .get(`/api/v1/products/${p.id}`))
      .status).toBe(200);

    expect((await request(app)
      .get(`/api/v1/products/${new mongoose.Types.ObjectId()}`))
      .status).toBe(404);

    expect((await request(app)
      .get('/api/v1/products/abc'))
      .status).toBe(400);
  });
});

describe('POST/PUT/DELETE /products (admin)', () => {
  it('401 sans jeton', async () => {
    expect((await request(app)
      .post('/api/v1/products')
      .send(newProduct))
      .status).toBe(401);
  });

  it('403 avec un compte user', async () => {
    const { token } = await tokenFor({
      email: 'u@test.com'
    });

    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .send(newProduct);

    expect(res.status).toBe(403);
  });

  it('201 avec un compte admin, puis modification et suppression', async () => {
    const { token } = await tokenFor({
      email: 'a@test.com',
      role: 'admin'
    });

    const auth = {
      Authorization: `Bearer ${token}`
    };

    const created = await request(app)
      .post('/api/v1/products')
      .set(auth)
      .send(newProduct);

    expect(created.status).toBe(201);
    expect(created.body.price).toBe(99.9);

    const id = created.body.id;

    const updated = await request(app)
      .put(`/api/v1/products/${id}`)
      .set(auth)
      .send({ price: 50 });

    expect(updated.status).toBe(200);
    expect(updated.body.price).toBe(50);
    expect(updated.body.title).toBe('Nouveau');

    expect((await request(app)
      .delete(`/api/v1/products/${id}`)
      .set(auth)).status).toBe(204);

    expect((await request(app)
      .delete(`/api/v1/products/${id}`)
      .set(auth)).status).toBe(404);
  });

  it('400 : données invalides', async () => {
    const { token } = await tokenFor({
      email: 'a@test.com',
      role: 'admin'
    });

    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: '',
        category: 'x',
        price: -5,
        stock: 1.5
      });

    expect(res.status).toBe(400);

    expect(res.body.errors.map(e => e.field))
      .toEqual(expect.arrayContaining([
        'title', 'price', 'stock'
      ]));
  });
});

describe('Bonus : Soft Delete', () => {

  it('conserve le produit dans MongoDB apres suppression', async () => {
    const { token } = await tokenFor({
      email: 'admin@test.com',
      role: 'admin'
    });

    const [product] = await seedProducts(1);

    const res = await request(app)
      .delete(`/api/v1/products/${product.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(204);

    const saved = await Product.findById(product.id);

    expect(saved).not.toBeNull();
    expect(saved.isDeleted).toBe(true);
    expect(saved.deletedAt).toBeInstanceOf(Date);
  });

  it('masque le produit supprime du catalogue', async () => {
    const { token } = await tokenFor({
      email: 'admin@test.com',
      role: 'admin'
    });

    const [product] = await seedProducts(1);

    const deleted = await request(app)
      .delete(`/api/v1/products/${product.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleted.status).toBe(204);

    const list = await request(app)
      .get('/api/v1/products');

    expect(list.status).toBe(200);
    expect(list.body.total).toBe(0);
    expect(list.body.data).toHaveLength(0);

    const detail = await request(app)
      .get(`/api/v1/products/${product.id}`);

    expect(detail.status).toBe(404);

    const categories = await request(app)
      .get('/api/v1/products/categories');

    expect(categories.status).toBe(200);
    expect(categories.body.data).toHaveLength(0);
  });

});

describe('Bonus : Recherche plein texte', () => {

  it('combine la recherche textuelle et les filtres', async () => {
    await Product.create([
      {
        title: 'Mascara Beauty',
        description: 'Waterproof mascara',
        category: 'beauty',
        price: 20,
        stock: 10
      },
      {
        title: 'Mascara Premium',
        category: 'beauty',
        price: 200,
        stock: 5
      },
      {
        title: 'Mascara Classic',
        category: 'beauty',
        price: 15,
        stock: 0
      }
    ]);

    const res = await request(app)
      .get('/api/v1/products')
      .query({
        q: 'mascara',
        searchMode: 'text',
        maxPrice: 100,
        inStock: true
      });

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.data[0].title).toBe('Mascara Beauty');
    expect(res.body.data[0].score).toBeGreaterThan(0);
  });

});