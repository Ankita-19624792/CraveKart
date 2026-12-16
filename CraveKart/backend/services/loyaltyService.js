const crypto = require('crypto');
const User = require('../models/User');
const Coupon = require('../models/Coupon');

// 10% of food subtotal earned as Hybe Points (1 point = Rs.1 discount)
const POINTS_EARN_RATE = 0.1;
const MILESTONE_INTERVAL = 10;
const MILESTONE_COUPON_VALUE = 100;
const MILESTONE_MIN_ORDER = 150;
const COUPON_VALIDITY_DAYS = 30;

const generateCouponCode = () => {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `HYBE10-${randomPart}`;
};

const computeCouponDiscount = (coupon, subtotal) => {
  if (!coupon) return 0;
  const raw =
    coupon.discountType === 'percent'
      ? Math.round((subtotal * Number(coupon.discountAmount || 0)) / 100)
      : Number(coupon.discountAmount || 0);
  return Math.min(Math.max(0, raw), subtotal);
};

/**
 * Validates coupon code and Hybe Points against a user's wallet and order subtotal.
 */
const validateLoyaltyBenefits = async ({ userId, couponCode, pointsToUse = 0, itemTotal = 0 }) => {
  const user = await User.findById(userId).select('hybePoints completedOrdersCount');
  if (!user) {
    return { valid: false, status: 404, message: 'User not found.' };
  }

  const subtotal = Math.max(0, Number(itemTotal) || 0);
  const requestedPoints = Math.max(0, Math.floor(Number(pointsToUse) || 0));
  const availablePoints = Number(user.hybePoints || 0);

  if (requestedPoints > availablePoints) {
    return {
      valid: false,
      status: 400,
      message: `You only have ${availablePoints} Hybe Points available.`,
    };
  }

  let couponDiscount = 0;
  let validCoupon = null;

  if (couponCode) {
    const normalized = String(couponCode).trim().toUpperCase();
    const coupon = await Coupon.findOne({
      code: normalized,
      userId,
      isUsed: false,
      expiresAt: { $gt: new Date() },
    });

    if (!coupon) {
      return {
        valid: false,
        status: 400,
        message: 'Coupon code is invalid, expired, or already used.',
      };
    }

    if (subtotal < coupon.minOrderAmount) {
      return {
        valid: false,
        status: 400,
        message: `Minimum food subtotal of Rs.${coupon.minOrderAmount} required for ${coupon.code}.`,
      };
    }

    couponDiscount = computeCouponDiscount(coupon, subtotal);
    validCoupon = coupon;
  }

  const remainingAfterCoupon = Math.max(0, subtotal - couponDiscount);
  const pointsDiscount = Math.min(requestedPoints, remainingAfterCoupon);

  return {
    valid: true,
    pointsUsed: pointsDiscount,
    pointsDiscount,
    couponDiscount,
    totalDiscount: pointsDiscount + couponDiscount,
    coupon: validCoupon,
  };
};

/**
 * Credits Hybe Points (10% of itemTotal) and issues a Rs.100 milestone coupon every 10th delivery.
 */
const awardLoyaltyOnDelivery = async (order, io = null) => {
  if (!order || order.loyaltyRewarded) {
    return null;
  }

  const user = await User.findById(order.studentId);
  if (!user) return null;

  const baseSubtotal = Number(order.bill?.itemTotal ?? order.bill?.grandTotal ?? 0);
  const pointsEarned = baseSubtotal > 0 ? Math.max(1, Math.round(baseSubtotal * POINTS_EARN_RATE)) : 0;

  user.hybePoints = Number(user.hybePoints || 0) + pointsEarned;
  user.completedOrdersCount = Number(user.completedOrdersCount || 0) + 1;
  await user.save();

  order.hybePointsEarned = pointsEarned;
  order.loyaltyRewarded = true;
  await order.save();

  let newCoupon = null;
  if (user.completedOrdersCount % MILESTONE_INTERVAL === 0) {
    const expiresAt = new Date(Date.now() + COUPON_VALIDITY_DAYS * 24 * 60 * 60 * 1000);
    newCoupon = await Coupon.create({
      code: generateCouponCode(),
      userId: user._id,
      discountType: 'flat',
      discountAmount: MILESTONE_COUPON_VALUE,
      minOrderAmount: MILESTONE_MIN_ORDER,
      expiresAt,
    });
  }

  const payload = {
    orderId: order.id,
    pointsEarned,
    totalHybePoints: user.hybePoints,
    completedOrdersCount: user.completedOrdersCount,
    ordersUntilNextCoupon: MILESTONE_INTERVAL - (user.completedOrdersCount % MILESTONE_INTERVAL),
    newCoupon,
  };

  if (io) {
    io.to(`order_${order.id}`).emit('loyalty:rewarded', payload);
  }

  return payload;
};

module.exports = {
  POINTS_EARN_RATE,
  MILESTONE_INTERVAL,
  MILESTONE_COUPON_VALUE,
  MILESTONE_MIN_ORDER,
  generateCouponCode,
  validateLoyaltyBenefits,
  awardLoyaltyOnDelivery,
};
