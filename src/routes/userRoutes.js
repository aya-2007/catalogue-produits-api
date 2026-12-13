const router = require('express').Router();
const { wrap } = require('../middlewares/errorHandler');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const ctrl = require('../controllers/userController');

router.get('/', auth, authorize('admin'), wrap(ctrl.list));

module.exports = router;