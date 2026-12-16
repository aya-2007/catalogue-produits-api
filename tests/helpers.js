const os = require('node:os');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const request = require('supertest');
const app = require('../app');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const statsCache = require('../src/utils/statsCache');

const connect = async () => {
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
    runtimeAdapters: { os }
  });

  const dbName = mongoose.connection.db.databaseName;

  if (!/(^test$|_test$)/i.test(dbName)) {
    await mongoose.disconnect();
    throw new Error('Base de test obligatoire');
  }

  const info = await mongoose.connection.db
    .admin()
    .command({ hello: 1 });

  if (!info.setName) {
    await mongoose.disconnect();
    throw new Error('Replica Set obligatoire');
  }
if (!/(^test$|_test$)/i.test(mongoose.connection.db?.databaseName || '')) {
  throw new Error('Suppression interdite hors base de test');
}
  await Promise.all(
    Object.values(mongoose.models)
      .map(model => model.init())
  );

  console.log('Base TEST :', dbName);
  console.log('Replica Set :', info.setName);
};

const disconnect = () =>
  mongoose.disconnect();

async function clearDb() {
  statsCache.invalidate();
  const dbName = mongoose.connection.db?.databaseName || '';

  if (!/(^test$|_test$)/i.test(dbName)) {
    throw new Error('Suppression interdite hors base de test');
  }

  await Promise.all(
    Object.values(mongoose.connection.collections)
      .map(c => c.deleteMany({}))
  );
}

async function createUser({
  nom = 'Test',
  email = 'user@test.com',
  password = 'password123',
  role = 'user'
} = {}) {
  return User.create({
    nom,
    email,
    password: await bcrypt.hash(password, 4),
    role
  });
}

async function tokenFor(opts) {
  const user = await createUser(opts);

  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({
      email: user.email,
      password: opts?.password || 'password123'
    });

  return {
    token: res.body.token,
    user
  };
}

const makeProducts = (n = 15) =>
  Array.from({ length: n }, (_, i) => ({
    title: `Produit ${i + 1}`,
    description: 'desc',
    category: i % 2 === 0 ? 'phones' : 'laptops',
    price: 10 + i,
    stock: 5,
    rating: (i % 5) + 1,
    thumbnail: '',
  }));

const seedProducts = (n) =>
  Product.insertMany(makeProducts(n));

module.exports = {
  app,
  connect,
  disconnect,
  clearDb,
  createUser,
  tokenFor,
  seedProducts
};