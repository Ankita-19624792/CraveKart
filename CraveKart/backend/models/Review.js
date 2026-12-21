const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  cafeId: { type: String, required: true, index: true },
  orderId: { type: String, default: '' },
  studentId: { type: String, default: '' },
  author: { type: String, required: true },
  hostel: { type: String, default: 'Campus Hostel' },
  foodRating: { type: Number, required: true, min: 1, max: 5 },
  deliveryRating: { type: Number, default: 5, min: 1, max: 5 },
  text: { type: String, default: '' },
  photoUrl: { type: String, default: '' },
  verificationStatus: { type: String, enum: ['verified', 'unverified'], default: 'unverified' },
  helpfulCount: { type: Number, default: 0 },
  helpfulBy: { type: [String], default: [] },
  ownerReply: { type: String, default: '' },
  ownerReplyAt: { type: Date, default: null },
}, { timestamps: true });

module.exports = mongoose.model('Review', reviewSchema);
