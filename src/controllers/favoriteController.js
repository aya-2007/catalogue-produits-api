const User = require('../models/User');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

// GET : Mes favoris
exports.list = async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('favorites')
    .populate({
      path: 'favorites',
      select: 'title price thumbnail',
      match: { deletedAt: null }
    });

  if (!user) {
    throw httpError(404, 'Utilisateur introuvable');
  }

  res.json({
    data: user.favorites
  });
};

// POST : Ajouter un favori
exports.add = async (req, res) => {
  const { productId } = req.params;

  if (!(await Product.exists({
    _id: productId,
    deletedAt: null
  }))) {
    throw httpError(404, 'Produit introuvable');
  }

  await User.updateOne(
    { _id: req.user.id },
    {
      $addToSet: {
        favorites: productId
      }
    }
  );

  res.json({
    message: 'Produit ajoute aux favoris'
  });
};

// DELETE : Retirer un favori
exports.remove = async (req, res) => {
  const { productId } = req.params;

  await User.updateOne(
    { _id: req.user.id },
    {
      $pull: {
        favorites: productId
      }
    }
  );

  res.status(204).send();
};