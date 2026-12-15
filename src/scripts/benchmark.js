require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const os = require('node:os');

const categories = [
  'smartphones',
  'laptops',
  'beauty',
  'furniture',
  'groceries'
];

function getStages(plan) {
  const stages = [];

  function visit(node) {
    if (!node || typeof node !== 'object') return;

    if (node.stage) stages.push(node.stage);

    for (const value of Object.values(node)) {
      if (typeof value === 'object') {
        visit(value);
      }
    }
  }

  visit(plan);

  return [...new Set(stages)].join(' -> ');
}

function measure(label, result) {
  return {
    test: label,
    stage: getStages(result.queryPlanner.winningPlan),
    totalDocsExamined:
      result.executionStats.totalDocsExamined,
    nReturned:
      result.executionStats.nReturned,
    executionTimeMillis:
      result.executionStats.executionTimeMillis
  };
}

async function benchmark() {
  await mongoose.connect(process.env.MONGO_URI, {
    dbName: 'catalogue_bench',
    serverSelectionTimeoutMS: 10000,
    runtimeAdapters: { os }
  });

  const db = mongoose.connection.db;

  if (db.databaseName !== 'catalogue_bench') {
    throw new Error('Base benchmark incorrecte');
  }

  const collection = db.collection('products');

  // Nettoyer uniquement la collection de benchmark
  await collection.deleteMany({});
  await collection.dropIndexes();

  console.log('Insertion de 50 000 produits...');

  // Insertion par lots de 1000
  for (let i = 0; i < 50000; i += 1000) {
    const products = [];

    for (let j = 0; j < 1000; j++) {
      products.push({
        title: `Produit ${i + j + 1}`,
        category: categories[
          Math.floor(Math.random() * categories.length)
        ],
        price: Math.floor(Math.random() * 2000) + 1,
        stock: Math.floor(Math.random() * 100)
      });
    }

    await collection.insertMany(products);
  }

  console.log('50 000 produits inseres');

  const filter = {
    category: 'laptops',
    price: {
      $gte: 100,
      $lte: 800
    }
  };

  // 1. Mesure sans index
  const before = await collection
    .find(filter)
    .sort({ price: 1 })
    .explain('executionStats');

  // 2. Creation de l'index compose
  await collection.createIndex({
    category: 1,
    price: 1
  });

  console.log('Index compose cree');

  // 3. Mesure avec index
  const after = await collection
    .find(filter)
    .sort({ price: 1 })
    .explain('executionStats');

  // 4. Comparaison
  console.table([
    measure('Sans index', before),
    measure('Avec index', after)
  ]);

  console.log('Index disponibles :');
  console.log(await collection.indexes());

  console.log('Benchmark termine avec succes');
}

benchmark()
  .catch(err => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });