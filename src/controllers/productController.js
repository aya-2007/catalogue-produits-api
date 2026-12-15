const Product = require('../models/Product');
const httpError = require('../utils/httpError');

const SORTS = {
  price: { price: 1 },
  '-price': { price: -1 },
  rating: { rating: -1 },
  '-rating': { rating: -1 }
};

const FIELDS = [
  'title',
  'description',
  'category',
  'price',
  'stock',
  'thumbnail'
];

const pick = (body) =>
  Object.fromEntries(
    FIELDS
      .filter(f => body[f] !== undefined)
      .map(f => [f, body[f]])
  );

const escapeRegex = (s) =>
  s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function parsePrice(value, name) {
  if (value === undefined) return undefined;

  if (typeof value !== 'string' || !value.trim()) {
    throw httpError(400, `${name} invalide`);
  }

  const price = Number(value);

  if (!Number.isFinite(price) || price < 0) {
    throw httpError(400, `${name} invalide`);
  }

  return price;
}

// GET : Liste des produits
exports.list = async (req, res) => {
  const page = Math.max(
    parseInt(req.query.page, 10) || 1, 1
  );

  const limit = Math.min(
    Math.max(parseInt(req.query.limit, 10) || 12, 1),
    50
  );

  const filter = {};

  // Filtre par categorie
  if (
    typeof req.query.category === 'string' &&
    req.query.category
  ) {
    filter.category = req.query.category;
  }

  // Recherche securisee
  if (
    typeof req.query.q === 'string' &&
    req.query.q.trim()
  ) {
    filter.title = {
      $regex: escapeRegex(req.query.q.trim()),
      $options: 'i'
    };
  }

  // Filtre par prix
  const minPrice = parsePrice(
    req.query.minPrice, 'minPrice'
  );

  const maxPrice = parsePrice(
    req.query.maxPrice, 'maxPrice'
  );

  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    throw httpError(
      400,
      'Le prix minimum depasse le prix maximum'
    );
  }

  if (
    minPrice !== undefined ||
    maxPrice !== undefined
  ) {
    filter.price = {};

    if (minPrice !== undefined) {
      filter.price.$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      filter.price.$lte = maxPrice;
    }
  }

  // Filtre par disponibilite
  if (req.query.inStock === 'true') {
    filter.stock = { $gt: 0 };
  } else if (
    req.query.inStock !== undefined &&
    req.query.inStock !== 'false'
  ) {
    throw httpError(400, 'inStock invalide');
  }

  // Tri stable
  const selectedSort = Object.hasOwn(
    SORTS, req.query.sort
  )
    ? SORTS[req.query.sort]
    : { createdAt: -1 };

  const sort = {
    ...selectedSort,
    _id: 1
  };

  // Requete optimisee
  const [products, total] = await Promise.all([
    Product.find(filter)
      .select(
        'title description category price stock rating ratingCount thumbnail createdAt updatedAt'
      )
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Product.countDocuments(filter)
  ]);

  // Conserver le format id utilise par React
  const data = products.map(({ _id, ...product }) => ({
    ...product,
    id: _id.toString()
  }));

  res.json({
    data,
    page,
    total,
    pages: Math.ceil(total / limit)
  });
};

// GET : Categories
exports.categories = async (req, res) => {
  const data = (
    await Product.distinct('category')
  ).sort();

  res.json({ data });
};

// GET : Un produit
exports.getOne = async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    throw httpError(404, 'Produit introuvable');
  }

  res.json(product);
};

// POST : Ajouter un produit
exports.create = async (req, res) => {
  const product = await Product.create(pick(req.body));

  res.status(201).json(product);
};

// PUT : Modifier un produit
exports.update = async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    pick(req.body),
    {
      returnDocument: 'after',
      runValidators: true
    }
  );

  if (!product) {
    throw httpError(404, 'Produit introuvable');
  }

  res.json(product);
};

// DELETE : Supprimer un produit
exports.remove = async (req, res) => {
  const product = await Product.findByIdAndDelete(
    req.params.id
  );

  if (!product) {
    throw httpError(404, 'Produit introuvable');
  }

  res.status(204).send();
};