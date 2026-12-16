const mongoose = require('mongoose');
const Review = require('../models/Review');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

// Recalculer la note moyenne
async function updateRating(productId) {
  const result = await Review.aggregate([
    {
      $match: {
        product: new mongoose.Types.ObjectId(productId)
      }
    },
    {
      $group: {
        _id: '$product',
        rating: { $avg: '$rating' },
        ratingCount: { $sum: 1 }
      }
    }
  ]);

  await Product.updateOne(
    { _id: productId },
    {
      $set: {
        rating: result[0]?.rating || 0,
        ratingCount: result[0]?.ratingCount || 0
      }
    }
  );
}

// GET : Liste des avis
exports.list = async (req, res) => {
  const { id } = req.params;
  const { cursor } = req.query;

  const rawLimit = Number(req.query.limit ?? 10);

  if (!Number.isInteger(rawLimit) || rawLimit < 1) {
    throw httpError(400, 'Limite invalide');
  }

  const limit = Math.min(rawLimit, 50);

  if (
    cursor !== undefined &&
    !mongoose.isObjectIdOrHexString(cursor)
  ) {
    throw httpError(400, 'Curseur invalide');
  }

  if (!(await Product.exists({
  _id: id,
  deletedAt: null
}))) {
    throw httpError(404, 'Produit introuvable');
  }

  const filter = { product: id };

  if (cursor) {
    filter._id = { $lt: cursor };
  }

  const reviews = await Review.find(filter)
    .populate('user', 'nom')
    .sort({ _id: -1 })
    .limit(limit + 1);

  const hasMore = reviews.length > limit;

  if (hasMore) {
    reviews.pop();
  }

  const nextCursor = hasMore
    ? reviews[reviews.length - 1]._id.toString()
    : null;

  res.json({
    data: reviews,
    nextCursor
  });
};

// POST : Ajouter un avis
exports.create = async (req, res) => {
  const { id } = req.params;
  const { rating, comment } = req.body;

  if (!(await Product.exists({
  _id: id,
  deletedAt: null
}))) {
    throw httpError(404, 'Produit introuvable');
  }

  let review;

  try {
    review = await Review.create({
      product: id,
      user: req.user.id,
      rating,
      comment
    });
  } catch (err) {
    if (err.code === 11000) {
      throw httpError(
        409,
        'Vous avez deja note ce produit'
      );
    }

    throw err;
  }

  await updateRating(id);

  await review.populate('user', 'nom');

  res.status(201).json(review);
};

// DELETE : Supprimer un avis
exports.remove = async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    throw httpError(404, 'Avis introuvable');
  }

  const isOwner =
    review.user.toString() === req.user.id;

  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw httpError(403, 'Acces interdit');
  }

  const productId = review.product;

  await review.deleteOne();

  await updateRating(productId);

  res.status(204).send();
};