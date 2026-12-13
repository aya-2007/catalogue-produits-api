const router = require('express').Router();
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const { wrap } = require('../middlewares/errorHandler');
const { validate } = require('../middlewares/validate');
const auth = require('../middlewares/auth');
const ctrl = require('../controllers/authController');

// Anti force brute : 10 tentatives / 15 min / IP (désactivé en test)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'test' ? 10000 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Trop de tentatives de connexion, réessayez plus tard' },
});

router.post(
  '/register',
  [
    body('nom').trim().notEmpty().withMessage('Le nom est obligatoire'),
    body('email').isEmail().withMessage('Email invalide').normalizeEmail(),
    body('password').isString().isLength({ min: 8 }).withMessage('Le mot de passe doit contenir au moins 8 caractères'),
  ],
  validate,
  wrap(ctrl.register)
);

router.post(
  '/login',
  loginLimiter,
  [
    body('email').isEmail().withMessage('Email invalide').normalizeEmail(),
    body('password').isString().notEmpty().withMessage('Mot de passe obligatoire'),
  ],
  validate,
  wrap(ctrl.login)
);

router.get('/me', auth, wrap(ctrl.me));

module.exports = router;