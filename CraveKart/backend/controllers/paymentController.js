const Order = require('../models/Order');
const User = require('../models/User');
const HybeTransaction = require('../models/HybeTransaction');
const { getIO } = require('../socket');
const { validateLoyaltyBenefits } = require('../services/loyaltyService');
const { getPaymentAdapter, isMockPaymentAllowed } = require('../services/paymentGateway');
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
  if (order.paymentStatus === 'SUCCESS' || order.paymentStatus === 'cod' || order.paymentStatus === 'paid') {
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
    if (cleanMethod && !/cod|cash/i.test(cleanMethod)) {
      order.paymentMethod = cleanMethod;
    }

    if (gatewayResult.status === 'FAILED') {
      order.paymentStatus = 'FAILED';
      order.status = 'payment_pending';
      order.paymentProvider = 'mock';
      order.isMockPayment = true;
      await order.save();

      const io = getIO();
      if (io) {
        io.to(`user_${order.studentId}`).emit('order:updated', {
          orderId: order.id,
          status: order.status,
          order,
        });
      }

      return res.json({
        success: false,
        paymentStatus: 'FAILED',
        isMockPayment: true,
        message: 'Simulated payment failed. No real money was charged. You can retry payment now.',
        order,
      });
    }

    // Re-validate coupons & Hybe Points against DB on payment completion before confirming order
    const requestedPoints = Number(order.bill?.hybePointsUsed || 0);
    if (order.couponCode || requestedPoints > 0) {
      const loyaltyCheck = await validateLoyaltyBenefits({
        userId: req.user.id,
        couponCode: order.couponCode,
        pointsToUse: requestedPoints,
        itemTotal: Number(order.bill?.itemTotal || 0),
        deliveryFee: Number(order.bill?.deliveryFee ?? 20),
      });
      if (!loyaltyCheck.valid) {
        return res.status(loyaltyCheck.status || 400).json({ message: loyaltyCheck.message });
      }

      if (loyaltyCheck.coupon) {
        loyaltyCheck.coupon.isUsed = true;
        loyaltyCheck.coupon.usedOnOrderId = order.id;
        await loyaltyCheck.coupon.save();
      }

      if (loyaltyCheck.pointsUsed > 0) {
        await User.findByIdAndUpdate(req.user.id, {
          $inc: { hybePoints: -loyaltyCheck.pointsUsed },
        });
        await HybeTransaction.create({
          userId: req.user.id,
          title: `Redeemed on Order #${order.id}`,
          points: -loyaltyCheck.pointsUsed,
          type: 'spent',
          orderId: order.id,
        });
      }
    }

    order.paymentStatus = 'SUCCESS';
    order.status = 'placed';
    order.paymentProvider = 'mock';
    order.isMockPayment = true;
    order.paymentTransactionId = gatewayResult.transactionId;
    order.paidAt = new Date();
    await order.save();

    const io = getIO();
    emitOrderEvent(io, 'order:new', order);

    return res.json({
      success: true,
      paymentStatus: 'SUCCESS',
      isMockPayment: true,
      transactionId: gatewayResult.transactionId,
      message: `Demo payment successful! Order #${order.id} confirmed.`,
      order,
    });
  } catch (error) {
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
