const Order = require('../models/Order');
const Cafe = require('../models/Cafe');
const User = require('../models/User');
const Coupon = require('../models/Coupon');
const ResaleListing = require('../models/ResaleListing');
const HybeTransaction = require('../models/HybeTransaction');
const { getIO } = require('../socket');
const { validateLoyaltyBenefits, awardLoyaltyOnDelivery } = require('../services/loyaltyService');
const { createResaleFromCancelledOrder } = require('./resaleController');
const { generateOrderId, generateOtp, sanitizeOrderForViewer } = require('../utils/orderSanitizer');

const ALLOWED_TRANSITIONS = {
  payment_pending: ['cancelled'],
  placed: ['accepted', 'rejected', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['picked_up', 'cancelled'],
  picked_up: ['on_the_way'],
  on_the_way: ['delivered'],
  delivered: [],
  cancelled: [],
  rejected: [],
};

const ROLE_ALLOWED_TARGET_STATUSES = {
  student: ['cancelled'],
  cafe_owner: ['accepted', 'rejected', 'preparing', 'ready', 'cancelled'],
  volunteer: ['picked_up', 'on_the_way', 'delivered'],
  admin: ['accepted', 'rejected', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered', 'cancelled'],
};

const getOwnedCafeIds = async (userId) => {
  const cafes = await Cafe.find({ owner: userId }).select('slugId _id');
  const ids = [];
  cafes.forEach((c) => {
    if (c.slugId) ids.push(c.slugId);
    ids.push(c._id.toString());
  });
  return ids;
};

/**
 * Emits order lifecycle events via Socket.IO.
 * Only the student's personal room receives deliveryOtp; staff/cafe/admin/order rooms receive stripped payloads.
 */
const emitOrderEvent = (io, eventName, order) => {
  if (!io || !order) return;
  const studentOrder = sanitizeOrderForViewer(order, 'student', order.studentId);
  const staffOrder = sanitizeOrderForViewer(order, 'staff', '');

  const studentPayload = { orderId: order.id, status: order.status, order: studentOrder };
  const staffPayload = { orderId: order.id, status: order.status, order: staffOrder };

  io.to(`user_${order.studentId}`).emit(eventName, studentPayload);
  io.to(`order_${order.id}`).emit(eventName, staffPayload);
  io.to(`cafe_${order.cafeId}`).emit(eventName, staffPayload);
  io.to('admin_room').emit(eventName, staffPayload);
  if (
    ['accepted', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered', 'cancelled'].includes(
      order.status
    )
  ) {
    io.to('volunteers_room').emit(eventName, staffPayload);
  }
};

const listOrders = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'student') {
      filter = { studentId: req.user.id };
    } else if (req.user.role === 'cafe_owner') {
      const ownedIds = await getOwnedCafeIds(req.user.id);
      filter = { cafeId: { $in: ownedIds }, status: { $ne: 'payment_pending' } };
    } else if (req.user.role === 'volunteer') {
      filter = {
        $or: [
          { status: { $in: ['accepted', 'preparing', 'ready'] }, volunteer: null },
          { 'volunteer.id': req.user.id },
        ],
      };
    } else if (req.user.role === 'admin') {
      filter = { status: { $ne: 'payment_pending' } };
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    return res.json({
      orders: orders.map((o) => sanitizeOrderForViewer(o, req.user.role, req.user.id)),
    });
  } catch (error) {
    console.error('List orders error:', error);
    return res.status(500).json({ message: 'Could not load orders.' });
  }
};

const insertOrderWithRetry = async (orderDoc) => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const doc = await Order.create({ ...orderDoc, id: generateOrderId() });
      return doc;
    } catch (err) {
      if (err.code === 11000 && attempt < 2) continue;
      throw err;
    }
  }
};

