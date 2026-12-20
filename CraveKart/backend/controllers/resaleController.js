const ResaleListing = require('../models/ResaleListing');
const Order = require('../models/Order');
const Cafe = require('../models/Cafe');
const { calculateDynamicResalePrice } = require('../utils/resalePricing');
const { getIO } = require('../socket');

const generateOrderId = () => `CK-${Math.floor(100000 + Math.random() * 900000)}`;
const generateOtp = () => String(Math.floor(1000 + Math.random() * 9000));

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
    (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || it.qty || 1),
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
    const nearbyDemand =
      req.query.demand !== undefined && !Number.isNaN(Number(req.query.demand))
        ? Number(req.query.demand)
        : Math.min(1, activeCount / 10);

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
  try {
    const { listingId } = req.params;
    const now = new Date();
    const nearbyDemand =
      req.body?.demand !== undefined && !Number.isNaN(Number(req.body.demand))
        ? Number(req.body.demand)
        : 0.5;

    const listing = await ResaleListing.findOneAndUpdate(
      {
        _id: listingId,
        status: 'available',
        expiresAt: { $gt: now },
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
      return res.status(409).json({ message: 'Sorry, this resale meal was already claimed or expired.' });
    }

    const pricing = calculateDynamicResalePrice(listing, nearbyDemand);
    const newOrderId = generateOrderId();
    const chosenMethod = req.body?.paymentMethod || 'UPI';
    const isCod = /cod|cash/i.test(String(chosenMethod));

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
      paymentStatus: isCod ? 'cod' : 'SUCCESS',
      paymentProvider: isCod ? 'cod' : 'mock',
      paymentTransactionId: isCod ? '' : `DEMO-RESALE-${Date.now().toString().slice(-6)}`,
      isMockPayment: !isCod,
      paidAt: isCod ? null : new Date(),
      status: 'preparing',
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
      io.to(`cafe_${listing.cafeId}`).emit('order:new', { orderId: order.id, status: order.status, order });
      io.to('admin_room').emit('order:new', { orderId: order.id, status: order.status, order });
      io.to('volunteers_room').emit('order:new', { orderId: order.id, status: order.status, order });
      io.to(`user_${req.user.id}`).emit('order:new', { orderId: order.id, status: order.status, order });
    }

    return res.status(201).json({
      message: `Resale meal claimed at ${pricing.discountPercent}% off!`,
      listing,
      pricing,
      order,
    });
  } catch (error) {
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
