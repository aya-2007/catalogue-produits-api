const router = require('express').Router();
const { body } = require('express-validator');

const { wrap } = require('../middlewares/errorHandler');
const {
  validate,
  validateObjectId
} = require('../middlewares/validate');

const auth = require('../middlewares/auth');
const ctrl = require('../controllers/reviewController');

// Liste des avis
router.get(
  '/products/:id/reviews',
  validateObjectId(),
  wrap(ctrl.list)
);

// Ajouter un avis
router.post(
  '/products/:id/reviews',
  auth,
  validateObjectId(),
  [
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('La note doit etre comprise entre 1 et 5')
      .toInt(),

    body('comment')
      .optional()
      .isString()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Commentaire invalide : maximum 500 caracteres')
  ],
  validate,
  wrap(ctrl.create)
);

// Supprimer un avis
router.delete(
  '/reviews/:id',
  auth,
  validateObjectId(),
  wrap(ctrl.remove)
);

module.exports = router;