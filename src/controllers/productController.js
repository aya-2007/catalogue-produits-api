const Product = require('../models/Product');
const httpError = require('../utils/httpError');
const statsCache = require('../utils/statsCache');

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

  const filter = {
  deletedAt: null
};

  // Filtre par categorie
  if (
    typeof req.query.category === 'string' &&
    req.query.category
  ) {
    filter.category = req.query.category;
  }

  // Recherche securisee
    // Recherche classique ou plein texte
  const fullText = req.query.searchMode === 'text';

  const q = typeof req.query.q === 'string'
    ? req.query.q.trim()
    : '';

  if (q) {
    if (fullText) {
      filter.$text = {
        $search: q
      };
    } else {
      filter.title = {
        $regex: escapeRegex(q),
        $options: 'i'
      };
    }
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

    // Tri par pertinence ou tri classique
  const useTextScore = fullText && Boolean(q);

  const selectedSort = Object.hasOwn(
    SORTS, req.query.sort
  )
    ? SORTS[req.query.sort]
    : { createdAt: -1 };

  const sort = useTextScore
    ? {
        score: { $meta: 'textScore' },
        _id: 1
      }
    : {
        ...selectedSort,
        _id: 1
      };

  const query = Product.find(filter)
    .select(
      'title description category price stock rating ratingCount thumbnail createdAt updatedAt'
    );

  if (useTextScore) {
    query.select({
      score: { $meta: 'textScore' }
    });
  }

  const [products, total] = await Promise.all([
    query
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Product.countDocuments(filter)
  ]);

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
// GET : Categories
exports.categories = async (req, res) => {
  const data = (
    await Product.distinct('category', {
      deletedAt: null
    })
  ).sort();

  res.json({ data });
};

// GET : Un produit
exports.getOne = async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    deletedAt: null
  });

  if (!product) {
    throw httpError(404, 'Produit introuvable');
  }

  statsCache.invalidate();
  
  res.json(product);
};

// POST : Ajouter un produit
exports.create = async (req, res) => {
  const product = await Product.create(pick(req.body));

  res.status(201).json(product);
};

// PUT : Modifier un produit
exports.update = async (req, res) => {
  const product = await Product.findOneAndUpdate(
    {
      _id: req.params.id,
      deletedAt: null
    },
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

// DELETE : Soft Delete
exports.remove = async (req, res) => {
  const product = await Product.findOneAndUpdate(
    {
      _id: req.params.id,
      deletedAt: null
    },
    {
      $set: {
        isDeleted: true,
        deletedAt: new Date()
      }
    }
  );

  if (!product) {
    throw httpError(404, 'Produit introuvable');
  }

  res.status(204).send();
};