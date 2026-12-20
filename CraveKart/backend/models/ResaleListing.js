const mongoose = require('mongoose');

const resaleListingSchema = new mongoose.Schema({
  sourceOrderId: { type: String, required: true, unique: true, index: true },
  cafeId: { type: String, required: true, index: true },
  cafeName: { type: String, required: true },
  cafeLocation: { type: String, default: '' },
  originalStudentId: { type: String, required: true },
  items: { type: Array, default: [] },
  basePrice: { type: Number, required: true, min: 1 },
  perishabilityScore: { type: Number, default: 0.6, min: 0, max: 1 },
  dMin: { type: Number, default: 0.15 },
  dMax: { type: Number, default: 0.6 },
  status: {
    type: String,
    enum: ['available', 'claimed', 'expired'],
    default: 'available',
    index: true
  },
  claimedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  claimedOrderId: { type: String, default: null },
  listedAt: { type: Date, default: Date.now },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 45 * 60 * 1000)
  }
}, { timestamps: true });


// Listings expire logically via status: 'expired' rather than TTL deletion so
// Order.resaleSourceId references remain intact in historical orders.
module.exports = mongoose.model('ResaleListing', resaleListingSchema);
