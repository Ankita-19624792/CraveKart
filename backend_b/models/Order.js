const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    food: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Food",
      required: true,
    },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    items: {
      type: [orderItemSchema],
      validate: [(v) => v.length > 0, "Order must have at least one item"],
    },
    deliveryAddress: {
      street: { type: String, required: [true, "Street is required"], trim: true },
      city: { type: String, required: [true, "City is required"], trim: true },
      pincode: { type: String, trim: true },
      phone: { type: String, required: [true, "Phone is required"], trim: true },
    },
    paymentMethod: {
      type: String,
      enum: ["COD", "Online"],
      default: "COD",
    },
    itemsTotal: { type: Number, required: true },
    deliveryFee: { type: Number, required: true },
    couponCode: {
      type: String,
      default: null,
      uppercase: true,
      trim: true,
    },
    hybePointsUsed: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    hybePointsEarned: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: { type: Number, required: true },
    isMysteryBox: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: [
        "Placed",
        "Confirmed",
        "Preparing",
        "Out for Delivery",
        "Delivered",
        "Cancelled",
      ],
      default: "Placed",
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.models.Order || mongoose.model("Order", orderSchema);