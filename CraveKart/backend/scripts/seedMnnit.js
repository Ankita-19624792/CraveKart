require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Cafe = require('../models/Cafe');

const parseCsvLine = (line) => {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
};

const readCsv = (filePath) => {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] !== undefined ? values[idx] : '';
    });
    return row;
  });
};

const resolveDataFile = (filename) => {
  const candidates = [
    path.join(__dirname, '..', 'data', filename),
    path.join(__dirname, '..', '..', '..', 'backend_b', 'data', filename),
    path.join(__dirname, '..', '..', 'backend_b', 'data', filename)
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error(`Could not find ${filename}. Checked: ${candidates.join(', ')}`);
  }
  return found;
};

const normalizeSlugId = (rawId, index) => {
  const clean = String(rawId || `r${String(index + 1).padStart(3, '0')}`).trim().toLowerCase();
  if (clean.startsWith('mnnit-')) return clean;
  if (/^r\d+$/i.test(clean)) return `mnnit-${clean}`;
  const digits = clean.replace(/\D/g, '');
  return digits ? `mnnit-r${digits.padStart(3, '0')}` : `mnnit-${clean}`;
};

const seedMnnit = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing from .env');
  }
  await mongoose.connect(process.env.MONGO_URI);

  const restaurantsPath = resolveDataFile('restaurants_clean.csv');
  const menuPath = resolveDataFile('food_menu_clean.csv');

  const restaurantRows = readCsv(restaurantsPath);
  const menuRows = readCsv(menuPath);

  const menuByRawId = new Map();

  menuRows.forEach((row, idx) => {
    const rawRestId = (
      row.restaurant_id || row.restaurantid || row.cafe_id || row.cafeid || row.rest_id || ''
    ).trim().toLowerCase();

    if (!rawRestId) return;
    if (!menuByRawId.has(rawRestId)) menuByRawId.set(rawRestId, []);

    const rawMoods = row.mood_tags || row.moodtags || row.mood || '';
    const moodTags = rawMoods
      ? rawMoods.split(/[|;,]/).map((m) => m.trim().toLowerCase()).filter(Boolean)
      : [];

    const vegRaw = String(row.is_veg || row.isveg || row.veg || 'true').toLowerCase();
    const isVeg = !['false', '0', 'no', 'non-veg', 'nonveg'].includes(vegRaw);

    menuByRawId.get(rawRestId).push({
      id: row.food_id || row.item_id || row.id || `item-${idx + 1}`,
      name: row.name || row.food_name || row.item_name || `Campus Special ${idx + 1}`,
      category: row.category || 'Main Course',
      price: Math.max(1, Number(row.price) || 60),
      rating: Number(row.rating) || 4.4,
      ratingCount: Number(row.rating_count || row.ratingcount) || 15,
      isVeg,
      isBestseller: ['true', '1', 'yes'].includes(String(row.is_bestseller || row.bestseller).toLowerCase()),
      inStock: true,
      availableQty: 30,
      description: row.description || '',
      image: row.image || row.image_url || '',
      moodTags,
      recommendedScore: Number(row.recommended_score || row.recommendedscore) || 0.6,
      clusterId: String(row.cluster_id || row.clusterid || 'general')
    });
  });

  let upsertedCount = 0;
  let totalItems = 0;

  for (let i = 0; i < restaurantRows.length; i++) {
    const row = restaurantRows[i];
    const rawId = (row.restaurant_id || row.id || `r${String(i + 1).padStart(3, '0')}`).trim();
    const slugId = normalizeSlugId(rawId, i);
    const items = menuByRawId.get(rawId.toLowerCase()) || menuByRawId.get(slugId) || [];

    const cuisinesRaw = row.cuisines || row.cuisine || 'North Indian, Fast Food';
    const cuisines = cuisinesRaw.split(/[|;,]/).map((c) => c.trim()).filter(Boolean);

    await Cafe.findOneAndUpdate(
      { slugId },
      {
        $set: {
          slugId,
          name: row.name || row.restaurant_name || `MNNIT Cafe ${i + 1}`,
          college: 'MNNIT Allahabad',
          fssai: row.fssai || `12724000${String(100000 + i)}`,
          description: row.description || 'Campus partner eatery at MNNIT Allahabad.',
          location: row.location || row.address || 'MNNIT Campus, Prayagraj',
          address: row.address || row.location || 'MNNIT Campus, Prayagraj',
          cuisines,
          rating: Number(row.rating) || 4.3,
          deliveryTime: Number(row.delivery_time || row.deliverytime) || 20,
          pureVeg: ['true', '1', 'yes'].includes(String(row.pure_veg || row.pureveg).toLowerCase()),
          isOnline: true,
          isActive: true,
          menu: items
        }
      },
      { upsert: true, new: true }
    );

    upsertedCount++;
    totalItems += items.length;
  }

  console.log(`Seeded ${upsertedCount} MNNIT cafes and ${totalItems} menu items.`);
  await mongoose.disconnect();
};

seedMnnit().catch((err) => {
  console.error('MNNIT seed failed:', err.message);
  process.exit(1);
});
