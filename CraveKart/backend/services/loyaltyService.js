const crypto = require('crypto');
const User = require('../models/User');
const Coupon = require('../models/Coupon');
const HybeTransaction = require('../models/HybeTransaction');

// 10% of food subtotal earned as Hybe Points (1 point = Rs.1 discount)
const POINTS_EARN_RATE = 0.1;
const POINT_VALUE_INR = 1;
const MILESTONE_INTERVAL = 10;
const MILESTONE_COUPON_VALUE = 100;
const MILESTONE_MIN_ORDER = 150;
const COUPON_VALIDITY_DAYS = 30;

const GLOBAL_PROMO_COUPONS = [
  {
    code: 'CRAVE40',
    title: '40% OFF up to ₹80',
    description: 'Valid on orders above ₹149 across all campus cafes',
    type: 'percent',
    discountType: 'percent',
    value: 40,
    discountAmount: 40,
    maxDiscount: 80,
    minOrder: 149,
    minOrderAmount: 149,
    expiry: 'Valid till Sunday',
    isGlobal: true,
  },
  {
    code: 'HOSTELFREE',
    title: 'Free Campus Delivery',
    description: 'Save ₹20 delivery fee on any hostel block order above ₹99',
    type: 'free_delivery',
    discountType: 'free_delivery',
    value: 20,
    discountAmount: 20,
    maxDiscount: 20,
    minOrder: 99,
    minOrderAmount: 99,
    expiry: 'Valid all week',
    isGlobal: true,
  },
  {
    code: 'FIRSTBITE',
    title: 'Flat ₹50 OFF',
    description: 'Flat ₹50 off on orders above ₹199',
    type: 'flat',
    discountType: 'flat',
    value: 50,
    discountAmount: 50,
    maxDiscount: 50,
    minOrder: 199,
    minOrderAmount: 199,
    expiry: 'Campus welcome offer',
    isGlobal: true,
  },
  {
    code: 'HYBE50',
    title: 'Flat ₹35 OFF for Hybe Members',
    description: 'Minimum order ₹129 • All cafes',
    type: 'flat',
    discountType: 'flat',
    value: 35,
    discountAmount: 35,
    maxDiscount: 35,
    minOrder: 129,
    minOrderAmount: 129,
    expiry: 'Milestone reward',
    isGlobal: true,
  },
];

const REWARD_CATALOG = [
  {
    id: 'rew-1',
    title: 'Free Hostel Delivery Pass',
    cost: 40,
    couponPrefix: 'HYBEDEL',
    discountType: 'free_delivery',
    discountAmount: 20,
    minOrderAmount: 99,
    description: 'Unlock zero delivery fee on your next campus order above ₹99.',
  },
  {
    id: 'rew-2',
    title: '₹35 Instant Meal Voucher',
    cost: 60,
    couponPrefix: 'HYBE35',
    discountType: 'flat',
    discountAmount: 35,
    minOrderAmount: 129,
    description: 'Flat ₹35 OFF on any order above ₹129.',
  },
  {
    id: 'rew-3',
    title: '₹75 Party Combo Voucher',
    cost: 120,
    couponPrefix: 'HYBE75',
    discountType: 'flat',
    discountAmount: 75,
    minOrderAmount: 299,
    description: 'Flat ₹75 OFF on group orders above ₹299.',
  },
];

