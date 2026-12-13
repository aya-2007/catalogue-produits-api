const jwt = require('jsonwebtoken');

// Authentification : lit "Authorization: Bearer <jeton>", vérifie, remplit req.user
module.exports = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Authentification requise' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Jeton expiré' : 'Jeton invalide';
    return res.status(401).json({ message });
  }
};