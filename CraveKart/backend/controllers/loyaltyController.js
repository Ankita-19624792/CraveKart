const User = require('../models/User');
const Coupon = require('../models/Coupon');
const {
  MILESTONE_INTERVAL,
  validateLoyaltyBenefits,
} = require('../services/loyaltyService');

const getWallet = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('hybePoints completedOrdersCount');
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const coupons = await Coupon.find({
      userId: req.user.id,
      isUsed: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    const completedCount = user.completedOrdersCount || 0;
    const ordersUntilNextCoupon = MILESTONE_INTERVAL - (completedCount % MILESTONE_INTERVAL);

    return res.json({
      hybePoints: user.hybePoints || 0,
      pointValueInr: 1,
      completedOrdersCount: completedCount,
      ordersUntilNextCoupon,
      coupons,
    });
  } catch (error) {
    console.error('Get wallet error:', error);
    return res.status(500).json({ message: 'Could not load loyalty wallet.' });
  }
};

const validateLoyalty = async (req, res) => {
  try {
    const {
      couponCode,
      pointsToUse,
      usePoints,
      itemTotal,
      itemsTotal,
    } = req.body;

    const result = await validateLoyaltyBenefits({
      userId: req.user.id,
      couponCode,
      pointsToUse: pointsToUse !== undefined ? pointsToUse : (usePoints || 0),
      itemTotal: itemTotal !== undefined ? itemTotal : (itemsTotal || 0),
    });

    if (!result.valid) {
      return res.status(result.status || 400).json({
        valid: false,
        message: result.message,
      });
    }

    return res.json({
      valid: true,
      pointsUsed: result.pointsUsed,
      pointsDiscount: result.pointsDiscount,
      couponDiscount: result.couponDiscount,
      totalDiscount: result.totalDiscount,
      coupon: result.coupon,
    });
  } catch (error) {
    console.error('Validate loyalty error:', error);
    return res.status(500).json({ message: 'Could not validate loyalty benefits.' });
  }
};

module.exports = { getWallet, validateLoyalty };
