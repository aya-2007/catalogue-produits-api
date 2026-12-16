const Order = require('../models/Order');
const httpError = require('../utils/httpError');
const statsCache = require('../utils/statsCache');

// Fonction commune pour le cache
async function cachedStats(res, key, pipeline) {
  const cached = statsCache.get(key);

  if (cached !== undefined) {
    res.set('X-Cache', 'HIT');
    return res.json({ data: cached });
  }

  const version = statsCache.getVersion();

  const data = await Order.aggregate(pipeline);

  statsCache.set(key, data, version);

  res.set('X-Cache', 'MISS');

  return res.json({ data });
}

// Top 5 clients
exports.topCustomers = async (req, res) => {
  return cachedStats(res, 'top-customers', [
    {
      $match: {
        status: { $in: ['paid', 'shipped'] }
      }
    },
    {
      $group: {
        _id: '$user',
        totalSpent: { $sum: '$total' },
        orderCount: { $sum: 1 }
      }
    },
    {
      $sort: { totalSpent: -1 }
    },
    {
      $limit: 5
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'customer'
      }
    },
    {
      $unwind: '$customer'
    },
    {
      $project: {
        _id: 0,
        userId: '$_id',
        nom: '$customer.nom',
        email: '$customer.email',
        totalSpent: { $round: ['$totalSpent', 2] },
        orderCount: 1
      }
    }
  ]);
};

// Ventes par categorie
exports.salesByCategory = async (req, res) => {
  return cachedStats(res, 'sales-by-category', [
    {
      $match: {
        status: { $in: ['paid', 'shipped'] }
      }
    },
    {
      $unwind: '$items'
    },
    {
      $lookup: {
        from: 'products',
        localField: 'items.product',
        foreignField: '_id',
        as: 'product'
      }
    },
    {
      $unwind: {
        path: '$product',
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $group: {
        _id: {
          $ifNull: ['$product.category', 'Inconnue']
        },
        revenue: {
          $sum: {
            $multiply: [
              {
                $ifNull: [
                  '$items.unitPrice',
                  '$items.price'
                ]
              },
              '$items.quantity'
            ]
          }
        },
        quantity: {
          $sum: '$items.quantity'
        }
      }
    },
    {
      $sort: { revenue: -1 }
    },
    {
      $project: {
        _id: 0,
        category: '$_id',
        revenue: { $round: ['$revenue', 2] },
        quantity: 1
      }
    }
  ]);
};

// Chiffre d'affaires mensuel
exports.monthlyRevenue = async (req, res) => {
  const filter = {
    status: { $in: ['paid', 'shipped'] }
  };

  let cacheKey = 'monthly-revenue-all';

  if (req.query.year !== undefined) {
    const year = Number(req.query.year);

    if (
      !Number.isInteger(year) ||
      year < 1900 ||
      year > 2100
    ) {
      throw httpError(400, 'Annee invalide');
    }

    cacheKey = `monthly-revenue-${year}`;

    filter.createdAt = {
      $gte: new Date(Date.UTC(year, 0, 1)),
      $lt: new Date(Date.UTC(year + 1, 0, 1))
    };
  }

  return cachedStats(res, cacheKey, [
    {
      $match: filter
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m',
            date: '$createdAt'
          }
        },
        revenue: { $sum: '$total' },
        orderCount: { $sum: 1 }
      }
    },
    {
      $sort: { _id: 1 }
    },
    {
      $project: {
        _id: 0,
        month: '$_id',
        revenue: { $round: ['$revenue', 2] },
        orderCount: 1
      }
    }
  ]);
};