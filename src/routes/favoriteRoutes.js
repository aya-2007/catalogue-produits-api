const router = require('express').Router();

const { param } = require('express-validator');
const { wrap } = require('../middlewares/errorHandler');
const { validate } = require('../middlewares/validate');

const auth = require('../middlewares/auth');
const ctrl = require('../controllers/favoriteController');

const productIdRule = param('productId')
  .isMongoId()
  .withMessage('Identifiant du produit invalide');

// Liste des favoris
router.get(
  '/me/favorites',
  auth,
  wrap(ctrl.list)
);

// Ajouter un favori
router.post(
  '/me/favorites/:productId',
  auth,
  productIdRule,
  validate,
  wrap(ctrl.add)
);

// Retirer un favori
router.delete(
  '/me/favorites/:productId',
  auth,
  productIdRule,
  validate,
  wrap(ctrl.remove)
);

module.exports = router;