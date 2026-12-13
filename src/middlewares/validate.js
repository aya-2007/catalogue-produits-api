const mongoose = require('mongoose');
const { validationResult } = require('express-validator');

// Renvoie 400 avec la liste des erreurs d'express-validator
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return res.status(400).json({ message: 'Données invalides', errors });
}

// Rejette un identifiant MongoDB invalide avec 400
function validateObjectId(param = 'id') {
  return (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params[param])) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }
    next();
  };
}

module.exports = { validate, validateObjectId };