const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const httpError = require('../utils/httpError');

const SALT_ROUNDS = 12;
const INVALID_CREDENTIALS = 'Email ou mot de passe incorrect';

const DUMMY_HASH = bcrypt.hashSync(
  'dummy-password',
  SALT_ROUNDS
);

const COOKIE_NAME = 'refreshToken';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/v1/auth'
};

// Access token : 15 minutes
function signToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES || '15m'
    }
  );
}

// Refresh token : 7 jours
function signRefreshToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      type: 'refresh',
      jti: crypto.randomUUID()
    },
    process.env.JWT_REFRESH_SECRET,
    {
      expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d'
    }
  );
}

// Empreinte du refresh token
function hashToken(token) {
  return crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
}

// Stocker le refresh token dans un cookie
function setRefreshCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    ...COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

// INSCRIPTION
exports.register = async (req, res) => {
  const nom = String(req.body.nom);
const email = String(req.body.email);
const password = String(req.body.password);

  if (await User.exists({ email })) {
    throw httpError(409, 'Cet email est déjà utilisé');
  }

  const hash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await User.create({
    nom,
    email,
    password: hash
  });

  res.status(201).json({ user });
};

// CONNEXION
exports.login = async (req, res) => {
  const email = String(req.body.email);
const password = String(req.body.password);

  const user = await User.findOne({ email })
    .select('+password');

  const ok = await bcrypt.compare(
    password,
    user ? user.password : DUMMY_HASH
  );

  if (!user || !ok) {
    throw httpError(401, INVALID_CREDENTIALS);
  }

  const token = signToken(user);
  const refreshToken = signRefreshToken(user);

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        refreshTokenHash: hashToken(refreshToken)
      }
    }
  );

  setRefreshCookie(res, refreshToken);

  res.json({ token, user });
};

// RENOUVELLEMENT DU TOKEN
exports.refresh = async (req, res) => {
  const refreshToken = req.cookies?.[COOKIE_NAME];

  if (!refreshToken) {
    throw httpError(401, 'Refresh token manquant');
  }

  let decoded;

  try {
    decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET
    );
  } catch {
    throw httpError(401, 'Refresh token invalide ou expiré');
  }

  if (decoded.type !== 'refresh') {
    throw httpError(401, 'Refresh token invalide');
  }

  const user = await User.findById(decoded.id);

  if (!user) {
    throw httpError(401, 'Session invalide');
  }

  const newRefreshToken = signRefreshToken(user);

  // Rotation du refresh token
  const result = await User.updateOne(
    {
      _id: user._id,
      refreshTokenHash: hashToken(refreshToken)
    },
    {
      $set: {
        refreshTokenHash: hashToken(newRefreshToken)
      }
    }
  );

  if (result.modifiedCount !== 1) {
    throw httpError(401, 'Session invalide ou révoquée');
  }

  setRefreshCookie(res, newRefreshToken);

  res.json({
    token: signToken(user),
    user
  });
};

// DECONNEXION
exports.logout = async (req, res) => {
  const refreshToken = req.cookies?.[COOKIE_NAME];

  if (refreshToken) {
    await User.updateOne(
      {
        refreshTokenHash: hashToken(refreshToken)
      },
      {
        $unset: {
          refreshTokenHash: 1
        }
      }
    );
  }

  res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);

  res.status(200).json({
    message: 'Déconnexion réussie'
  });
};

// PROFIL UTILISATEUR
exports.me = async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    throw httpError(401, 'Utilisateur introuvable');
  }

  res.json({ user });
};