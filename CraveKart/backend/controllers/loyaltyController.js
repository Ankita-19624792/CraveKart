const User = require('../models/User');
const Coupon = require('../models/Coupon');

const getWallet = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('hybePoints completedOrdersCount');
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const coupons = await Coupon.find({
      userId: req.user.id,
      isUsed: false,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    const ordersUntilNextCoupon = 10 - (user.completedOrdersCount % 10);

    return res.json({
      hybePoints: user.hybePoints || 0,
      pointValueInr: 1,
      completedOrdersCount: user.completedOrdersCount || 0,
      ordersUntilNextCoupon,
      coupons
    });
  } catch (error) {
    console.error('Get wallet error:', error);
    return res.status(500).json({ message: 'Could not load loyalty wallet.' });
  }
};

const validateLoyalty = async (req, res) => {
  try {
    const { couponCode, pointsToUse = 0, itemTotal = 0 } = req.body;
    const user = await User.findById(req.user.id).select('hybePoints');
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const subtotal = Math.max(0, Number(itemTotal) || 0);
    const requestedPoints = Math.max(0, Math.floor(Number(pointsToUse) || 0));

    if (requestedPoints > user.hybePoints) {
      return res.status(400).json({
        valid: false,
        message: `You only have ${user.hybePoints} Hybe Points available.`
      });
    }

    const pointsDiscount = Math.min(requestedPoints, subtotal);
    let couponDiscount = 0;
    let validCoupon = null;

    if (couponCode) {
      const normalized = String(couponCode).trim().toUpperCase();
      const coupon = await Coupon.findOne({
        code: normalized,
        userId: req.user.id,
        isUsed: false,
        expiresAt: { $gt: new Date() }
      });

      if (!coupon) {
        return res.status(400).json({
          valid: false,
          message: 'Coupon code is invalid, expired, or already used.'
        });
      }

      if (subtotal < coupon.minOrderAmount) {
        return res.status(400).json({
          valid: false,
          message: `Minimum food subtotal of Rs.${coupon.minOrderAmount} required for ${coupon.code}.`
        });
      }

      couponDiscount = Math.min(coupon.discountAmount, Math.max(0, subtotal - pointsDiscount));
      validCoupon = coupon;
    }

    return res.json({
      valid: true,
      pointsUsed: pointsDiscount,
      pointsDiscount,
      couponDiscount,
      totalDiscount: pointsDiscount + couponDiscount,
      coupon: validCoupon
    });
  } catch (error) {
    console.error('Validate loyalty error:', error);
    return res.status(500).json({ message: 'Could not validate loyalty benefits.' });
  }
};

module.exports = { getWallet, validateLoyalty };
