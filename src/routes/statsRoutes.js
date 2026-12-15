const router = require('express').Router();

const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const { wrap } = require('../middlewares/errorHandler');

const ctrl = require('../controllers/statsController');

// Toutes les statistiques sont reservees aux admins
router.use(auth, authorize('admin'));

router.get(
  '/top-customers',
  wrap(ctrl.topCustomers)
);

router.get(
  '/sales-by-category',
  wrap(ctrl.salesByCategory)
);

router.get(
  '/monthly-revenue',
  wrap(ctrl.monthlyRevenue)
);

module.exports = router;