import Order from '../models/Order.js';
import Product from '../models/Product.js';

export async function getOverview(req, res, next) {
  try {
    const [
      revenueAgg,
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      recentOrders,
      salesByDay,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Order.countDocuments({}),
      Order.countDocuments({ status: { $in: ['Pending', 'Confirmed', 'Processing', 'Shipped'] } }),
      Order.countDocuments({ status: 'Delivered' }),
      Order.countDocuments({ status: 'Cancelled' }),
      Product.countDocuments({}),
      Product.countDocuments({ $expr: { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] } }),
      Product.countDocuments({ stock: 0 }),
      Order.find({}).sort({ createdAt: -1 }).limit(10),
      Order.aggregate([
        { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }, status: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$total' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({
      totalRevenue: revenueAgg[0]?.total || 0,
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      recentOrders,
      salesByDay,
    });
  } catch (err) {
    next(err);
  }
}
