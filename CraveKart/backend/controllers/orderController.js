const Order = require('../models/Order');
const Cafe = require('../models/Cafe');
const User = require('../models/User');
const HybeTransaction = require('../models/HybeTransaction');
const { getIO } = require('../socket');
const { validateLoyaltyBenefits, awardLoyaltyOnDelivery } = require('../services/loyaltyService');
const { createResaleFromCancelledOrder } = require('./resaleController');

const generateOrderId = () => `CK-${Math.floor(100000 + Math.random() * 900000)}`;
const generateOtp = () => String(Math.floor(1000 + Math.random() * 9000));

const getOwnedCafeIds = async (userId) => {
  const cafes = await Cafe.find({ owner: userId }).select('slugId _id');
  const ids = [];
  cafes.forEach((c) => {
    if (c.slugId) ids.push(c.slugId);
    ids.push(c._id.toString());
  });
  return ids;
};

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

const emitOrderEvent = (io, eventName, order) => {
  if (!io || !order) return;
  const payload = { orderId: order.id, status: order.status, order };
  io.to(`order_${order.id}`).emit(eventName, payload);
  io.to(`cafe_${order.cafeId}`).emit(eventName, payload);
  io.to('admin_room').emit(eventName, payload);
  io.to(`user_${order.studentId}`).emit(eventName, payload);
  if (
    ['accepted', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered', 'cancelled'].includes(
      order.status
    )
  ) {
    io.to('volunteers_room').emit(eventName, payload);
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
    }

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
      const rawAddonInputs = Array.isArray(rawItem.addons) && rawItem.addons.length > 0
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

      const basePrice = Number(menuItem.price || 0);
      const variantDelta = Number(variantObj?.priceDelta || 0);
      const addonsTotal = resolvedAddons.reduce((s, a) => s + Number(a.price || 0), 0);
      const authoritativeUnitPrice = Math.max(0, basePrice + variantDelta + addonsTotal);

      verifiedItems.push({
        lineId: rawItem.lineId || `${cafe.slugId || cafe._id}__${menuItem.id}__${variantObj ? variantObj.id : 'base'}__`,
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

    const taxable = Math.max(0, itemTotal - couponDisc);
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

    // Never trust client-supplied paymentStatus or online payment success flags.
    const isCod =
      entry.paymentMode === 'cod' || /cod|cash/i.test(String(entry.paymentMethod || ''));

    const orderDoc = {
      id: entry.id || generateOrderId(),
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
      paymentMethod: entry.paymentMethod || (isCod ? 'Cash / UPI on Hostel Delivery' : 'UPI'),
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

    const created = await Order.insertMany([orderDoc]);

    if (isCod) {
      if (loyaltyCheck.coupon) {
        loyaltyCheck.coupon.isUsed = true;
        loyaltyCheck.coupon.usedOnOrderId = created[0].id;
        await loyaltyCheck.coupon.save();
      }

      if (loyaltyCheck.pointsUsed > 0) {
        await User.findByIdAndUpdate(req.user.id, {
          $inc: { hybePoints: -loyaltyCheck.pointsUsed },
        });
        await HybeTransaction.create({
          userId: req.user.id,
          title: `Redeemed on Order #${created[0].id}`,
          points: -loyaltyCheck.pointsUsed,
          type: 'spent',
          orderId: created[0].id,
        });
      }

      const io = getIO();
      emitOrderEvent(io, 'order:new', created[0]);
    }

    return res.status(201).json({
      message: isCod
        ? 'Order placed!'
        : 'Order created and awaiting demo payment confirmation.',
      orders: created,
    });
  } catch (error) {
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
  actorRole,
}) => {
  if (status === 'delivered') {
    // A volunteer must always prove delivery with the student's OTP (it cannot be skipped).
    // The error never reveals the real OTP.
    const missingOtp = actorRole === 'volunteer' && (otp === undefined || String(otp).trim() === '');
    const wrongOtp = otp !== undefined && String(otp).trim() !== String(order.deliveryOtp);
    if (missingOtp || wrongOtp) {
      return { errorStatus: 400, message: 'Incorrect or missing delivery OTP. Ask the student for it.' };
    }
  }

  const prevStatus = order.status;
  if (status) order.status = status;
  if (prepMinutes !== undefined) order.prepMinutes = prepMinutes;
  if (rejectReason !== undefined) order.rejectReason = rejectReason;
  if (cancelReason !== undefined) order.cancelReason = cancelReason;
  await order.save();

  const io = getIO();
  emitOrderEvent(io, 'order:updated', order);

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
    if (order.status === 'payment_pending' && status !== 'cancelled') {
      return res.status(400).json({ message: 'Complete payment before updating this order.' });
    }

    // Role-based authorization check
    if (req.user.role === 'student') {
      if (order.studentId !== req.user.id) {
        return res.status(403).json({ message: 'You can only update your own orders.' });
      }
      if (status !== 'cancelled' || order.status !== 'placed') {
        return res.status(403).json({ message: 'Students can only cancel newly placed orders.' });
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
      actorRole: req.user.role,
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
    if (order.status === 'payment_pending' && status !== 'cancelled') {
      return res.status(400).json({ message: 'Complete payment before updating this order.' });
    }

    if (req.user.role === 'student' && order.studentId !== req.user.id) {
      return res.status(403).json({ message: 'You can only cancel your own orders.' });
    }
    if (req.user.role === 'cafe_owner') {
      const ownedIds = await getOwnedCafeIds(req.user.id);
      if (!ownedIds.includes(order.cafeId)) {
        return res.status(403).json({ message: 'You are not authorized to cancel this cafe order.' });
      }
    }
    if (!['student', 'cafe_owner', 'admin'].includes(req.user.role)) {
      // volunteers must not be able to cancel arbitrary orders
      return res.status(403).json({ message: 'You are not allowed to cancel orders.' });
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
    if (!['volunteer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Only volunteers or admins can claim deliveries.' });
    }
    const { orderId } = req.params;
    const order = await Order.findOne({ id: orderId });
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    if (order.status === 'payment_pending' && status !== 'cancelled') {
      return res.status(400).json({ message: 'Complete payment before updating this order.' });
    }

    if (order.volunteer?.id && order.volunteer.id !== req.user.id && req.user.role !== 'admin') {
      return res.status(409).json({ message: 'Order is already assigned to another volunteer.' });
    }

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
    emitOrderEvent(io, 'order:updated', order);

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
  emitOrderEvent,
};