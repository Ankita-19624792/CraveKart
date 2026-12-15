const ResaleListing = require('../models/ResaleListing');
const Order = require('../models/Order');
const { calculateDynamicResalePrice } = require('../utils/resalePricing');
const { getIO } = require('../socket');

const generateOrderId = () => `CK-${Math.floor(100000 + Math.random() * 900000)}`;
const generateOtp = () => String(Math.floor(1000 + Math.random() * 9000));

const listResaleMeals = async (req, res) => {
  try {
    const now = new Date();
    await ResaleListing.updateMany(
      { status: 'available', expiresAt: { $lte: now } },
      { $set: { status: 'expired' } }
    );

    const activeCount = await ResaleListing.countDocuments({
      status: 'available',
      expiresAt: { $gt: now }
    });
    const nearbyDemand = Math.min(1, activeCount / 10);

    const listings = await ResaleListing.find({
      status: 'available',
      expiresAt: { $gt: now }
    }).sort({ expiresAt: 1 });

    const enriched = listings.map((item) => ({
      ...item.toObject(),
      pricing: calculateDynamicResalePrice(item, nearbyDemand)
    }));

    return res.json({ listings: enriched });
  } catch (error) {
    console.error('List resale error:', error);
    return res.status(500).json({ message: 'Could not fetch campus resale meals.' });
  }
};

const claimResaleMeal = async (req, res) => {
  try {
    const { listingId } = req.params;
    const now = new Date();

    const listing = await ResaleListing.findOneAndUpdate(
      {
        _id: listingId,
        status: 'available',
        expiresAt: { $gt: now }
      },
      {
        $set: {
          status: 'claimed',
          claimedBy: req.user.id
        }
      },
      { new: true }
    );

    if (!listing) {
      return res.status(409).json({ message: 'Sorry, this resale meal was already claimed or expired.' });
    }

    const pricing = calculateDynamicResalePrice(listing);
    const newOrderId = generateOrderId();

    const order = await Order.create({
      id: newOrderId,
      cafeId: listing.cafeId,
      cafeName: listing.cafeName,
      cafeLocation: listing.cafeLocation || '',
      studentId: req.user.id,
      studentName: req.body?.studentName || req.user.name,
      studentPhone: req.body?.studentPhone || '',
      address: req.body?.address || {},
      items: listing.items,
      bill: {
        itemTotal: pricing.resalePrice,
        deliveryFee: 0,
        platformFee: 0,
        taxes: 0,
        discount: pricing.basePrice - pricing.resalePrice,
        grandTotal: pricing.resalePrice
      },
      paymentMethod: req.body?.paymentMethod || 'UPI',
      status: 'preparing',
      prepMinutes: 10,
      deliveryOtp: generateOtp(),
      resaleSourceId: listing._id
    });

    listing.claimedOrderId = order.id;
    await listing.save();

    const io = getIO();
    if (io) {
      io.to('campus_resale').emit('resale:claimed', {
        listingId: listing._id.toString(),
        claimedBy: req.user.id
      });
      io.to(`cafe_${listing.cafeId}`).emit('order:new', { order });
    }

    return res.status(201).json({
      message: `Resale meal claimed at ${pricing.discountPercent}% off!`,
      listing,
      pricing,
      order
    });
  } catch (error) {
    console.error('Claim resale error:', error);
    return res.status(400).json({ message: 'Could not claim resale meal.' });
  }
};

module.exports = { listResaleMeals, claimResaleMeal };
