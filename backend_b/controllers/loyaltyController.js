const crypto = require("crypto");
const User = require("../models/User");
const Coupon = require("../models/Coupon");

// 10% of food subtotal earned as Hybe Points (1 point = ₹1 discount)
const POINTS_EARN_RATE = 0.1;
const MILESTONE_INTERVAL = 10;
const MILESTONE_COUPON_VALUE = 100; // ₹100 off on every 10th order
const MILESTONE_MIN_ORDER = 150;
const COUPON_VALIDITY_DAYS = 30;

const generateCouponCode = () => {
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `HYBE10-${randomPart}`;
};

// Called automatically when an order transitions to "Delivered"
const awardLoyaltyOnDelivery = async (order, io) => {
  // Prevent double-crediting if status is updated to Delivered more than once
  if (order.hybePointsEarned > 0) {
    return null;
  }

  const user = await User.findById(order.user);
  if (!user) return null;

  const pointsEarned = Math.max(1, Math.round(order.itemsTotal * POINTS_EARN_RATE));

  user.hybePoints += pointsEarned;
  user.completedOrdersCount += 1;
  await user.save();

  order.hybePointsEarned = pointsEarned;
  await order.save();

  let newCoupon = null;
  if (user.completedOrdersCount % MILESTONE_INTERVAL === 0) {
    const expiresAt = new Date(
      Date.now() + COUPON_VALIDITY_DAYS * 24 * 60 * 60 * 1000
    );

    newCoupon = await Coupon.create({
      code: generateCouponCode(),
      user: user._id,
      discountType: "flat",
      discountValue: MILESTONE_COUPON_VALUE,
      minOrderAmount: MILESTONE_MIN_ORDER,
      expiresAt,
    });
  }

  if (io) {
    io.to(`order_${order._id}`).emit("loyalty_rewarded", {
      orderId: order._id,
      pointsEarned,
      totalHybePoints: user.hybePoints,
      completedOrdersCount: user.completedOrdersCount,
      newCoupon,
    });
  }

  return {
    pointsEarned,
    totalHybePoints: user.hybePoints,
    completedOrdersCount: user.completedOrdersCount,
    ordersUntilNextCoupon:
      MILESTONE_INTERVAL - (user.completedOrdersCount % MILESTONE_INTERVAL),
    newCoupon,
  };
};

// @desc    Get logged-in user's Hybe Points, order milestone progress, and active coupons
// @route   GET /api/loyalty
const getMyLoyaltyWallet = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      "name hybePoints completedOrdersCount"
    );

    const activeCoupons = await Coupon.find({
      user: req.user._id,
      isUsed: false,
      expiresAt: { $gt: new Date() },
    }).sort({ expiresAt: 1 });

    const remainder = user.completedOrdersCount % MILESTONE_INTERVAL;
    const ordersUntilNextCoupon = MILESTONE_INTERVAL - remainder;

    res.status(200).json({
      success: true,
      data: {
        hybePoints: user.hybePoints,
        completedOrdersCount: user.completedOrdersCount,
        ordersUntilNextCoupon,
        activeCoupons,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Validate coupon code & Hybe Points redemption before checkout
// @route   POST /api/loyalty/validate
// @body    { itemsTotal: 250, couponCode: "HYBE10-A1B2C3", usePoints: 30 }
const validateLoyaltyRewards = async (req, res) => {
  try {
    const { itemsTotal, couponCode, usePoints = 0 } = req.body;

    if (!itemsTotal || Number(itemsTotal) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid itemsTotal is required",
      });
    }

    const subtotal = Number(itemsTotal);
    const user = await User.findById(req.user._id);

    let couponDiscount = 0;
    let appliedCoupon = null;

    if (couponCode) {
      const coupon = await Coupon.findOne({
        code: String(couponCode).toUpperCase().trim(),
        user: req.user._id,
        isUsed: false,
        expiresAt: { $gt: new Date() },
      });

      if (!coupon) {
        return res.status(400).json({
          success: false,
          message: "Invalid, expired, or already used coupon code",
        });
      }

      if (subtotal < coupon.minOrderAmount) {
        return res.status(400).json({
          success: false,
          message: `Minimum order of ₹${coupon.minOrderAmount} required for this coupon`,
        });
      }

      couponDiscount =
        coupon.discountType === "percent"
          ? Math.round((subtotal * coupon.discountValue) / 100)
          : coupon.discountValue;

      couponDiscount = Math.min(couponDiscount, subtotal);
      appliedCoupon = coupon.code;
    }

    const requestedPoints = Math.max(0, Math.floor(Number(usePoints) || 0));
    if (requestedPoints > user.hybePoints) {
      return res.status(400).json({
        success: false,
        message: `Insufficient Hybe Points (available: ${user.hybePoints})`,
      });
    }

    const remainingAfterCoupon = Math.max(0, subtotal - couponDiscount);
    const pointsApplied = Math.min(requestedPoints, remainingAfterCoupon);
    const totalDiscount = couponDiscount + pointsApplied;

    res.status(200).json({
      success: true,
      data: {
        itemsTotal: subtotal,
        appliedCoupon,
        couponDiscount,
        pointsApplied,
        totalDiscount,
        discountedItemsTotal: subtotal - totalDiscount,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  awardLoyaltyOnDelivery,
  getMyLoyaltyWallet,
  validateLoyaltyRewards,
};