const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'cafe_owner', 'volunteer', 'admin'], default: 'student' },
  college: { type: String, trim: true, default: '' },
  hostel: { type: String, trim: true, default: '' },
  phone: { type: String, trim: true, default: '' },
  // Volunteer fields
  vehicle: { type: String, trim: true, default: 'Campus Cycle' },
  isOnline: { type: Boolean, default: true },
  rating: { type: Number, default: 4.9 },
  deliveriesToday: { type: Number, default: 0 },
  totalDeliveries: { type: Number, default: 0 },
  // Admin / Cafe helper fields
  designation: { type: String, trim: true, default: '' },
  cafeSlugId: { type: String, trim: true, default: '' },
  // Loyalty & Hybe Points
  hybePoints: { type: Number, default: 0, min: 0 },
  completedOrdersCount: { type: Number, default: 0, min: 0 },
  favourites: { type: [String], default: ['cafe-1', 'cafe-4'] },
  favouriteItems: { type: [String], default: ['item-101', 'item-201'] },
  addresses: {
    type: [
      {
        id: String,
        label: String,
        hostel: String,
        block: String,
        room: String,
        landmark: String,
        isDefault: Boolean,
      },
    ],
    default: [],
  },
  preferences: {
    budget: { type: Number, min: 0, default: null },
    foodType: { type: String, enum: ['veg', 'non-veg', 'both', ''], default: '' },
    favouriteMood: { type: String, trim: true, default: '' }
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
