const mongoose = require("mongoose");

const resaleListingSchema = new mongoose.Schema(
  {
    originalOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    items: [
      {
        food: { type: mongoose.Schema.Types.ObjectId, ref: "Food" },
        name: String,
        quantity: Number,
        price: Number,
      },
    ],
    basePrice: {
      type: Number,
      required: true,
      min: 0,
    },
    perishabilityScore: {
      type: Number,
      default: 0.5,
      min: 0,
      max: 1,
    },
    dMin: {
      type: Number,
      default: 0.15,
    },
    dMax: {
      type: Number,
      default: 0.6,
    },
    listedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["available", "claimed", "expired"],
      default: "available",
    },
    claimedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    claimedPrice: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

resaleListingSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
resaleListingSchema.index({ status: 1, expiresAt: 1 });

module.exports = mongoose.model("ResaleListing", resaleListingSchema);