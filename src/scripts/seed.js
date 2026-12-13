require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const User = require('../models/User');

(async () => {
  await connectDB();

  const res = await fetch('https://dummyjson.com/products?limit=30');
  if (!res.ok) throw new Error(`DummyJSON a répondu ${res.status}`);
  const { products } = await res.json();

  await Product.deleteMany({});
  const docs = products.map((p) => ({
    title: p.title,
    description: p.description,
    category: p.category,
    price: p.price,
    stock: p.stock,
    rating: p.rating,
    thumbnail: p.thumbnail,
  }));
  await Product.insertMany(docs);
  console.log(`${docs.length} produits insérés`);

  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin12345';
  if (!(await User.exists({ email }))) {
    await User.create({ nom: 'Administrateur', email, password: await bcrypt.hash(password, 10), role: 'admin' });
    console.log(`Administrateur créé : ${email}`);
  } else {
    console.log(`Administrateur déjà existant : ${email}`);
  }

  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});