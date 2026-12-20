const Cafe = require('../models/Cafe');
const Order = require('../models/Order');
const { getIO } = require('../socket');
const { generateOrderId, generateOtp, sanitizeOrderForViewer } = require('../utils/orderSanitizer');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findCafeByIdentifier = async (cafeId) => {
  const clean = String(cafeId || '').trim();
  const conditions = [{ slugId: clean }];
  if (/^[0-9a-fA-F]{24}$/.test(clean)) {
    conditions.push({ _id: clean });
  }
  return Cafe.findOne({ $or: conditions, isActive: true });
};

const searchFoods = async (req, res) => {
  try {
    const {
      q,
      search,
      mood,
      flavour,
      veg,
      isVeg,
      maxPrice,
      minPrice,
      minRating,
      category,
      clusterId,
      cafeId,
      sort,
      sortBy,
    } = req.query;

    const cafeFilter = { isActive: true };
    if (cafeId) cafeFilter.slugId = String(cafeId).trim();

    const cafes = await Cafe.find(cafeFilter).select('slugId name location rating deliveryTime menu');

    const queryText = q !== undefined ? q : search;
    const safeQuery = queryText ? new RegExp(escapeRegex(String(queryText).trim()), 'i') : null;
    const safeCategory = category ? new RegExp(escapeRegex(String(category).trim()), 'i') : null;
    const moodList = mood
      ? String(mood).split(',').map((m) => m.trim().toLowerCase()).filter(Boolean)
      : [];
    const vegFilter = veg !== undefined ? veg : isVeg;
    const maxPriceNum = maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : null;
    const minPriceNum = minPrice !== undefined && minPrice !== '' ? Number(minPrice) : null;
    const minRatingNum = minRating !== undefined && minRating !== '' ? Number(minRating) : null;
    const activeSort = sort || sortBy || 'recommended';

    const results = [];

    for (const cafe of cafes) {
      for (const item of cafe.menu || []) {
        if (!item.inStock) continue;
        if (vegFilter === 'true' && !item.isVeg) continue;
        if (vegFilter === 'false' && item.isVeg) continue;
        if (maxPriceNum !== null && !Number.isNaN(maxPriceNum) && item.price > maxPriceNum) continue;
        if (minPriceNum !== null && !Number.isNaN(minPriceNum) && item.price < minPriceNum) continue;
        if (minRatingNum !== null && !Number.isNaN(minRatingNum) && (item.rating || 0) < minRatingNum) continue;
        if (clusterId !== undefined && clusterId !== '' && String(item.clusterId) !== String(clusterId)) continue;
        if (safeCategory && !safeCategory.test(item.category || '')) continue;

        if (flavour) {
          // Exact flavour match (Spicy / Sweet / ...). Items without flavour tags fall back to a text match.
          const wanted = String(flavour).trim().toLowerCase();
          const tags = (item.flavourTags || []).map((t) => String(t).toLowerCase());
          const text = `${item.name || ''} ${item.category || ''} ${item.description || ''}`.toLowerCase();
          if (!(tags.length ? tags.includes(wanted) : text.includes(wanted))) continue;
        }

        if (moodList.length > 0) {
          const fallbackTags = `${item.name || ''} ${item.category || ''} ${item.description || ''}`.toLowerCase();
          const itemMoods = [
            ...(item.moodTags || []).map((t) => String(t).toLowerCase()),
            ...(item.flavourTags || []).map((t) => String(t).toLowerCase()),
          ];
          const hasMood = moodList.some(
            (m) =>
              itemMoods.some((t) => t.includes(m)) ||
              (itemMoods.length === 0 && fallbackTags.includes(m))
          );
          if (!hasMood) continue;
        }

        if (safeQuery) {
          const matchesName = safeQuery.test(item.name || '');
          const matchesCat = safeQuery.test(item.category || '');
          const matchesDesc = safeQuery.test(item.description || '');
          const matchesCafe = safeQuery.test(cafe.name || '');
          const matchesMood = (item.moodTags || []).some((t) => safeQuery.test(t));
          const matchesFlavour = (item.flavourTags || []).some((t) => safeQuery.test(t));
          if (!matchesName && !matchesCat && !matchesDesc && !matchesCafe && !matchesMood && !matchesFlavour) continue;
        }

        results.push({
          ...item.toObject(),
          cafeId: cafe.slugId || cafe._id.toString(),
          cafeName: cafe.name,
          cafeLocation: cafe.location,
          deliveryTime: cafe.deliveryTime,
        });
      }
    }

    if (activeSort === 'price_asc') {
      results.sort((a, b) => a.price - b.price);
    } else if (activeSort === 'price_desc') {
      results.sort((a, b) => b.price - a.price);
    } else if (activeSort === 'rating') {
      results.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else {
      results.sort((a, b) => (b.recommendedScore || 0) - (a.recommendedScore || 0));
    }

    return res.json({ count: results.length, foods: results });
  } catch (error) {
    console.error('Discover foods error:', error);
    return res.status(500).json({ message: 'Could not search foods.' });
  }
};

const getMysteryBags = async (req, res) => {
  try {
    const { veg, isVegOnly, budget } = req.query;
    const vegOnly = veg === 'true' || isVegOnly === 'true';
    const maxBudget = budget ? Number(budget) : null;

    const cafes = await Cafe.find({ isActive: true, isOnline: true }).select(
      'slugId name location deliveryTime menu'
    );

    const bags = [];

    for (const cafe of cafes) {
      const eligible = (cafe.menu || []).filter((item) => {
        if (!item.inStock) return false;
        if (vegOnly && !item.isVeg) return false;
        return true;
      });

      if (eligible.length < 2) continue;

      const shuffled = [...eligible].sort(() => 0.5 - Math.random());
      const pair = shuffled.slice(0, 2);

      const originalTotal = pair.reduce((sum, it) => sum + Number(it.price || 0), 0);
      const mysteryPrice = Math.max(15, Math.round(originalTotal * 0.6));

      if (maxBudget && !Number.isNaN(maxBudget) && mysteryPrice > maxBudget) continue;

      bags.push({
        bagId: `MB-${cafe.slugId || cafe._id.toString()}`,
        cafeId: cafe.slugId || cafe._id.toString(),
        cafeName: cafe.name,
        cafeLocation: cafe.location,
        deliveryTime: cafe.deliveryTime,
        isVeg: pair.every((it) => it.isVeg),
        itemCount: 2,
        originalPrice: originalTotal,
        mysteryPrice,
        discountPercent: 40,
        hint: `2 surprise ${pair.every((it) => it.isVeg) ? 'veg' : 'chef-special'} items from ${cafe.name}`,
      });
    }

    return res.json({ count: bags.length, mysteryBags: bags });
  } catch (error) {
    console.error('Mystery bags error:', error);
    return res.status(500).json({ message: 'Could not generate mystery bags.' });
  }
};

const claimMysteryBag = async (req, res) => {
  try {
    const { cafeId, veg, isVegOnly, address, deliveryAddress, paymentMethod, paymentMode = 'online' } = req.body;
    if (!cafeId) {
      return res.status(400).json({ message: 'cafeId is required to claim a mystery bag.' });
    }

    const cafe = await findCafeByIdentifier(cafeId);
    if (!cafe || !cafe.isOnline) {
      return res.status(404).json({ message: 'Cafe not found or currently offline.' });
    }

    const vegOnly = veg === true || veg === 'true' || isVegOnly === true;
    const eligible = (cafe.menu || []).filter((item) => {
      if (!item.inStock) return false;
      if (vegOnly && !item.isVeg) return false;
      return true;
    });

    if (eligible.length < 2) {
      return res.status(400).json({ message: 'Not enough items available for a mystery bag.' });
    }

    const pair = [...eligible].sort(() => 0.5 - Math.random()).slice(0, 2);
    const originalTotal = pair.reduce((sum, it) => sum + Number(it.price || 0), 0);
    const mysteryPrice = Math.max(15, Math.round(originalTotal * 0.6));
    const discount = Math.max(0, originalTotal - mysteryPrice);
    const deliveryFee = 10;
    const grandTotal = mysteryPrice + deliveryFee;

    const resolvedCafeId = cafe.slugId || cafe._id.toString();
    const isCod = paymentMode === 'cod';
    const chosenMethod = isCod
      ? 'Cash / UPI on Hostel Delivery'
      : String(paymentMethod || 'UPI').slice(0, 80);

    const order = await Order.create({
      id: generateOrderId(),
      cafeId: resolvedCafeId,
      cafeName: cafe.name,
      cafeLocation: cafe.location || '',
      studentId: req.user.id,
      studentName: req.body?.studentName || req.user.name,
      studentPhone: req.body?.studentPhone || '',
      address: address || deliveryAddress || {},
      items: pair.map((it) => ({
        id: it.id,
        name: it.name,
        price: it.price,
        quantity: 1,
        isVeg: it.isVeg,
      })),
      bill: {
        itemTotal: mysteryPrice,
        deliveryFee,
        platformFee: 0,
        taxes: 0,
        discount,
        grandTotal,
      },
      paymentMethod: chosenMethod,
      paymentStatus: isCod ? 'cod' : 'PENDING',
      paymentProvider: isCod ? 'cod' : 'mock',
      paymentTransactionId: '',
      isMockPayment: !isCod,
      paidAt: null,
      status: isCod ? 'placed' : 'payment_pending',
      prepMinutes: cafe.deliveryTime || 15,
      deliveryOtp: generateOtp(),
      hybePointsEarned: 0,
      loyaltyRewarded: false,
      isMysteryBox: true,
    });

    const studentOrder = sanitizeOrderForViewer(order, 'student', req.user.id);
    if (isCod) {
      const io = getIO();
      if (io) {
        const staffOrder = sanitizeOrderForViewer(order, 'staff', '');
        io.to(`cafe_${resolvedCafeId}`).emit('order:new', { orderId: order.id, status: order.status, order: staffOrder });
        io.to('admin_room').emit('order:new', { orderId: order.id, status: order.status, order: staffOrder });
        io.to(`user_${req.user.id}`).emit('order:new', { orderId: order.id, status: order.status, order: studentOrder });
      }
    }

    return res.status(201).json({
      message: isCod
        ? 'Mystery bag claimed! Items will reveal on delivery.'
        : 'Mystery bag reserved! Complete demo payment to confirm.',
      order: studentOrder,
    });
  } catch (error) {
    console.error('Claim mystery bag error:', error);
    return res.status(400).json({ message: 'Could not claim mystery bag.' });
  }
};


// ---- "Because you ordered X": similar dishes (TF-IDF + cosine similarity, built offline) ----
// data/similar_dishes.json is produced by ml/build_similar.py from the live menu export.
let similarDishesCache = null;
const loadSimilarDishes = () => {
  if (similarDishesCache) return similarDishesCache;
  try {
    similarDishesCache = require('../data/similar_dishes.json');
  } catch (err) {
    similarDishesCache = {};
  }
  return similarDishesCache;
};

const MIN_SIMILARITY = 0.05; // hide weak matches instead of showing unrelated dishes

const getSimilarDishes = async (req, res) => {
  try {
    const itemId = String(req.params.itemId || '').trim();
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 10);
    const cache = loadSimilarDishes();
    const rawMatches = Object.hasOwn(cache, itemId) && Array.isArray(cache[itemId]) ? cache[itemId] : [];
    const matches = rawMatches.filter((m) => m.score >= MIN_SIMILARITY).slice(0, limit);
    if (!matches.length) return res.json({ success: true, itemId, count: 0, similar: [] });

    const ids = matches.map((m) => m.id);
    const cafes = await Cafe.find({ 'menu.id': { $in: ids }, isActive: { $ne: false } }).lean();
    const live = new Map();
    for (const cafe of cafes) {
      for (const item of cafe.menu || []) {
        if (ids.includes(item.id)) live.set(item.id, { item, cafe });
      }
    }

    const similar = matches
      .filter((m) => live.has(m.id) && live.get(m.id).item.inStock !== false)
      .map((m) => {
        const { item, cafe } = live.get(m.id);
        return {
          id: item.id,
          name: item.name,
          price: item.price,
          isVeg: item.isVeg,
          image: item.image,
          cafeId: cafe.slugId || String(cafe._id),
          cafeName: cafe.name,
          score: m.score,
          reason: 'Similar flavour and type',
        };
      });

    res.json({ success: true, itemId, count: similar.length, similar });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not load similar dishes.' });
  }
};

module.exports = { searchFoods, getMysteryBags, claimMysteryBag, getSimilarDishes };