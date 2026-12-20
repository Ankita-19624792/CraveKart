const Order = require('../models/Order');
const User = require('../models/User');
const Coupon = require('../models/Coupon');
const ResaleListing = require('../models/ResaleListing');
const HybeTransaction = require('../models/HybeTransaction');
const { getIO } = require('../socket');
const { validateLoyaltyBenefits } = require('../services/loyaltyService');
const { getPaymentAdapter, isMockPaymentAllowed } = require('../services/paymentGateway');
const { sanitizeOrderForViewer } = require('../utils/orderSanitizer');
const { emitOrderEvent } = require('./orderController');

const loadOwnedOrder = async (orderId, userId) => {
  const cleanId = String(orderId || '').trim();
  if (!cleanId) {
    return { errorStatus: 400, message: 'Order ID is required.' };
  }
  const order = await Order.findOne({ id: cleanId });
  if (!order) {
    return { errorStatus: 404, message: 'Order not found.' };
  }
  if (order.studentId !== userId) {
    return { errorStatus: 403, message: 'You are not authorized to pay for this order.' };
  }
  if (['cancelled', 'rejected'].includes(order.status)) {
    return { errorStatus: 400, message: `Order #${order.id} is already ${order.status}.` };
  }
  if (order.paymentStatus === 'SUCCESS' || order.paymentStatus === 'cod') {
    return { errorStatus: 409, message: `Payment for Order #${order.id} is already completed.` };
  }
  return { order };
};

const createPaymentSession = async (req, res) => {
  try {
    if (!isMockPaymentAllowed()) {
      return res.status(403).json({
        message: 'Simulated demo payments are restricted to development and demo environments.',
      });
    }

    const { orderId } = req.body || {};
    const lookup = await loadOwnedOrder(orderId, req.user.id);
    if (lookup.errorStatus) {
      return res.status(lookup.errorStatus).json({ message: lookup.message });
    }

    const adapter = getPaymentAdapter('mock');
    const session = await adapter.createSession(lookup.order);
    return res.json(session);
  } catch (error) {
    console.error('Create payment session error:', error);
    return res.status(error.status || 500).json({
      message: error.message || 'Could not initialize demo payment session.',
    });
  }
};

