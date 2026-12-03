const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    discountType: {
      type: String,
      enum: ["flat", "percent"],
      default: "flat",
    },
    discountValue: {
      type: Number,
      required: true,
      min: 1,
    },
    minOrderAmount: {
      type: Number,
      default: 150,
    },
    isUsed: {
      type: Boolean,
      default: false,
    },
    usedOnOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Auto-delete expired coupons from MongoDB
couponSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
couponSchema.index({ user: 1, isUsed: 1 });

module.exports = mongoose.model("Coupon", couponSchema);