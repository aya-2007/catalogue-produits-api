const Order = require('../models/Order');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');
const mongoose = require('mongoose');
const statsCache = require('../utils/statsCache');

exports.create = async (req, res) => {
  const wanted = new Map();

  for (const { productId, quantity } of req.body.items) {
    wanted.set(
      productId,
      (wanted.get(productId) || 0) + quantity
    );
  }

  const session = await mongoose.startSession();

  let order;

  try {
    await session.withTransaction(async () => {
      const items = [];
      let total = 0;

      for (const [productId, quantity] of wanted) {

        const product = await Product.findOneAndUpdate(
          {
  _id: productId,
  deletedAt: null,
  stock: { $gte: quantity }
},
          {
            $inc: { stock: -quantity }
          },
          {
            session,
            returnDocument: 'after'
          }
        );

        if (!product) {
          const exists = await Product.exists({
  _id: productId,
  deletedAt: null
}).session(session);

          if (!exists) {
            throw httpError(
              404,
              `Produit introuvable : ${productId}`
            );
          }

          throw httpError(
            400,
            `Stock insuffisant : ${productId}`
          );
        }

        items.push({
          product: product._id,
          title: product.title,
          price: product.price,
          quantity
        });

        total += product.price * quantity;
      }

      total = Math.round(total * 100) / 100;

      const orders = await Order.create(
        [
          {
            user: req.user.id,
            items,
            total
          }
        ],
        { session }
      );

      order = orders[0];
    });

    statsCache.invalidate();

res.status(201).json(order);

  } finally {
    await session.endSession();
  }
};
exports.list = async (req, res) => {
  const isAdmin = req.user.role === 'admin';

  const query = Order.find(
    isAdmin ? {} : { user: req.user.id }
  )
    .sort({ createdAt: -1 })
    .populate('items.product', 'title price thumbnail');

  if (isAdmin) {
    query.populate('user', 'nom email');
  }

  res.json({ data: await query });
};

exports.getOne = async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    throw httpError(404, 'Commande introuvable');
  }

  if (
    req.user.role !== 'admin' &&
    order.user.toString() !== req.user.id
  ) {
    throw httpError(
      403,
      'Accès refusé : cette commande ne vous appartient pas'
    );
  }

  res.json(order);
};