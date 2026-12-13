const Product = require('../models/Product');
const httpError = require('../utils/httpError');

const SORTS = { price: { price: 1 }, '-price': { price: -1 }, rating: { rating: -1 }, '-rating': { rating: -1 } };
const FIELDS = ['title', 'description', 'category', 'price', 'stock', 'rating', 'thumbnail'];

const pick = (body) => Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.list = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50); // plafonné à 50

  const filter = {};
  if (typeof req.query.category === 'string' && req.query.category) filter.category = req.query.category;
  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    filter.title = { $regex: escapeRegex(req.query.q.trim()), $options: 'i' };
  }

  const sort = { ...(SORTS[req.query.sort] || { createdAt: -1 }), _id: 1 }; // _id : tri stable

  const [data, total] = await Promise.all([
    Product.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({ data, page, total, pages: Math.ceil(total / limit) });
};

exports.categories = async (req, res) => {
  const data = (await Product.distinct('category')).sort();
  res.json({ data });
};

exports.getOne = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Produit introuvable');
  res.json(product);
};

exports.create = async (req, res) => {
  const product = await Product.create(pick(req.body));
  res.status(201).json(product);
};

exports.update = async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, pick(req.body), {
    new: true,
    runValidators: true,
  });
  if (!product) throw httpError(404, 'Produit introuvable');
  res.json(product);
};

exports.remove = async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);

  if (!product) {
    throw httpError(404, 'Produit introuvable');
  }

  res.status(204).send();
};