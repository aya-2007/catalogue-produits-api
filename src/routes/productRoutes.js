const router = require('express').Router();
const { body } = require('express-validator');
const { wrap } = require('../middlewares/errorHandler');
const { validate, validateObjectId } = require('../middlewares/validate');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const ctrl = require('../controllers/productController');

const rules = (required) => {
  const f = (name) => (required ? body(name) : body(name).optional());

  return [
    f('title').isString().trim().notEmpty()
      .withMessage('Le titre est obligatoire'),

    f('category').isString().trim().notEmpty()
      .withMessage('La catégorie est obligatoire'),

    f('price').isFloat({ min: 0 })
      .withMessage('Le prix doit être un nombre positif').toFloat(),

    body('stock').optional().isInt({ min: 0 })
      .withMessage('Le stock doit être un entier positif ou nul').toInt(),

    body('rating').optional().isFloat({ min: 0, max: 5 })
      .withMessage('La note doit être comprise entre 0 et 5').toFloat(),

    body('description').optional().isString()
      .withMessage('Description invalide'),

    body('thumbnail').optional().isString()
      .withMessage('Image invalide'),
  ];
};

// Routes publiques
router.get('/', wrap(ctrl.list));
router.get('/categories', wrap(ctrl.categories));
router.get('/:id', validateObjectId(), wrap(ctrl.getOne));

// Routes protégées : Admin uniquement
router.post('/', auth, authorize('admin'), rules(true), validate, wrap(ctrl.create));

router.put('/:id', auth, authorize('admin'), validateObjectId(), rules(false), validate, wrap(ctrl.update));

router.delete('/:id', auth, authorize('admin'), validateObjectId(), wrap(ctrl.remove));

module.exports = router;