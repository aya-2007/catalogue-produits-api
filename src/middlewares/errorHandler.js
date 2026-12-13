// Transmet les promesses rejetées à next() (utile aussi avec Express 4).
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Middleware d'erreur : 4 paramètres obligatoires pour qu'Express le reconnaisse.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message;
  let details = err.details;

  if (err.name === 'ValidationError') {
    status = 400;
    message = 'Données invalides';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Identifiant ou valeur invalide';
  } else if (err.code === 11000) {
    status = 409;
    message = 'Cette valeur existe déjà';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Jeton invalide ou expiré';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'JSON invalide';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Corps de requête trop volumineux';
  }

  if (status >= 500) {
    if (process.env.NODE_ENV !== 'test') console.error(err);
    // Jamais de trace ; message générique en production
    if (process.env.NODE_ENV === 'production') message = 'Erreur interne du serveur';
    details = undefined;
    status = 500;
  }

  const body = { message };
  if (details) body.errors = details;
  res.status(status).json(body);
}

module.exports = { wrap, errorHandler };