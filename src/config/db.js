const mongoose = require('mongoose');

async function connectDB(uri = process.env.MONGO_URI) {
  try {
    await mongoose.connect(uri);
    console.log('MongoDB connecté');
  } catch (err) {
    console.error('Connexion MongoDB impossible :', err.message);
    process.exit(1);
  }
}

module.exports = connectDB;