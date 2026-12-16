const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, default: 'Main Course' },
  price: { type: Number, required: true, min: 0 },
  rating: { type: Number, default: 4.5 },
  ratingCount: { type: Number, default: 1 },
  isVeg: { type: Boolean, default: true },
  isBestseller: { type: Boolean, default: false },
  inStock: { type: Boolean, default: true },
  availableQty: { type: Number, default: 25 },
  description: { type: String, default: '' },
  image: { type: String, default: '' },
  moodTags: { type: [String], default: [] },
  flavourTags: { type: [String], default: [] },
  cuisine: { type: String, default: '' },
  spiceLevel: { type: Number, default: 1 },
  sweetnessLevel: { type: Number, default: 1 },
  portionSize: { type: String, default: '' },
  calories: { type: Number, default: null },
  allergens: { type: String, default: '' },
  recommendedScore: { type: Number, default: 0 },
  clusterId: { type: String, default: 'general' },
  variants: { type: Array, default: [] },
  addons: { type: Array, default: [] }
}, { _id: false });

const cafeSchema = new mongoose.Schema({
  slugId: { type: String, unique: true, sparse: true, trim: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  college: { type: String, trim: true, default: 'MNNIT Allahabad' },
  fssai: { type: String, required: true, trim: true },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  phone: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' },
  location: { type: String, trim: true, default: '' },
  cuisines: [{ type: String, trim: true }],
  rating: { type: Number, default: 4.4 },
  ratingCount: { type: mongoose.Schema.Types.Mixed, default: 120 },
  deliveryTime: { type: Number, default: 18 },
  distance: { type: String, default: '0.3 km' },
  pureVeg: { type: Boolean, default: false },
  offerText: { type: String, default: '' },
  tags: [{ type: String }],
  image: { type: String, default: '' },
  isOnline: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
  menu: [menuItemSchema]
}, { timestamps: true });

module.exports = mongoose.model('Cafe', cafeSchema);
