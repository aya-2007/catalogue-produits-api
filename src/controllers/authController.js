const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const httpError = require('../utils/httpError');

const SALT_ROUNDS = 10;
const INVALID_CREDENTIALS = 'Email ou mot de passe incorrect'; // même message dans les deux cas
// Hash factice : on fait toujours un bcrypt.compare, même si l'email est inconnu (timing)
const DUMMY_HASH = bcrypt.hashSync('dummy-password', SALT_ROUNDS);

function signToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES || '1h',
  });
}

exports.register = async (req, res) => {
  const { nom, email, password } = req.body;

  if (await User.exists({ email })) throw httpError(409, 'Cet email est déjà utilisé');

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  // Le rôle n'est JAMAIS lu depuis le corps de la requête (anti élévation de privilèges)
  const user = await User.create({ nom, email, password: hash });

  res.status(201).json({ user });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  const ok = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !ok) throw httpError(401, INVALID_CREDENTIALS);

  res.json({ token: signToken(user), user }); // toJSON retire le mot de passe
};

exports.me = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw httpError(401, 'Utilisateur introuvable');
  res.json({ user });
};