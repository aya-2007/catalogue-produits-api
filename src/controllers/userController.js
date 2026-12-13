const User = require('../models/User');

exports.list = async (req, res) => {
  res.json({ data: await User.find().sort({ createdAt: -1 }) });
};