const simulatePayment = async (req, res) => {
  let claimedCouponId = null;
  let deductedPoints = 0;

  try {
    if (!isMockPaymentAllowed()) {
      return res.status(403).json({
        message: 'Simulated demo payments are restricted to development and demo environments.',
      });
    }

    const { orderId, outcome, paymentMethod } = req.body || {};
    const normalizedOutcome = String(outcome || '').trim().toUpperCase();
    if (!['SUCCESS', 'FAILED'].includes(normalizedOutcome)) {
      return res.status(400).json({
        message: 'Payment outcome must be explicitly set to SUCCESS or FAILED.',
      });
    }

    const lookup = await loadOwnedOrder(orderId, req.user.id);
    if (lookup.errorStatus) {
      return res.status(lookup.errorStatus).json({ message: lookup.message });
    }

    const { order } = lookup;
    const adapter = getPaymentAdapter('mock');
    const gatewayResult = await adapter.processPayment({
      order,
      outcome: normalizedOutcome,
    });

    const cleanMethod = String(paymentMethod || '').trim();
    const safeMethod =
      cleanMethod && cleanMethod.length <= 80 ? cleanMethod : order.paymentMethod;

    if (gatewayResult.status === 'FAILED') {
      const updatedFailed = await Order.findOneAndUpdate(
        {
          id: order.id,
          studentId: req.user.id,
          status: 'payment_pending',
          paymentStatus: { $in: ['PENDING', 'FAILED'] },
        },
        {
          $set: {
            paymentStatus: 'FAILED',
            status: 'payment_pending',
            paymentProvider: 'mock',
            isMockPayment: true,
            paymentMethod: safeMethod,
          },
        },
        { returnDocument: 'after' }
      );

      if (!updatedFailed) {
        return res.status(409).json({ message: `Payment for Order #${order.id} is already completed.` });
      }

      const safeOrder = sanitizeOrderForViewer(updatedFailed, req.user.role, req.user.id);
      const io = getIO();
      if (io) {
        io.to(`user_${order.studentId}`).emit('order:updated', {
          orderId: updatedFailed.id,
          status: updatedFailed.status,
          order: safeOrder,
        });
      }

      return res.json({
        success: false,
        paymentStatus: 'FAILED',
        isMockPayment: true,
        message: 'Simulated payment failed. No real money was charged. You can retry payment now.',
        order: safeOrder,
      });
    }

    // If order came from a held resale listing, verify it hasn't expired before confirming
    if (order.resaleSourceId) {
      const listing = await ResaleListing.findById(order.resaleSourceId).select('expiresAt');
      if (!listing || listing.expiresAt <= new Date()) {
        return res.status(410).json({
          message: 'Sorry, this flash resale reservation expired before payment completed.',
        });
      }
    }

    // Re-validate loyalty & atomically claim coupon / deduct points before confirming order
    const requestedPoints = Number(order.bill?.hybePointsUsed || 0);
    if (order.couponCode || requestedPoints > 0) {
      const loyaltyCheck = await validateLoyaltyBenefits({
        userId: req.user.id,
        couponCode: order.couponCode,
        pointsToUse: requestedPoints,
        itemTotal: Number(order.bill?.itemTotal || 0),
        deliveryFee: Number(order.bill?.deliveryFee ?? 20),
        excludeOrderId: order.id,
      });
      if (!loyaltyCheck.valid) {
        return res.status(loyaltyCheck.status || 400).json({ message: loyaltyCheck.message });
      }

      if (loyaltyCheck.coupon) {
        const claimedCoupon = await Coupon.findOneAndUpdate(
          { _id: loyaltyCheck.coupon._id, isUsed: false },
          { $set: { isUsed: true, usedOnOrderId: order.id } },
          { returnDocument: 'after' }
        );
        if (!claimedCoupon) {
          return res.status(409).json({ message: 'Coupon was already redeemed.' });
        }
        claimedCouponId = claimedCoupon._id;
      }

      if (loyaltyCheck.pointsUsed > 0) {
        const updatedUser = await User.findOneAndUpdate(
          { _id: req.user.id, hybePoints: { $gte: loyaltyCheck.pointsUsed } },
          { $inc: { hybePoints: -loyaltyCheck.pointsUsed } },
          { returnDocument: 'after' }
        );
        if (!updatedUser) {
          if (claimedCouponId) {
            await Coupon.findByIdAndUpdate(claimedCouponId, {
              $set: { isUsed: false, usedOnOrderId: null },
            }).catch(() => {});
          }
          return res.status(400).json({ message: 'Insufficient Hybe Points balance.' });
        }
        deductedPoints = loyaltyCheck.pointsUsed;
      }
    }

    // Atomically mark order as SUCCESS + placed (prevents duplicate concurrent payments)
    const updatedConfirmed = await Order.findOneAndUpdate(
      {
        id: order.id,
        studentId: req.user.id,
        status: 'payment_pending',
        paymentStatus: { $in: ['PENDING', 'FAILED'] },
      },
      {
        $set: {
          paymentStatus: 'SUCCESS',
          status: 'placed',
          paymentProvider: 'mock',
          isMockPayment: true,
          paymentTransactionId: gatewayResult.transactionId,
          paymentMethod: safeMethod,
          paidAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );

    if (!updatedConfirmed) {
      if (claimedCouponId) {
        await Coupon.findByIdAndUpdate(claimedCouponId, {
          $set: { isUsed: false, usedOnOrderId: null },
        }).catch(() => {});
      }
      if (deductedPoints > 0) {
        await User.findByIdAndUpdate(req.user.id, { $inc: { hybePoints: deductedPoints } }).catch(() => {});
      }
      return res.status(409).json({ message: `Payment for Order #${order.id} is already completed.` });
    }

    if (deductedPoints > 0) {
      await HybeTransaction.create({
        userId: req.user.id,
        title: `Redeemed on Order #${updatedConfirmed.id}`,
        points: -deductedPoints,
        type: 'spent',
        orderId: updatedConfirmed.id,
      });
    }

    const io = getIO();
    emitOrderEvent(io, 'order:new', updatedConfirmed);

    return res.json({
      success: true,
      paymentStatus: 'SUCCESS',
      isMockPayment: true,
      transactionId: gatewayResult.transactionId,
      message: `Demo payment successful! Order #${updatedConfirmed.id} confirmed.`,
      order: sanitizeOrderForViewer(updatedConfirmed, req.user.role, req.user.id),
    });
  } catch (error) {
    if (claimedCouponId) {
      await Coupon.findByIdAndUpdate(claimedCouponId, {
        $set: { isUsed: false, usedOnOrderId: null },
      }).catch(() => {});
    }
    if (deductedPoints > 0) {
      await User.findByIdAndUpdate(req.user.id, { $inc: { hybePoints: deductedPoints } }).catch(() => {});
    }
    console.error('Simulate payment error:', error);
    return res.status(error.status || 500).json({
      message: error.message || 'Could not process demo payment.',
    });
  }
};

module.exports = {
  createPaymentSession,
  simulatePayment,
};
