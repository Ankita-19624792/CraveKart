const ResaleListing = require('../models/ResaleListing');
const Order = require('../models/Order');
const Cafe = require('../models/Cafe');
const { calculateDynamicResalePrice } = require('../utils/resalePricing');
const { getIO } = require('../socket');
const { generateOrderId, generateOtp, sanitizeOrderForViewer } = require('../utils/orderSanitizer');

const createResaleFromCancelledOrder = async (order, io = getIO(), options = {}) => {
  if (!order) return null;

  const existing = await ResaleListing.findOne({ sourceOrderId: order.id });
  if (existing) {
    return {
      listing: existing,
      pricing: calculateDynamicResalePrice(existing),
    };
  }

  const freshnessMinutes = options.freshnessMinutes || 30;
  const perishabilityScore = options.perishabilityScore ?? 0.6;
  const computedItemSum = (order.items || []).reduce(
    (sum, it) => sum + Number(it.unitPrice ?? it.price ?? 0) * Number(it.quantity || it.qty || 1),
    0
  );
  const basePrice = Math.max(
    1,
    Math.round(order.bill?.itemTotal || order.bill?.grandTotal || computedItemSum || 50)
  );

  const listedAt = new Date();
  const expiresAt = new Date(listedAt.getTime() + freshnessMinutes * 60 * 1000);

  const listing = await ResaleListing.create({
    sourceOrderId: order.id,
    cafeId: order.cafeId,
    cafeName: order.cafeName,
    cafeLocation: order.cafeLocation || '',
    originalStudentId: order.studentId,
    items: order.items || [],
    basePrice,
    perishabilityScore,
    listedAt,
    expiresAt,
  });

  const pricing = calculateDynamicResalePrice(listing);

  if (io) {
    io.to('campus_resale').emit('resale:new', { listing, pricing });
  }

  return { listing, pricing };
};

const listResaleMeals = async (req, res) => {
  try {
    const now = new Date();
    await ResaleListing.updateMany(
      { status: 'available', expiresAt: { $lte: now } },
      { $set: { status: 'expired' } }
    );

    const activeCount = await ResaleListing.countDocuments({
      status: 'available',
      expiresAt: { $gt: now },
    });
    const nearbyDemand = Math.min(1, activeCount / 10);

    const listings = await ResaleListing.find({
      status: 'available',
      expiresAt: { $gt: now },
    }).sort({ expiresAt: 1 });

    const enriched = listings.map((item) => ({
      ...item.toObject(),
      pricing: calculateDynamicResalePrice(item, nearbyDemand),
    }));

    return res.json({ count: enriched.length, listings: enriched });
  } catch (error) {
    console.error('List resale error:', error);
    return res.status(500).json({ message: 'Could not fetch campus resale meals.' });
  }
};

