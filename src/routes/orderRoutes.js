const router = require('express').Router();
const { body } = require('express-validator');
const { wrap } = require('../middlewares/errorHandler');
const { validate, validateObjectId } = require('../middlewares/validate');
const auth = require('../middlewares/auth');
const ctrl = require('../controllers/orderController');

router.use(auth);

router.post(
  '/',
  [
    body('items').isArray({ min: 1 })
      .withMessage('La commande doit contenir au moins un article'),

    body('items.*.productId').isMongoId()
      .withMessage('productId invalide'),

    body('items.*.quantity').isInt({ min: 1, max: 100 })
      .withMessage('Quantité invalide (entier entre 1 et 100)')
      .toInt(),
  ],
  validate,
  wrap(ctrl.create)
);

router.get('/', wrap(ctrl.list));

router.get('/:id', validateObjectId(), wrap(ctrl.getOne));

module.exports = router;