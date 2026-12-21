const Cafe = require('../models/Cafe');
const Order = require('../models/Order');
const User = require('../models/User');
const { sanitizeOrderForViewer } = require('../utils/orderSanitizer');

const LIVE_STATUSES = ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way'];

const getAdminOverview = async (req, res) => {
  try {
    const [cafes, orders, volunteers] = await Promise.all([
      Cafe.find({ isActive: true }).sort({ createdAt: 1 }),
      Order.find({ status: { $ne: 'payment_pending' } }).sort({ createdAt: -1 }),
      User.find({ role: 'volunteer' }).sort({ deliveriesToday: -1 }),
    ]);

    const liveOrders = orders.filter((o) => LIVE_STATUSES.includes(o.status));
    const deliveredOrders = orders.filter((o) => o.status === 'delivered');
    const totalRevenue = orders
      .filter((o) => !['cancelled', 'rejected'].includes(o.status))
      .reduce((sum, o) => sum + (o.bill?.grandTotal ?? o.bill?.itemTotal ?? 0), 0);

    const activeVolunteers = volunteers.filter((v) => v.isOnline);

    const statsMap = new Map();
    cafes.forEach((c) => {
      const id = c.slugId || c._id.toString();
      statsMap.set(id, {
        cafe: { ...c.toObject(), id },
        totalOrders: 0,
        liveOrders: 0,
        deliveredOrders: 0,
        revenue: 0,
      });
    });

    orders.forEach((o) => {
      const entry = statsMap.get(o.cafeId);
      if (!entry) return;
      entry.totalOrders += 1;
      if (LIVE_STATUSES.includes(o.status)) entry.liveOrders += 1;
      if (o.status === 'delivered') entry.deliveredOrders += 1;
      if (!['cancelled', 'rejected'].includes(o.status)) {
        entry.revenue += o.bill?.grandTotal ?? o.bill?.itemTotal ?? 0;
      }
    });

    const restaurantLeaderboard = Array.from(statsMap.values()).sort(
      (a, b) => b.totalOrders - a.totalOrders || b.revenue - a.revenue
    );

    return res.json({
      totalOrders: orders.length,
      currentOrdersCount: liveOrders.length,
      deliveredCount: deliveredOrders.length,
      totalRevenue,
      activeVolunteersCount: activeVolunteers.length,
      totalVolunteersCount: volunteers.length,
      topRestaurant: restaurantLeaderboard[0] || null,
      restaurantLeaderboard,
      liveOrders: liveOrders.map((o) => sanitizeOrderForViewer(o, req.user.role, req.user.id)),
      volunteers: volunteers.map((v) => ({
        id: v._id.toString(),
        name: v.name,
        phone: v.phone,
        hostel: v.hostel,
        vehicle: v.vehicle,
        rating: v.rating,
        isOnline: v.isOnline,
        deliveriesToday: v.deliveriesToday,
        totalDeliveries: v.totalDeliveries,
      })),
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    return res.status(500).json({ message: 'Could not load admin overview.' });
  }
};

module.exports = { getAdminOverview };
