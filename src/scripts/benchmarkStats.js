require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const os = require('node:os');
const Order = require('../models/Order');

async function benchmark() {
  await mongoose.connect(process.env.MONGO_URI, {
    runtimeAdapters: { os }
  });

  await Order.init();

  const filter = {
    status: { $in: ['paid', 'shipped'] }
  };

  // Methode 1 : JavaScript
  console.time('Find + Reduce');

  const orders = await Order.find(filter)
    .select('total -_id')
    .lean();

  const totalJS = orders.reduce(
    (sum, order) => sum + order.total,
    0
  );

  console.timeEnd('Find + Reduce');

  // Methode 2 : Aggregation MongoDB
  console.time('Aggregation');

  const result = await Order.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        revenue: { $sum: '$total' },
        orderCount: { $sum: 1 }
      }
    }
  ]);

  console.timeEnd('Aggregation');

  console.table([
    {
      methode: 'Find + Reduce',
      documentsTransferes: orders.length,
      revenue: Number(totalJS.toFixed(2))
    },
    {
      methode: 'Aggregation',
      documentsTransferes: result.length,
      revenue: Number(
        (result[0]?.revenue || 0).toFixed(2)
      )
    }
  ]);
}

benchmark()
  .catch(console.error)
  .finally(async () => {
    await mongoose.disconnect();
  });