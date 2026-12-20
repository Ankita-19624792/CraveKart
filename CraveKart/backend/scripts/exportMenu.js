require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Cafe = require('../models/Cafe');

const esc = (v) => {
  const s = Array.isArray(v) ? v.join('|') : v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const COLUMNS = [
  'item_id', 'cafe_id', 'cafe_name', 'name', 'category', 'cuisine', 'description',
  'price', 'isVeg', 'spiceLevel', 'sweetnessLevel', 'moodTags', 'flavourTags', 'rating',
];

(async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI missing in .env');
  await mongoose.connect(process.env.MONGO_URI);
  const cafes = await Cafe.find({ isActive: { $ne: false } }).lean();
  const rows = [COLUMNS.join(',')];
  for (const cafe of cafes) {
    for (const m of cafe.menu || []) {
      rows.push([
        m.id, cafe._id, cafe.name, m.name, m.category, m.cuisine, m.description,
        m.price, m.isVeg, m.spiceLevel, m.sweetnessLevel, m.moodTags, m.flavourTags, m.rating,
      ].map(esc).join(','));
    }
  }
  const out = path.join(__dirname, '..', 'menu_items.csv');
  fs.writeFileSync(out, rows.join('\n') + '\n', 'utf8');
  console.log(`Wrote ${rows.length - 1} dishes from ${cafes.length} cafes to ${out}`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });