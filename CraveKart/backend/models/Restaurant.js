const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  cuisine: [{ type: String, trim: true }],
  address: { type: String, trim: true, default: '' },
  phone: { type: String, trim: true, default: '' },
  openingHours: { type: String, trim: true, default: '' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Restaurant', restaurantSchema);
