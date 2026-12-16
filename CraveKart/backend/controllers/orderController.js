const Order = require('../models/Order');
const User = require('../models/User');
const { getIO } = require('../socket');
const { validateLoyaltyBenefits, awardLoyaltyOnDelivery } = require('../services/loyaltyService');
const { createResaleFromCancelledOrder } = require('./resaleController');

const generateOrderId = () => `CK-${Math.floor(100000 + Math.random() * 900000)}`;
const generateOtp = () => String(Math.floor(1000 + Math.random() * 9000));

const maskMysteryOrderForStudent = (orderDoc, userRole) => {
  const obj = orderDoc.toObject ? orderDoc.toObject() : { ...orderDoc };
  if (obj.isMysteryBox && obj.status !== 'delivered' && userRole === 'student') {
    obj.items = (obj.items || []).map((_, idx) => ({
      name: `Mystery Item #${idx + 1} (Reveals on Delivery!)`,
      quantity: 1,
    }));
  }
  return obj;
};

const listOrders = async (req, res) => {
  try {
    const filter = req.user.role === 'student' ? { studentId: req.user.id } : {};
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    return res.json({
      orders: orders.map((o) => maskMysteryOrderForStudent(o, req.user.role)),
    });
  } catch (error) {
    console.error('List orders error:', error);
    return res.status(500).json({ message: 'Could not load orders.' });
  }
};

const createOrders = async (req, res) => {
  try {
    const payload = req.body;
    const entries = Array.isArray(payload.orders) ? payload.orders : [payload];
    if (!entries.length) {
      return res.status(400).json({ message: 'Order payload is required.' });
    }

    const couponCode = payload.couponCode || entries.find((e) => e.couponCode)?.couponCode || null;
    const requestedPoints =
      payload.pointsToUse ??
      payload.usePoints ??
      payload.hybePointsUsed ??
      entries.reduce((sum, e) => sum + Number(e.bill?.hybePointsUsed || e.hybePointsUsed || 0), 0);

    const combinedItemTotal = entries.reduce(
      (sum, e) => sum + Number(e.bill?.itemTotal ?? e.bill?.grandTotal ?? 0),
      0
    );

    let loyaltyCheck = { pointsUsed: 0, pointsDiscount: 0, couponDiscount: 0, totalDiscount: 0, coupon: null };
    if (couponCode || requestedPoints > 0) {
      loyaltyCheck = await validateLoyaltyBenefits({
        userId: req.user.id,
        couponCode,
        pointsToUse: requestedPoints,
        itemTotal: combinedItemTotal,
      });
      if (!loyaltyCheck.valid) {
        return res.status(loyaltyCheck.status || 400).json({ message: loyaltyCheck.message });
      }
    }

    const docs = entries.map((entry, idx) => {
      const bill = { ...(entry.bill || {}) };
      if (idx === 0 && loyaltyCheck.totalDiscount > 0) {
        bill.hybePointsUsed = loyaltyCheck.pointsUsed;
        bill.hybeDiscount = loyaltyCheck.pointsDiscount;
        bill.discount = Number(bill.discount || 0) + loyaltyCheck.couponDiscount + loyaltyCheck.pointsDiscount;
        if (bill.grandTotal !== undefined) {
          bill.grandTotal = Math.max(0, Number(bill.grandTotal) - loyaltyCheck.totalDiscount);
        }
      }

      return {
        id: entry.id || generateOrderId(),
        batchId: entry.batchId || null,
        batchOrderIds: entry.batchOrderIds || [],
        cafeId: entry.cafeId,
        cafeName: entry.cafeName,
        cafeLocation: entry.cafeLocation || '',
        studentId: req.user.id,
        studentName: entry.studentName || req.user.name,
        studentPhone: entry.studentPhone || '',
        address: entry.address || entry.deliveryAddress || {},
        items: entry.items || [],
        bill,
        couponCode: idx === 0 && loyaltyCheck.coupon ? loyaltyCheck.coupon.code : (entry.couponCode || null),
        paymentMethod: entry.paymentMethod || 'UPI',
        cookingInstructions: entry.cookingInstructions || '',
        deliveryInstructions: entry.deliveryInstructions || '',
        status: entry.status || 'placed',
        prepMinutes: entry.prepMinutes || 15,
        deliveryOtp: entry.deliveryOtp || generateOtp(),
        volunteer: entry.volunteer || null,
        hybePointsEarned: 0,
        loyaltyRewarded: false,
        isMysteryBox: Boolean(entry.isMysteryBox),
      };
    });

    const created = await Order.insertMany(docs);

    if (loyaltyCheck.coupon) {
      loyaltyCheck.coupon.isUsed = true;
      loyaltyCheck.coupon.usedOnOrderId = created[0].id;
      await loyaltyCheck.coupon.save();
    }

    if (loyaltyCheck.pointsUsed > 0) {
      await User.findByIdAndUpdate(req.user.id, {
        $inc: { hybePoints: -loyaltyCheck.pointsUsed },
      });
    }

    const io = getIO();
    if (io) {
      created.forEach((order) => {
        io.to(`cafe_${order.cafeId}`).emit('order:new', { order });
      });
    }

    return res.status(201).json({
      message: created.length > 1 ? `${created.length} orders placed!` : 'Order placed!',
      orders: created,
    });
  } catch (error) {
    console.error('Create order error:', error);
    return res.status(400).json({ message: 'Could not place order.' });
  }
};

