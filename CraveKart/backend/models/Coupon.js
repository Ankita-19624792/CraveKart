const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  discountType: { type: String, enum: ['flat', 'percent', 'free_delivery'], default: 'flat' },
  discountAmount: { type: Number, default: 100 },
  minOrderAmount: { type: Number, default: 150 },
  isUsed: { type: Boolean, default: false },
  usedOnOrderId: { type: String, default: null },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  }
}, { timestamps: true });

module.exports = mongoose.model('Coupon', couponSchema);
