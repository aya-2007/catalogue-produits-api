const httpError = require('../utils/httpError');

function hasForbiddenKeys(value) {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  return Object.keys(value).some(key =>
    key.startsWith('$') ||
    key.includes('.') ||
    hasForbiddenKeys(value[key])
  );
}

module.exports = (req, res, next) => {
  if (
    hasForbiddenKeys(req.body) ||
    hasForbiddenKeys(req.query)
  ) {
    return next(
      httpError(400, 'Operateur MongoDB interdit')
    );
  }

  next();
};