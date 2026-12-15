const router = require('express').Router();
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const { wrap } = require('../middlewares/errorHandler');
const { validate } = require('../middlewares/validate');
const auth = require('../middlewares/auth');
const ctrl = require('../controllers/authController');

// Protection contre les attaques par force brute
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'test' ? 10000 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Trop de tentatives de connexion, réessayez plus tard'
  },
});

// Limitation des demandes de renouvellement
const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'test' ? 10000 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Trop de demandes de renouvellement'
  },
});

// Inscription
router.post(
  '/register',
  [
    body('nom')
  .isString()
  .bail()
  .trim()
  .notEmpty()
  .withMessage('Le nom est obligatoire'),

    body('email')
  .isString()
  .withMessage('Email doit etre une chaine')
  .bail()
  .isEmail()
  .withMessage('Email invalide')
  .bail()
  .normalizeEmail(),

    body('password')
      .isString()
      .isLength({ min: 8 })
      .withMessage(
        'Le mot de passe doit contenir au moins 8 caractères'
      ),
  ],
  validate,
  wrap(ctrl.register)
);

// Connexion
router.post(
  '/login',
  loginLimiter,
  [
    body('email')
      .isEmail()
      .withMessage('Email invalide')
      .normalizeEmail(),

    body('password')
      .isString()
      .notEmpty()
      .withMessage('Mot de passe obligatoire'),
  ],
  validate,
  wrap(ctrl.login)
);

// Renouvellement de l'access token
router.post(
  '/refresh',
  refreshLimiter,
  wrap(ctrl.refresh)
);

// Deconnexion
router.post(
  '/logout',
  wrap(ctrl.logout)
);

// Profil utilisateur
router.get('/me', auth, wrap(ctrl.me));

module.exports = router;