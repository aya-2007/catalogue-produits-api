require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const connectDB = require('../config/db');
const Product = require('../models/Product');
const User = require('../models/User');
const Review = require('../models/Review');
const Order = require('../models/Order');

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDate() {
  const end = Date.now();
  const start = new Date();
  start.setMonth(start.getMonth() - 12);

  return new Date(
    start.getTime() +
    Math.random() * (end - start.getTime())
  );
}

async function seed() {
  await connectDB();

  // Attendre la creation des index
  await Promise.all([
    User.init(),
    Product.init(),
    Review.init(),
    Order.init()
  ]);

  // 1. Produits
  const res = await fetch(
    'https://dummyjson.com/products?limit=30'
  );

  if (!res.ok) {
    throw new Error(`DummyJSON : ${res.status}`);
  }

  const data = await res.json();
  const products = [];

  for (const p of data.products) {
    const product = await Product.findOneAndUpdate(
      { title: p.title },
      {
        $setOnInsert: {
          title: p.title,
          description: p.description,
          category: p.category,
          price: p.price,
          stock: p.stock,
          thumbnail: p.thumbnail,
          rating: 0,
          ratingCount: 0
        }
      },
      { upsert: true, returnDocument: 'after' }
    );

    products.push(product);
  }

  console.log(`${products.length} produits disponibles`);

  // 2. Administrateur
  const email = (
    process.env.ADMIN_EMAIL || 'admin@example.com'
  ).toLowerCase();

  if (!(await User.exists({ email }))) {
    await User.create({
      nom: 'Administrateur',
      email,
      password: await bcrypt.hash(
        process.env.ADMIN_PASSWORD || 'Admin12345',
        10
      ),
      role: 'admin'
    });
  }

  // 3. Creation de 50 utilisateurs
  // Un seul hachage pour les comptes de demonstration
  const hash = await bcrypt.hash('Demo12345', 10);
  const users = [];

  for (let i = 1; i <= 50; i++) {
    const email = `seed-client${i}@example.com`;

    const user = await User.findOneAndUpdate(
      { email },
      {
        $setOnInsert: {
          nom: `Client ${i}`,
          email,
          password: hash,
          role: 'user'
        }
      },
      { upsert: true, returnDocument: 'after' }
    );

    users.push(user);
  }

  console.log(`${users.length} utilisateurs disponibles`);

  const userIds = users.map(u => u._id);

  // 4. Nettoyer uniquement les anciennes donnees seed
  await Review.deleteMany({
    user: { $in: userIds }
  });

  await Order.deleteMany({
    user: { $in: userIds }
  });

  // 5. Creation de 300 avis uniques
  const reviews = [];

  for (let i = 0; i < users.length; i++) {
    const selected = new Set();

    while (selected.size < 6) {
      selected.add(
        randomInt(0, products.length - 1)
      );
    }

    for (const index of selected) {
      const date = randomDate();

      reviews.push({
        user: users[i]._id,
        product: products[index]._id,
        rating: randomInt(1, 5),
        comment: 'Avis de demonstration',
        createdAt: date,
        updatedAt: date
      });
    }
  }

  await Review.insertMany(reviews);

  console.log(`${reviews.length} avis inseres`);

  // 6. Recalcul des notes par aggregation
  const ratings = await Review.aggregate([
    {
      $group: {
        _id: '$product',
        rating: { $avg: '$rating' },
        ratingCount: { $sum: 1 }
      }
    }
  ]);

  await Product.updateMany(
    {},
    { $set: { rating: 0, ratingCount: 0 } }
  );

  for (const r of ratings) {
    await Product.updateOne(
      { _id: r._id },
      {
        $set: {
          rating: r.rating,
          ratingCount: r.ratingCount
        }
      }
    );
  }

  console.log('Notes moyennes recalculees');

  // 7. Creation de 200 commandes sur 12 mois
  const orders = [];
  const statuses = ['pending', 'paid', 'shipped'];

  for (let i = 0; i < 200; i++) {
    const user = users[randomInt(0, users.length - 1)];
    const product = products[
      randomInt(0, products.length - 1)
    ];

    const quantity = randomInt(1, 3);
    const date = randomDate();

    orders.push({
      user: user._id,
      items: [{
        product: product._id,
        title: product.title,
        price: product.price,
        quantity
      }],
      total: Number(
        (product.price * quantity).toFixed(2)
      ),
      status: statuses[randomInt(0, 2)],
      createdAt: date,
      updatedAt: date
    });
  }

  await Order.insertMany(orders);

  console.log(`${orders.length} commandes inserees`);

  // 8. Verification des index
  console.log('\nIndex Review :');
  console.log(await Review.collection.indexes());

  console.log('\nIndex Product :');
  console.log(await Product.collection.indexes());

  console.log('\nIndex Order :');
  console.log(await Order.collection.indexes());

  console.log('\nSeed termine avec succes !');
}

seed()
  .catch(err => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });