const mongoose = require('mongoose');

const hybeTransactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    points: { type: Number, required: true },
    type: { type: String, enum: ['earned', 'spent'], required: true },
    orderId: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('HybeTransaction', hybeTransactionSchema);
