const ResaleListing = require("../models/ResaleListing");
const Order = require("../models/Order");
const { calculateDynamicResalePrice } = require("../utils/resalePricing");

const createResaleFromCancelledOrder = async (order, io, options = {}) => {
  const freshnessMinutes = options.freshnessMinutes || 30;
  const perishabilityScore = options.perishabilityScore ?? 0.6;

  const basePrice =
    order.itemsTotal ||
    order.totalAmount ||
    order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const listedAt = new Date();
  const expiresAt = new Date(listedAt.getTime() + freshnessMinutes * 60 * 1000);

  const listing = await ResaleListing.create({
    originalOrder: order._id,
    restaurant: order.restaurant,
    items: order.items,
    basePrice,
    perishabilityScore,
    listedAt,
    expiresAt,
  });

  const populated = await ResaleListing.findById(listing._id).populate(
    "restaurant",
    "name address city deliveryTime"
  );

  const pricing = calculateDynamicResalePrice(populated);

  if (io) {
    io.to("campus_resale").emit("new_resale_listing", {
      listing: populated,
      pricing,
    });
  }

  return { listing: populated, pricing };
};

const getActiveResaleListings = async (req, res) => {
  try {
    const nearbyDemand =
      req.query.demand !== undefined ? Number(req.query.demand) : 0.5;

    const listings = await ResaleListing.find({
      status: "available",
      expiresAt: { $gt: new Date() },
    })
      .populate("restaurant", "name address city deliveryTime")
      .sort({ expiresAt: 1 });

    const enriched = listings.map((item) => ({
      ...item.toObject(),
      pricing: calculateDynamicResalePrice(item, nearbyDemand),
    }));

    res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const claimResaleListing = async (req, res) => {
  try {
    const userId = req.user?._id || req.body.userId;
    const { deliveryAddress, paymentMethod, demand } = req.body;
    const nearbyDemand = demand !== undefined ? Number(demand) : 0.5;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User authentication or userId is required to claim a meal",
      });
    }

    const existing = await ResaleListing.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Resale listing not found",
      });
    }

    if (existing.status !== "available" || existing.expiresAt <= new Date()) {
      return res.status(409).json({
        success: false,
        message: "This resale meal has already been claimed or expired",
      });
    }

    const pricing = calculateDynamicResalePrice(existing, nearbyDemand);

    const claimedListing = await ResaleListing.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "available",
        expiresAt: { $gt: new Date() },
      },
      {
        $set: {
          status: "claimed",
          claimedBy: userId,
          claimedPrice: pricing.resalePrice,
        },
      },
      { new: true }
    );

    if (!claimedListing) {
      return res.status(409).json({
        success: false,
        message: "Someone else just claimed this meal a split second ago!",
      });
    }

    const newOrder = await Order.create({
      user: userId,
      restaurant: claimedListing.restaurant,
      items: claimedListing.items,
      itemsTotal: pricing.resalePrice,
      deliveryFee: 0,
      totalAmount: pricing.resalePrice,
      deliveryAddress: deliveryAddress || {
        street: "Campus Hostel Gate",
        city: "Campus",
        pincode: "211004",
        phone: "9999999999",
      },
      paymentMethod: paymentMethod || "Online",
      status: "Preparing",
    });

    const io = req.app.get("io");
    if (io) {
      io.to("campus_resale").emit("resale_claimed", {
        listingId: claimedListing._id,
      });
      io.to(`restaurant_${claimedListing.restaurant}`).emit("new_order", newOrder);
    }

    res.status(201).json({
      success: true,
      message: `Meal claimed at ${pricing.discountPercent}% off (₹${pricing.resalePrice})!`,
      data: {
        listing: claimedListing,
        pricing,
        order: newOrder,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createResaleFromCancelledOrder,
  getActiveResaleListings,
  claimResaleListing,
};