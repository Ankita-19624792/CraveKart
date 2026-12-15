const Cafe = require('../models/Cafe');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const searchFoods = async (req, res) => {
  try {
    const { q, mood, veg, maxPrice, cafeId, sort = 'recommended' } = req.query;

    const cafeFilter = { isActive: true };
    if (cafeId) cafeFilter.slugId = String(cafeId).trim();

    const cafes = await Cafe.find(cafeFilter).select('slugId name location rating deliveryTime menu');

    const safeQuery = q ? new RegExp(escapeRegex(String(q).trim()), 'i') : null;
    const moodList = mood
      ? String(mood).split(',').map((m) => m.trim().toLowerCase()).filter(Boolean)
      : [];
    const maxPriceNum = maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : null;

    let results = [];

    for (const cafe of cafes) {
      for (const item of cafe.menu || []) {
        if (!item.inStock) continue;
        if (veg === 'true' && !item.isVeg) continue;
        if (maxPriceNum !== null && !Number.isNaN(maxPriceNum) && item.price > maxPriceNum) continue;

        if (moodList.length > 0) {
          const itemMoods = (item.moodTags || []).map((t) => String(t).toLowerCase());
          const hasMood = moodList.some((m) => itemMoods.includes(m));
          if (!hasMood) continue;
        }

        if (safeQuery) {
          const matchesName = safeQuery.test(item.name || '');
          const matchesCat = safeQuery.test(item.category || '');
          const matchesDesc = safeQuery.test(item.description || '');
          const matchesCafe = safeQuery.test(cafe.name || '');
          if (!matchesName && !matchesCat && !matchesDesc && !matchesCafe) continue;
        }

        results.push({
          ...item.toObject(),
          cafeId: cafe.slugId || cafe._id.toString(),
          cafeName: cafe.name,
          cafeLocation: cafe.location,
          deliveryTime: cafe.deliveryTime
        });
      }
    }

    if (sort === 'price_asc') {
      results.sort((a, b) => a.price - b.price);
    } else if (sort === 'price_desc') {
      results.sort((a, b) => b.price - a.price);
    } else if (sort === 'rating') {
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
    const { veg, budget } = req.query;
    const maxBudget = budget ? Number(budget) : null;

    const cafes = await Cafe.find({ isActive: true, isOnline: true }).select(
      'slugId name location deliveryTime menu'
    );

    const bags = [];

    for (const cafe of cafes) {
      const eligible = (cafe.menu || []).filter((item) => {
        if (!item.inStock) return false;
        if (veg === 'true' && !item.isVeg) return false;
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
        secretItems: pair.map((it) => ({
          id: it.id,
          name: it.name,
          category: it.category,
          price: it.price,
          isVeg: it.isVeg
        }))
      });
    }

    return res.json({ count: bags.length, mysteryBags: bags });
  } catch (error) {
    console.error('Mystery bags error:', error);
    return res.status(500).json({ message: 'Could not generate mystery bags.' });
  }
};

module.exports = { searchFoods, getMysteryBags };