const createOrders = async (req, res) => {
  let claimedCouponId = null;
  let deductedPoints = 0;

  try {
    const payload = req.body;
    const entries = Array.isArray(payload.orders) ? payload.orders : [payload];
    if (!entries.length) {
      return res.status(400).json({ message: 'Order payload is required.' });
    }
    const distinctCafes = new Set(entries.map((e) => e.cafeId).filter(Boolean));
    if (entries.length > 1 || distinctCafes.size > 1) {
      return res.status(400).json({
        message: 'Single-cafe orders only: you can only order from one cafe at a time.',
      });
    }

    const couponCode = payload.couponCode || entries.find((e) => e.couponCode)?.couponCode || null;
    const requestedPoints = Number(
      payload.pointsToUse ??
        payload.usePoints ??
        payload.hybePointsUsed ??
        entries.reduce((sum, e) => sum + Number(e.bill?.hybePointsUsed || e.hybePointsUsed || 0), 0)
    );

    const entry = entries[0];
    if (!entry.cafeId) {
      return res.status(400).json({ message: 'Cafe ID is required.' });
    }
    if (!Array.isArray(entry.items) || entry.items.length === 0) {
      return res.status(400).json({ message: 'Order must contain at least one item.' });
    }

    const cafeConditions = [{ slugId: String(entry.cafeId).trim() }];
    if (/^[0-9a-fA-F]{24}$/.test(String(entry.cafeId).trim())) {
      cafeConditions.push({ _id: String(entry.cafeId).trim() });
    }
    const cafe = await Cafe.findOne({ $or: cafeConditions, isActive: true });
    if (!cafe) {
      return res.status(404).json({ message: 'Selected campus cafe was not found.' });
    }
    if (cafe.isOnline === false) {
      return res.status(400).json({ message: `${cafe.name} is currently offline.` });
    }

    const verifiedItems = [];
    for (const rawItem of entry.items) {
      const itemId = rawItem.itemId || rawItem.id;
      const menuItem = (cafe.menu || []).find((m) => m.id === itemId);
      if (!menuItem) {
        return res.status(400).json({
          message: `Dish "${rawItem.name || itemId}" is not available on ${cafe.name}'s menu.`,
        });
      }
      if (menuItem.inStock === false) {
        return res.status(400).json({ message: `"${menuItem.name}" is currently out of stock.` });
      }

      const quantity = Math.floor(Number(rawItem.quantity || 1));
      if (!Number.isFinite(quantity) || quantity < 1 || quantity > 50) {
        return res.status(400).json({ message: `Invalid quantity for "${menuItem.name}".` });
      }

      let variantObj = null;
      if (rawItem.variantId || rawItem.variantName) {
        variantObj = (menuItem.variants || []).find(
          (v) =>
            (rawItem.variantId && v.id === rawItem.variantId) ||
            (rawItem.variantName && v.name === rawItem.variantName)
        );
        if (!variantObj && (menuItem.variants || []).length > 0) {
          return res.status(400).json({ message: `Invalid variant selected for "${menuItem.name}".` });
        }
      }

      const resolvedAddons = [];
      const rawAddonInputs =
        Array.isArray(rawItem.addons) && rawItem.addons.length > 0
          ? rawItem.addons
          : (rawItem.addonNames || []).map((name) => ({ name }));

      for (const aInput of rawAddonInputs) {
        const aId = typeof aInput === 'string' ? aInput : aInput.id;
        const aName = typeof aInput === 'string' ? aInput : aInput.name;
        const matchedAddon = (menuItem.addons || []).find(
          (a) => (aId && a.id === aId) || (aName && a.name === aName)
        );
        if (matchedAddon) {
          resolvedAddons.push({
            id: matchedAddon.id,
            name: matchedAddon.name,
            price: Number(matchedAddon.price || 0),
          });
        }
      }

      const basePrice =
        variantObj && variantObj.price !== undefined && variantObj.price !== null
          ? Number(variantObj.price)
          : Number(menuItem.price || 0) + Number(variantObj?.priceDelta || 0);
      const addonsTotal = resolvedAddons.reduce((s, a) => s + Number(a.price || 0), 0);
      const authoritativeUnitPrice = Math.max(0, basePrice + addonsTotal);

      verifiedItems.push({
        lineId:
          rawItem.lineId ||
          `${cafe.slugId || cafe._id}__${menuItem.id}__${variantObj ? variantObj.id : 'base'}__`,
        itemId: menuItem.id,
        name: menuItem.name,
        isVeg: Boolean(menuItem.isVeg),
        variantId: variantObj ? variantObj.id : null,
        variantName: variantObj ? variantObj.name : null,
        addons: resolvedAddons,
        addonNames: resolvedAddons.map((a) => a.name),
        unitPrice: authoritativeUnitPrice,
        quantity,
        image: menuItem.image || rawItem.image || '',
        cafeId: cafe.slugId || cafe._id.toString(),
        cafeName: cafe.name,
        cafeLocation: cafe.location || '',
      });
    }

    const itemTotal = verifiedItems.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
    const baseDelivery = itemTotal >= 249 ? 0 : 20;
    const platformFee = 5;
    const rawTip = Number(entry.bill?.volunteerTip ?? entry.volunteerTip ?? 0);
    if (!Number.isFinite(rawTip) || rawTip < 0 || rawTip > 500) {
      return res.status(400).json({ message: 'Invalid volunteer tip amount.' });
    }
    const volunteerTip = Math.round(rawTip);

    let loyaltyCheck = {
      pointsUsed: 0,
      pointsDiscount: 0,
      couponDiscount: 0,
      totalDiscount: 0,
      coupon: null,
      isFreeDelivery: false,
    };

    if (couponCode || requestedPoints > 0) {
      loyaltyCheck = await validateLoyaltyBenefits({
        userId: req.user.id,
        couponCode,
        pointsToUse: requestedPoints,
        itemTotal,
        deliveryFee: baseDelivery,
      });
      if (!loyaltyCheck.valid) {
        return res.status(loyaltyCheck.status || 400).json({ message: loyaltyCheck.message });
      }
    }

    const couponDisc = loyaltyCheck.isFreeDelivery ? baseDelivery : loyaltyCheck.couponDiscount;
    const deliveryFee = loyaltyCheck.isFreeDelivery ? 0 : baseDelivery;
    const hybePointsUsed = loyaltyCheck.pointsUsed;
    const hybeDiscount = loyaltyCheck.pointsDiscount;

    // Free delivery waives delivery fee without subtracting delivery fee from taxable food subtotal
    const taxable = loyaltyCheck.isFreeDelivery
      ? itemTotal
      : Math.max(0, itemTotal - couponDisc);
    const taxes = Math.round(taxable * 0.05);
    const grandTotal = Math.max(
      0,
      taxable + deliveryFee + platformFee + taxes + volunteerTip - hybeDiscount
    );

    const bill = {
      itemTotal,
      deliveryFee,
      platformFee,
      taxes,
      discount: couponDisc,
      hybePointsUsed,
      hybeDiscount,
      volunteerTip,
      grandTotal,
    };

    // Strict explicit paymentMode check; never trust frontend paymentStatus or free-text regex
    const isCod = entry.paymentMode === 'cod';

    // Always ignore client-supplied entry.id & deliveryOtp; generate server-side
    const baseOrderDoc = {
      cafeId: cafe.slugId || cafe._id.toString(),
      cafeName: cafe.name,
      cafeLocation: cafe.location || '',
      studentId: req.user.id,
      studentName: entry.studentName || req.user.name,
      studentPhone: entry.studentPhone || '',
      address: entry.address || entry.deliveryAddress || {},
      items: verifiedItems,
      bill,
      couponCode: couponCode ? String(couponCode).trim().toUpperCase() : null,
      paymentMethod: isCod
        ? 'Cash / UPI on Hostel Delivery'
        : String(entry.paymentMethod || 'UPI').slice(0, 80),
      paymentStatus: isCod ? 'cod' : 'PENDING',
      paymentProvider: isCod ? 'cod' : 'mock',
      paymentTransactionId: '',
      isMockPayment: !isCod,
      paidAt: null,
      cookingInstructions: entry.cookingInstructions || '',
      deliveryInstructions: entry.deliveryInstructions || '',
      status: isCod ? 'placed' : 'payment_pending',
      prepMinutes: cafe.deliveryTime || entry.prepMinutes || 15,
      deliveryOtp: generateOtp(),
      volunteer: null,
      hybePointsEarned: 0,
      loyaltyRewarded: false,
      isMysteryBox: Boolean(entry.isMysteryBox),
    };

    if (isCod) {
      if (loyaltyCheck.coupon) {
        const claimed = await Coupon.findOneAndUpdate(
          { _id: loyaltyCheck.coupon._id, isUsed: false },
          { $set: { isUsed: true } },
          { returnDocument: 'after' }
        );
        if (!claimed) {
          return res.status(409).json({ message: 'Coupon was already redeemed.' });
        }
        claimedCouponId = claimed._id;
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

    const savedOrder = await insertOrderWithRetry(baseOrderDoc);

    if (isCod) {
      if (claimedCouponId) {
        await Coupon.findByIdAndUpdate(claimedCouponId, {
          $set: { usedOnOrderId: savedOrder.id },
        });
      }
      if (deductedPoints > 0) {
        await HybeTransaction.create({
          userId: req.user.id,
          title: `Redeemed on Order #${savedOrder.id}`,
          points: -deductedPoints,
          type: 'spent',
          orderId: savedOrder.id,
        });
      }

      const io = getIO();
      emitOrderEvent(io, 'order:new', savedOrder);
    }

    return res.status(201).json({
      message: isCod
        ? 'Order placed!'
        : 'Order created and awaiting demo payment confirmation.',
      orders: [sanitizeOrderForViewer(savedOrder, req.user.role, req.user.id)],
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
    console.error('Create order error:', error);
    return res.status(400).json({ message: error.message || 'Could not place order.' });
  }
};

const applyOrderStatusTransition = async ({
  order,
  status,
  prepMinutes,
  rejectReason,
  cancelReason,
  otp,
}) => {
  const prevStatus = order.status;

  if (status && status !== prevStatus) {
    const allowedTargets = ALLOWED_TRANSITIONS[prevStatus] || [];
    if (!allowedTargets.includes(status)) {
      return {
        errorStatus: 400,
        message: `Cannot change order from "${prevStatus}" to "${status}".`,
      };
    }
  }

  if (status === 'delivered') {
    const cleanExpectedOtp = String(order.deliveryOtp || '').trim();
    const cleanProvidedOtp = otp !== undefined && otp !== null ? String(otp).trim() : '';
    const validOtp = Boolean(cleanExpectedOtp) && Boolean(cleanProvidedOtp) && cleanProvidedOtp === cleanExpectedOtp;
    if (!validOtp) {
      return {
        errorStatus: 400,
        message: 'Incorrect or missing delivery OTP. Ask the student for it.',
      };
    }
  }

  const updates = {};
  if (status) updates.status = status;
  if (prepMinutes !== undefined) updates.prepMinutes = prepMinutes;
  if (rejectReason !== undefined) updates.rejectReason = rejectReason;
  if (cancelReason !== undefined) updates.cancelReason = cancelReason;

  const updatedOrder = await Order.findOneAndUpdate(
    { id: order.id, status: prevStatus },
    { $set: updates },
    { returnDocument: 'after' }
  );
  if (!updatedOrder) {
    return {
      errorStatus: 409,
      message: 'Order status changed concurrently. Please refresh and try again.',
    };
  }

  // Refund redeemed Hybe Points & unused coupon when a confirmed order is cancelled or rejected
  if (
    ['cancelled', 'rejected'].includes(status) &&
    prevStatus !== status &&
    prevStatus !== 'payment_pending'
  ) {
    const ptsUsed = Number(updatedOrder.bill?.hybePointsUsed || 0);
    if (ptsUsed > 0) {
      await User.findByIdAndUpdate(updatedOrder.studentId, { $inc: { hybePoints: ptsUsed } }).catch(() => {});
      await HybeTransaction.create({
        userId: updatedOrder.studentId,
        title: `Refunded from cancelled Order #${updatedOrder.id}`,
        points: ptsUsed,
        type: 'earned',
        orderId: updatedOrder.id,
      }).catch(() => {});
    }
    await Coupon.findOneAndUpdate(
      { usedOnOrderId: updatedOrder.id, isUsed: true },
      { $set: { isUsed: false, usedOnOrderId: null } }
    ).catch(() => {});
  }

  // Restore held resale listing if unpaid payment_pending resale order is cancelled
  if (status === 'cancelled' && prevStatus === 'payment_pending' && updatedOrder.resaleSourceId) {
    await ResaleListing.findOneAndUpdate(
      { _id: updatedOrder.resaleSourceId, claimedOrderId: updatedOrder.id, expiresAt: { $gt: new Date() } },
      { $set: { status: 'available', claimedBy: null, claimedOrderId: null } }
    ).catch(() => {});
  }

  const io = getIO();
  emitOrderEvent(io, 'order:updated', updatedOrder);

  let resale = null;
  if (
    status === 'cancelled' &&
    prevStatus !== 'cancelled' &&
    ['accepted', 'preparing', 'ready'].includes(prevStatus)
  ) {
    resale = await createResaleFromCancelledOrder(updatedOrder, io);
  }

  let loyalty = null;
  if (status === 'delivered' && prevStatus !== 'delivered') {
    if (updatedOrder.volunteer?.id) {
      await User.findByIdAndUpdate(updatedOrder.volunteer.id, {
        $inc: { deliveriesToday: 1, totalDeliveries: 1 },
      }).catch(() => {});
    }
    loyalty = await awardLoyaltyOnDelivery(updatedOrder, io);
  }

  return { order: updatedOrder, resale, loyalty };
};

const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, prepMinutes, rejectReason, cancelReason, otp } = req.body;

    const order = await Order.findOne({ id: orderId });
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    if (order.status === 'payment_pending' && status !== 'cancelled') {
      return res.status(400).json({ message: 'Complete payment before updating this order.' });
    }

    if (status && status !== order.status) {
      const roleTargets = ROLE_ALLOWED_TARGET_STATUSES[req.user.role] || [];
      if (!roleTargets.includes(status)) {
        return res.status(403).json({
          message: `Role "${req.user.role}" cannot transition an order to "${status}".`,
        });
      }
    }

    // Role-based resource ownership checks
    if (req.user.role === 'student') {
      if (order.studentId !== req.user.id) {
        return res.status(403).json({ message: 'You can only update your own orders.' });
      }
      if (status !== 'cancelled' || !['payment_pending', 'placed'].includes(order.status)) {
        return res.status(403).json({ message: 'Students can only cancel newly placed or pending orders.' });
      }
    } else if (req.user.role === 'cafe_owner') {
      const ownedIds = await getOwnedCafeIds(req.user.id);
      if (!ownedIds.includes(order.cafeId)) {
        return res.status(403).json({ message: 'You are not authorized to manage this cafe order.' });
      }
    } else if (req.user.role === 'volunteer') {
      if (order.volunteer?.id !== req.user.id) {
        return res.status(403).json({ message: 'You can only update deliveries assigned to you.' });
      }
    }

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
      order: sanitizeOrderForViewer(outcome.order, req.user.role, req.user.id),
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

    if (!['student', 'cafe_owner', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'You are not allowed to cancel orders.' });
    }

    if (req.user.role === 'student') {
      if (order.studentId !== req.user.id) {
        return res.status(403).json({ message: 'You can only cancel your own orders.' });
      }
      if (!['payment_pending', 'placed'].includes(order.status)) {
        return res.status(403).json({
          message: 'Students can only cancel newly placed or pending-payment orders.',
        });
      }
    }

    if (req.user.role === 'cafe_owner') {
      const ownedIds = await getOwnedCafeIds(req.user.id);
      if (!ownedIds.includes(order.cafeId)) {
        return res.status(403).json({ message: 'You are not authorized to cancel this cafe order.' });
      }
    }

    const cancellable = ['payment_pending', 'placed', 'accepted', 'preparing', 'ready'];
    if (!cancellable.includes(order.status)) {
      return res.status(400).json({ message: `Order cannot be cancelled while ${order.status}.` });
    }

    const outcome = await applyOrderStatusTransition({
      order,
      status: 'cancelled',
      cancelReason: req.body?.cancelReason || 'Cancelled by user',
    });

    if (outcome.errorStatus) {
      return res.status(outcome.errorStatus).json({ message: outcome.message });
    }

    return res.json({
      message: outcome.resale
        ? `Order #${order.id} cancelled and listed on Campus Resale!`
        : `Order #${order.id} cancelled.`,
      order: sanitizeOrderForViewer(outcome.order, req.user.role, req.user.id),
      ...(outcome.resale ? { resale: outcome.resale } : {}),
    });
  } catch (error) {
    console.error('Cancel order error:', error);
    return res.status(400).json({ message: 'Could not cancel order.' });
  }
};