const claimResaleMeal = async (req, res) => {
  let claimedListingId = null;
  try {
    const { listingId } = req.params;
    const now = new Date();

    // Server-computed demand only (ignore req.body.demand / req.query.demand)
    const activeCount = await ResaleListing.countDocuments({
      status: 'available',
      expiresAt: { $gt: now },
    });
    const nearbyDemand = Math.min(1, activeCount / 10);

    const listing = await ResaleListing.findOneAndUpdate(
      {
        _id: listingId,
        status: 'available',
        expiresAt: { $gt: now },
        originalStudentId: { $ne: req.user.id },
      },
      {
        $set: {
          status: 'claimed',
          claimedBy: req.user.id,
        },
      },
      { returnDocument: 'after' }
    );

    if (!listing) {
      const existing = await ResaleListing.findById(listingId).select('originalStudentId status expiresAt');
      if (existing && String(existing.originalStudentId) === String(req.user.id)) {
        return res.status(403).json({ message: 'You cannot claim your own cancelled order.' });
      }
      return res.status(409).json({ message: 'Sorry, this resale meal was already claimed or expired.' });
    }
    claimedListingId = listing._id;

    const pricing = calculateDynamicResalePrice(listing, nearbyDemand);
    const newOrderId = generateOrderId();
    const isCod = req.body?.paymentMode === 'cod';
    const chosenMethod = isCod
      ? 'Cash / UPI on Hostel Delivery'
      : String(req.body?.paymentMethod || 'UPI • Campus Resale').slice(0, 80);

    const order = await Order.create({
      id: newOrderId,
      cafeId: listing.cafeId,
      cafeName: listing.cafeName,
      cafeLocation: listing.cafeLocation || '',
      studentId: req.user.id,
      studentName: req.body?.studentName || req.user.name,
      studentPhone: req.body?.studentPhone || '',
      address: req.body?.address || req.body?.deliveryAddress || {},
      items: listing.items,
      bill: {
        itemTotal: pricing.resalePrice,
        deliveryFee: 0,
        platformFee: 0,
        taxes: 0,
        discount: Math.max(0, pricing.basePrice - pricing.resalePrice),
        grandTotal: pricing.resalePrice,
      },
      paymentMethod: chosenMethod,
      paymentStatus: isCod ? 'cod' : 'PENDING',
      paymentProvider: isCod ? 'cod' : 'mock',
      paymentTransactionId: '',
      isMockPayment: !isCod,
      paidAt: null,
      status: isCod ? 'placed' : 'payment_pending',
      prepMinutes: 10,
      deliveryOtp: generateOtp(),
      hybePointsEarned: 0,
      loyaltyRewarded: false,
      resaleSourceId: listing._id,
    });

    listing.claimedOrderId = order.id;
    await listing.save();

    const io = getIO();
    if (io) {
      io.to('campus_resale').emit('resale:claimed', {
        listingId: listing._id.toString(),
        claimedBy: req.user.id,
      });
      if (isCod) {
        const staffOrder = sanitizeOrderForViewer(order, 'staff', '');
        const studentOrder = sanitizeOrderForViewer(order, 'student', req.user.id);
        io.to(`cafe_${listing.cafeId}`).emit('order:new', { orderId: order.id, status: order.status, order: staffOrder });
        io.to('admin_room').emit('order:new', { orderId: order.id, status: order.status, order: staffOrder });
        io.to(`user_${req.user.id}`).emit('order:new', { orderId: order.id, status: order.status, order: studentOrder });
      }
    }

    return res.status(201).json({
      message: isCod
        ? `Resale meal claimed at ${pricing.discountPercent}% off!`
        : `Resale meal reserved at ${pricing.discountPercent}% off! Complete demo payment to confirm.`,
      listing,
      pricing,
      order: sanitizeOrderForViewer(order, req.user.role, req.user.id),
    });
  } catch (error) {
    if (claimedListingId) {
      await ResaleListing.findByIdAndUpdate(claimedListingId, {
        $set: { status: 'available', claimedBy: null, claimedOrderId: null },
      }).catch(() => {});
    }
    console.error('Claim resale error:', error);
    return res.status(400).json({ message: 'Could not claim resale meal.' });
  }
};

const listFromOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { freshnessMinutes = 30, discountPercent } = req.body || {};
    const order = await Order.findOne({ id: orderId });
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const resellableStatuses = ['placed', 'accepted', 'preparing', 'ready', 'cancelled'];
    if (!resellableStatuses.includes(order.status)) {
      return res.status(400).json({
        message: `Orders in "${order.status}" state cannot be listed for resale.`,
      });
    }

    if (req.user.role === 'cafe_owner') {
      const ownedCafe = await Cafe.findOne({
        owner: req.user.id,
        $or: [{ slugId: order.cafeId }, ...(/^[0-9a-fA-F]{24}$/.test(order.cafeId) ? [{ _id: order.cafeId }] : [])],
      });
      if (!ownedCafe) {
        return res.status(403).json({ message: 'You are not authorized to list this order.' });
      }
    }

    const result = await createResaleFromCancelledOrder(order, getIO(), {
      freshnessMinutes: Number(freshnessMinutes) || 30,
      ...(discountPercent ? { perishabilityScore: Math.min(1, Math.max(0.2, Number(discountPercent) / 60)) } : {}),
    });
    return res.status(201).json({
      message: `Listed #${order.id} for Flash Resale!`,
      listing: result.listing,
      pricing: result.pricing,
    });
  } catch (error) {
    console.error('List order for resale error:', error);
    return res.status(400).json({ message: 'Could not list order for resale.' });
  }
};

module.exports = {
  createResaleFromCancelledOrder,
  listResaleMeals,
  claimResaleMeal,
  listFromOrder,
};
