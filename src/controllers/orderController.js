const Order = require('../models/Order');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

exports.create = async (req, res) => {
  const wanted = new Map();

  for (const { productId, quantity } of req.body.items) {
    wanted.set(productId, (wanted.get(productId) || 0) + quantity);
  }

  const products = await Product.find({
    _id: { $in: [...wanted.keys()] }
  });

  const byId = new Map(products.map((p) => [p.id, p]));

  const items = [];
  let total = 0;

  for (const [productId, quantity] of wanted) {
    const product = byId.get(productId);

    if (!product) {
      throw httpError(404, `Produit introuvable : ${productId}`);
    }

    if (product.stock < quantity) {
      throw httpError(
        400,
        `Stock insuffisant pour « ${product.title} » (disponible : ${product.stock})`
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

  const decremented = [];

  const restore = () =>
    Promise.all(
      decremented.map((i) =>
        Product.updateOne(
          { _id: i.product },
          { $inc: { stock: i.quantity } }
        )
      )
    );

  try {
    for (const item of items) {
      const r = await Product.updateOne(
        {
          _id: item.product,
          stock: { $gte: item.quantity }
        },
        {
          $inc: { stock: -item.quantity }
        }
      );

      if (r.modifiedCount !== 1) {
        throw httpError(
          400,
          `Stock insuffisant pour « ${item.title} »`
        );
      }

      decremented.push(item);
    }

    const order = await Order.create({
      user: req.user.id,
      items,
      total
    });

    res.status(201).json(order);

  } catch (err) {
    await restore();
    throw err;
  }
};

exports.list = async (req, res) => {
  const isAdmin = req.user.role === 'admin';

  const query = Order.find(
    isAdmin ? {} : { user: req.user.id }
  ).sort({ createdAt: -1 });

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