const applyOrderStatusTransition = async ({ order, status, prepMinutes, rejectReason, cancelReason, otp }) => {
  if (status === 'delivered' && otp !== undefined) {
    if (String(otp).trim() !== String(order.deliveryOtp)) {
      return { errorStatus: 400, message: `Incorrect OTP. Ask student for ${order.deliveryOtp}.` };
    }
  }

  const prevStatus = order.status;
  if (status) order.status = status;
  if (prepMinutes !== undefined) order.prepMinutes = prepMinutes;
  if (rejectReason !== undefined) order.rejectReason = rejectReason;
  if (cancelReason !== undefined) order.cancelReason = cancelReason;
  await order.save();

  const io = getIO();
  if (io) {
    io.to(`order_${order.id}`).emit('order:updated', {
      orderId: order.id,
      status: order.status,
      order,
    });
    io.to(`cafe_${order.cafeId}`).emit('order:updated', {
      orderId: order.id,
      status: order.status,
      order,
    });
  }

  let resale = null;
  if (
    status === 'cancelled' &&
    prevStatus !== 'cancelled' &&
    ['accepted', 'preparing', 'ready'].includes(prevStatus)
  ) {
    resale = await createResaleFromCancelledOrder(order, io);
  }

  let loyalty = null;
  if (status === 'delivered' && prevStatus !== 'delivered') {
    if (order.volunteer?.id) {
      await User.findByIdAndUpdate(order.volunteer.id, {
        $inc: { deliveriesToday: 1, totalDeliveries: 1 },
      }).catch(() => {});
    }
    loyalty = await awardLoyaltyOnDelivery(order, io);
  }

  return { order, resale, loyalty };
};

const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, prepMinutes, rejectReason, cancelReason, otp } = req.body;

    const order = await Order.findOne({ id: orderId });
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const outcome = await applyOrderStatusTransition({
      order,
      status,
      prepMinutes,
      rejectReason,
      cancelReason,
      otp,
    });

    if (outcome.errorStatus) {
      return res.status(outcome.errorStatus).json({ message: outcome.message });
    }

    return res.json({
      message: outcome.resale
        ? `Order #${order.id} cancelled and listed on Campus Resale!`
        : `Order #${order.id} updated.`,
      order: outcome.order,
      ...(outcome.resale ? { resale: outcome.resale } : {}),
      ...(outcome.loyalty ? { loyalty: outcome.loyalty } : {}),
    });
  } catch (error) {
    console.error('Update order status error:', error);
    return res.status(400).json({ message: 'Could not update order.' });
  }
};

const cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findOne({ id: orderId });
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    if (order.studentId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only cancel your own orders.' });
    }

    const cancellable = ['placed', 'accepted', 'preparing', 'ready'];
    if (!cancellable.includes(order.status)) {
      return res.status(400).json({ message: `Order cannot be cancelled while ${order.status}.` });
    }

    const outcome = await applyOrderStatusTransition({
      order,
      status: 'cancelled',
      cancelReason: req.body?.cancelReason || 'Cancelled by user',
    });

    return res.json({
      message: outcome.resale
        ? `Order #${order.id} cancelled and listed on Campus Resale!`
        : `Order #${order.id} cancelled.`,
      order: outcome.order,
      ...(outcome.resale ? { resale: outcome.resale } : {}),
    });
  } catch (error) {
    console.error('Cancel order error:', error);
    return res.status(400).json({ message: 'Could not cancel order.' });
  }
};

const assignVolunteer = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findOne({ id: orderId });
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const volUser = await User.findById(req.user.id);
    order.volunteer = {
      id: req.user.id,
      name: volUser?.name || req.user.name,
      phone: volUser?.phone || req.body?.phone || '9811223344',
      rating: volUser?.rating || 4.9,
      vehicle: volUser?.vehicle || 'Campus Cycle',
    };
    await order.save();

    const io = getIO();
    if (io) {
      io.to(`order_${order.id}`).emit('order:updated', {
        orderId: order.id,
        status: order.status,
        order,
      });
    }

    return res.json({ message: `Assigned to Order #${order.id}.`, order });
  } catch (error) {
    console.error('Assign volunteer error:', error);
    return res.status(400).json({ message: 'Could not assign volunteer.' });
  }
};

module.exports = {
  listOrders,
  createOrders,
  updateOrderStatus,
  cancelOrder,
  assignVolunteer,
};