const assignVolunteer = async (req, res) => {
  try {
    if (!['volunteer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Only volunteers or admins can claim deliveries.' });
    }
    const { orderId } = req.params;
    const assignableStatuses = ['accepted', 'preparing', 'ready'];

    const volUser = await User.findById(req.user.id);
    const volunteerInfo = {
      id: req.user.id,
      name: volUser?.name || req.user.name,
      phone: volUser?.phone || '',
      rating: volUser?.rating || 4.9,
      vehicle: volUser?.vehicle || 'Campus Cycle',
    };

    const filter = {
      id: orderId,
      status: { $in: assignableStatuses },
      ...(req.user.role === 'admin'
        ? {}
        : {
            $or: [
              { volunteer: null },
              { 'volunteer.id': { $exists: false } },
              { 'volunteer.id': req.user.id },
            ],
          }),
    };

    const order = await Order.findOneAndUpdate(
      filter,
      { $set: { volunteer: volunteerInfo } },
      { returnDocument: 'after' }
    );

    if (!order) {
      const existing = await Order.findOne({ id: orderId }).select('status volunteer');
      if (!existing) return res.status(404).json({ message: 'Order not found.' });
      if (!assignableStatuses.includes(existing.status)) {
        return res.status(400).json({
          message: `Cannot assign volunteer while order is ${existing.status}.`,
        });
      }
      return res.status(409).json({ message: 'Order is already assigned to another volunteer.' });
    }

    const io = getIO();
    emitOrderEvent(io, 'order:updated', order);

    return res.json({
      message: `Assigned to Order #${order.id}.`,
      order: sanitizeOrderForViewer(order, req.user.role, req.user.id),
    });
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
  emitOrderEvent,
};