const generateCouponCode = (prefix = 'HYBE10') => {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${randomPart}`;
};

const computeCouponDiscount = (coupon, subtotal, deliveryFee = 0) => {
  if (!coupon) return 0;
  const dtype = coupon.discountType || coupon.type;
  if (dtype === 'free_delivery') {
    return Math.min(Number(deliveryFee || 0), Number(coupon.discountAmount || coupon.value || 20));
  }
  if (dtype === 'percent') {
    const pct = Math.round((subtotal * Number(coupon.discountAmount || coupon.value || 0)) / 100);
    const capped = coupon.maxDiscount ? Math.min(pct, Number(coupon.maxDiscount)) : pct;
    return Math.min(Math.max(0, capped), subtotal);
  }
  const flat = Number(coupon.discountAmount || coupon.value || 0);
  return Math.min(Math.max(0, flat), subtotal);
};

/**
 * Validates coupon code (global campus promos + user-owned MongoDB coupons)
 * and Hybe Points against a user's wallet and order subtotal.
 */
const validateLoyaltyBenefits = async ({
  userId,
  couponCode,
  pointsToUse = 0,
  itemTotal = 0,
  deliveryFee = 0,
  excludeOrderId = null,
}) => {
  const Order = require('../models/Order');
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
  let validUserCoupon = null;
  let appliedCouponMeta = null;

  if (couponCode) {
    const normalized = String(couponCode).trim().toUpperCase();
    const globalPromo = GLOBAL_PROMO_COUPONS.find((c) => c.code === normalized);

    if (globalPromo) {
      if (subtotal < globalPromo.minOrderAmount) {
        return {
          valid: false,
          status: 400,
          message: `Minimum food subtotal of ₹${globalPromo.minOrderAmount} required for ${globalPromo.code}.`,
        };
      }
      const orderScopeFilter = {
        studentId: String(userId),
        status: { $nin: ['cancelled', 'rejected', 'payment_pending'] },
        ...(excludeOrderId ? { id: { $ne: excludeOrderId } } : {}),
      };
      if (normalized === 'FIRSTBITE') {
        const hasPriorOrder =
          Number(user.completedOrdersCount || 0) > 0 || (await Order.exists(orderScopeFilter));
        if (hasPriorOrder) {
          return {
            valid: false,
            status: 400,
            message: 'FIRSTBITE is valid on your first CraveKart order only.',
          };
        }
      }
      const alreadyUsedPromo = await Order.exists({
        ...orderScopeFilter,
        couponCode: normalized,
      });
      if (alreadyUsedPromo) {
        return {
          valid: false,
          status: 400,
          message: `Promo code ${normalized} can only be used once per account.`,
        };
      }
      couponDiscount = computeCouponDiscount(globalPromo, subtotal, deliveryFee);
      appliedCouponMeta = globalPromo;
    } else {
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
          message: `Minimum food subtotal of ₹${coupon.minOrderAmount} required for ${coupon.code}.`,
        };
      }

      couponDiscount = computeCouponDiscount(coupon, subtotal, deliveryFee);
      validUserCoupon = coupon;
      appliedCouponMeta = {
        code: coupon.code,
        type: coupon.discountType,
        value: coupon.discountAmount,
        minOrder: coupon.minOrderAmount,
      };
    }
  }

  const isFreeDelivery =
    appliedCouponMeta?.type === 'free_delivery' || appliedCouponMeta?.discountType === 'free_delivery';
  const effectiveDeliveryFee = isFreeDelivery ? 0 : Math.max(0, Number(deliveryFee || 0));
  const taxable = isFreeDelivery ? subtotal : Math.max(0, subtotal - couponDiscount);
  const taxes = Math.round(taxable * 0.05);
  const prePointsTotal = taxable + effectiveDeliveryFee + 5 + taxes;
  const maxPointsDiscount = Math.min(50, Math.floor(prePointsTotal * 0.4), taxable);
  const pointsDiscount = Math.max(0, Math.min(requestedPoints * POINT_VALUE_INR, maxPointsDiscount));
  const pointsUsed = Math.ceil(pointsDiscount / POINT_VALUE_INR);

  return {
    valid: true,
    pointsUsed,
    pointsDiscount,
    couponDiscount,
    totalDiscount: pointsDiscount + couponDiscount,
    coupon: validUserCoupon,
    couponMeta: appliedCouponMeta,
    isFreeDelivery,
  };
};

/**
 * Credits Hybe Points (10% of itemTotal) and issues a Rs.100 milestone coupon every 10th delivery.
 */
const awardLoyaltyOnDelivery = async (order, io = null) => {
  if (!order || order.loyaltyRewarded) {
    return null;
  }

  const Order = require('../models/Order');
  const baseSubtotal = Number(order.bill?.itemTotal ?? order.bill?.grandTotal ?? 0);
  const pointsEarned = baseSubtotal > 0 ? Math.max(1, Math.round(baseSubtotal * POINTS_EARN_RATE)) : 0;

  // Atomically claim the one-time delivery reward lock on Order first
  const claimedOrder = await Order.findOneAndUpdate(
    { id: order.id, loyaltyRewarded: false },
    { $set: { loyaltyRewarded: true, hybePointsEarned: pointsEarned } },
    { returnDocument: 'after' }
  );
  if (!claimedOrder) {
    return null;
  }

  const user = await User.findByIdAndUpdate(
    order.studentId,
    { $inc: { hybePoints: pointsEarned, completedOrdersCount: 1 } },
    { returnDocument: 'after' }
  );
  if (!user) return null;

  order.hybePointsEarned = pointsEarned;
  order.loyaltyRewarded = true;

  if (pointsEarned > 0) {
    await HybeTransaction.create({
      userId: user._id,
      title: `Order #${order.id} Reward`,
      points: pointsEarned,
      type: 'earned',
      orderId: order.id,
    });
  }

  let newCoupon = null;
  if (user.completedOrdersCount % MILESTONE_INTERVAL === 0) {
    const expiresAt = new Date(Date.now() + COUPON_VALIDITY_DAYS * 24 * 60 * 60 * 1000);
    newCoupon = await Coupon.create({
      code: generateCouponCode('HYBE10'),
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
    io.to(`user_${user._id.toString()}`).emit('loyalty:rewarded', payload);
  }

  return payload;
};

module.exports = {
  POINTS_EARN_RATE,
  POINT_VALUE_INR,
  MILESTONE_INTERVAL,
  MILESTONE_COUPON_VALUE,
  MILESTONE_MIN_ORDER,
  GLOBAL_PROMO_COUPONS,
  REWARD_CATALOG,
  generateCouponCode,
  computeCouponDiscount,
  validateLoyaltyBenefits,
  awardLoyaltyOnDelivery,
};
