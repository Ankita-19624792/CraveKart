const User = require('../models/User');
const Coupon = require('../models/Coupon');
const HybeTransaction = require('../models/HybeTransaction');
const {
  MILESTONE_INTERVAL,
  POINT_VALUE_INR,
  GLOBAL_PROMO_COUPONS,
  REWARD_CATALOG,
  generateCouponCode,
  validateLoyaltyBenefits,
} = require('../services/loyaltyService');

const formatUserCoupon = (c) => ({
  id: c._id.toString(),
  code: c.code,
  title:
    c.discountType === 'free_delivery'
      ? 'Free Campus Delivery Pass'
      : c.discountType === 'percent'
        ? `${c.discountAmount}% OFF`
        : `Flat ₹${c.discountAmount} OFF`,
  description: `Minimum order ₹${c.minOrderAmount} • Unlocked Hybe reward`,
  type: c.discountType,
  value: c.discountAmount,
  minOrder: c.minOrderAmount,
  expiry: `Valid till ${new Date(c.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`,
  isUserCoupon: true,
});

const getWallet = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('hybePoints completedOrdersCount');
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const [userCoupons, transactions] = await Promise.all([
      Coupon.find({
        userId: req.user.id,
        isUsed: false,
        expiresAt: { $gt: new Date() },
      }).sort({ createdAt: -1 }),
      HybeTransaction.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(30),
    ]);

    const completedCount = user.completedOrdersCount || 0;
    const ordersUntilNextCoupon = MILESTONE_INTERVAL - (completedCount % MILESTONE_INTERVAL);

    const formattedUserCoupons = userCoupons.map(formatUserCoupon);
    const mergedCoupons = [...formattedUserCoupons, ...GLOBAL_PROMO_COUPONS];

    return res.json({
      hybePoints: user.hybePoints || 0,
      pointValueInr: POINT_VALUE_INR,
      completedOrdersCount: completedCount,
      ordersUntilNextCoupon,
      coupons: mergedCoupons,
      userCoupons: formattedUserCoupons,
      transactions: transactions.map((tx) => ({
        id: tx._id.toString(),
        title: tx.title,
        points: tx.points,
        type: tx.type,
        orderId: tx.orderId,
        createdAt: tx.createdAt,
      })),
      rewardCatalog: REWARD_CATALOG,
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
      deliveryFee,
    } = req.body;

    const result = await validateLoyaltyBenefits({
      userId: req.user.id,
      couponCode,
      pointsToUse: pointsToUse !== undefined ? pointsToUse : (usePoints || 0),
      itemTotal: itemTotal !== undefined ? itemTotal : (itemsTotal || 0),
      deliveryFee: deliveryFee || 0,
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
      isFreeDelivery: result.isFreeDelivery,
      coupon: result.couponMeta,
    });
  } catch (error) {
    console.error('Validate loyalty error:', error);
    return res.status(500).json({ message: 'Could not validate loyalty benefits.' });
  }
};

const redeemReward = async (req, res) => {
  let pointsDeducted = false;
  let rewardCost = 0;
  try {
    const { rewardId } = req.body;
    const reward = REWARD_CATALOG.find((r) => r.id === rewardId);
    if (!reward) {
      return res.status(404).json({ message: 'Reward item not found.' });
    }
    rewardCost = reward.cost;

    const updatedUser = await User.findOneAndUpdate(
      { _id: req.user.id, hybePoints: { $gte: reward.cost } },
      { $inc: { hybePoints: -reward.cost } },
      { returnDocument: 'after' }
    );
    if (!updatedUser) {
      const exists = await User.findById(req.user.id).select('hybePoints');
      if (!exists) return res.status(404).json({ message: 'User not found.' });
      return res.status(400).json({
        message: `You need ${reward.cost - (exists.hybePoints || 0)} more Hybe Points to redeem this reward.`,
      });
    }
    pointsDeducted = true;

    const coupon = await Coupon.create({
      code: generateCouponCode(reward.couponPrefix),
      userId: updatedUser._id,
      discountType: reward.discountType,
      discountAmount: reward.discountAmount,
      minOrderAmount: reward.minOrderAmount,
    });

    const tx = await HybeTransaction.create({
      userId: updatedUser._id,
      title: `Redeemed: ${reward.title}`,
      points: -reward.cost,
      type: 'spent',
    });

    return res.status(201).json({
      message: `Unlocked ${coupon.code}!`,
      hybePoints: updatedUser.hybePoints,
      coupon: formatUserCoupon(coupon),
      transaction: {
        id: tx._id.toString(),
        title: tx.title,
        points: tx.points,
        type: tx.type,
        createdAt: tx.createdAt,
      },
    });
  } catch (error) {
    if (pointsDeducted && rewardCost > 0) {
      await User.findByIdAndUpdate(req.user.id, { $inc: { hybePoints: rewardCost } }).catch(() => {});
    }
    console.error('Redeem reward error:', error);
    return res.status(500).json({ message: 'Could not redeem Hybe reward.' });
  }
};

module.exports = { getWallet, validateLoyalty, redeemReward };
