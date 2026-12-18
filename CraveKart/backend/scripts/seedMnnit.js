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
    path.join(__dirname, '..', '..', 'backend_b', 'data', filename),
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

const parseTagList = (raw) =>
  raw
    ? String(raw)
        .split(/[|;,]/)
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
    : [];

const resolveIsVeg = (row) => {
  if (row.dietary_type) {
    const d = String(row.dietary_type).trim().toLowerCase();
    if (d.includes('non-veg') || d.includes('non veg') || d.includes('nonveg')) return false;
    if (d.includes('egg')) return false;
    if (d.includes('veg') || d.includes('vegan')) return true;
  }
  const vegRaw = String(row.is_veg || row.isveg || row.veg || 'true').toLowerCase();
  return !['false', '0', 'no', 'non-veg', 'nonveg'].includes(vegRaw);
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
    )
      .trim()
      .toLowerCase();

    if (!rawRestId) return;
    if (!menuByRawId.has(rawRestId)) menuByRawId.set(rawRestId, []);

    const moodTags = parseTagList(row.mood_tags || row.moodtags || row.mood);
    const flavourTags = parseTagList(row.flavour_tags || row.flavourtags);
    const combinedMoodTags = [...new Set([...moodTags, ...flavourTags])];

    const descParts = [];
    if (row.portion_size) descParts.push(`${row.portion_size} portion`);
    if (row.ingredients) descParts.push(`Ingredients: ${row.ingredients}`);
    if (row.calorie_estimate_kcal) descParts.push(`${row.calorie_estimate_kcal} kcal`);

    const availabilityRaw = String(row.availability ?? row.in_stock ?? 'true').trim().toLowerCase();
    const inStock = !['false', '0', 'no', 'unavailable'].includes(availabilityRaw);

    menuByRawId.get(rawRestId).push({
      id: row.food_id || row.item_id || row.id || `item-${idx + 1}`,
      name: row.food_name || row.name || row.item_name || `Campus Special ${idx + 1}`,
      category: row.food_category || row.category || 'Main Course',
      cuisine: row.cuisine || '',
      price: Math.max(1, Number(row.price_inr || row.price) || 60),
      rating: Number(row.rating) || 4.4,
      ratingCount: Number(row.rating_count || row.ratingcount) || 15,
      isVeg: resolveIsVeg(row),
      isBestseller: ['true', '1', 'yes'].includes(String(row.is_bestseller || row.bestseller).toLowerCase()),
      inStock,
      availableQty: 30,
      description: row.description || descParts.join(' • '),
      image: row.image || row.image_url || '',
      moodTags: combinedMoodTags,
      flavourTags,
      spiceLevel: Number(row.spice_level_1_to_5) || 1,
      sweetnessLevel: Number(row.sweetness_level_1_to_5) || 1,
      portionSize: row.portion_size || '',
      calories: row.calorie_estimate_kcal ? Number(row.calorie_estimate_kcal) : null,
      allergens: row.allergens || '',
      recommendedScore: Number(row.recommended_score || row.recommendedscore) || 0.6,
      clusterId: String(row.cluster_id || row.clusterid || 'general'),
    });
  });

  let upsertedCount = 0;
  let totalItems = 0;

  for (let i = 0; i < restaurantRows.length; i++) {
    const row = restaurantRows[i];
    const rawId = (row.restaurant_id || row.id || `r${String(i + 1).padStart(3, '0')}`).trim();
    const slugId = normalizeSlugId(rawId, i);
    const items = menuByRawId.get(rawId.toLowerCase()) || menuByRawId.get(slugId) || [];

    const rawCuisine = row.cuisine_type || row.cuisines || row.cuisine || '';
    let cuisines =
      rawCuisine && !/to be verified/i.test(rawCuisine)
        ? rawCuisine.split(/[|;,]/).map((c) => c.trim()).filter(Boolean)
        : [...new Set(items.map((it) => it.cuisine).filter(Boolean))];
    if (!cuisines.length) cuisines = ['North Indian', 'Fast Food'];

    const rawLocation = row.campus_location || row.location || row.address || 'MNNIT Campus, Prayagraj';
    const cleanLocation = rawLocation.replace(/\s*-\s*exact location to be verified/i, '').trim();

    const prepMins = Number(row.average_preparation_time_min || row.menu_avg_preparation_time_min || row.delivery_time || row.deliverytime);
    const deliveryTime = Number.isFinite(prepMins) && prepMins > 0 ? Math.round(prepMins) + 10 : 20;

    const isActive = !['false', '0', 'no'].includes(String(row.is_active ?? 'true').trim().toLowerCase());
    const pureVeg = row.pure_veg !== undefined
      ? ['true', '1', 'yes'].includes(String(row.pure_veg).toLowerCase())
      : items.length > 0 && items.every((it) => it.isVeg);

    await Cafe.findOneAndUpdate(
      { slugId },
      {
        $set: {
          slugId,
          name: row.restaurant_name || row.name || `MNNIT Cafe ${i + 1}`,
          college: 'MNNIT Allahabad',
          fssai: row.fssai || `12724000${String(100000 + i)}`,
          description:
            row.description ||
            `${row.restaurant_type || 'Campus eatery'} at ${cleanLocation}.`,
          location: cleanLocation,
          address: cleanLocation,
          cuisines,
          rating: Number(row.average_rating || row.rating) || 4.3,
          deliveryTime,
          pureVeg,
          isOnline: isActive,
          isActive,
          menu: items,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    upsertedCount++;
    totalItems += items.length;
  }

  console.log(`Seeded ${upsertedCount} MNNIT cafes and ${totalItems} menu items.`);
  await mongoose.disconnect();
};

if (require.main === module) {
  seedMnnit().catch((err) => {
    console.error('MNNIT seed failed:', err.message);
    process.exit(1);
  });
}

module.exports = { seedMnnit, parseCsvLine, readCsv, normalizeSlugId };
