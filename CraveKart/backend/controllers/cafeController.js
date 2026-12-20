const crypto = require('crypto');
const Cafe = require('../models/Cafe');
const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const Review = require('../models/Review');

const formatCafe = (cafeDoc) => {
  const obj = cafeDoc.toObject ? cafeDoc.toObject() : cafeDoc;
  return {
    ...obj,
    id: obj.slugId || obj._id.toString(),
    _id: obj._id.toString(),
  };
};

const findCafeByParam = async (cafeId) => {
  const conditions = [{ slugId: cafeId }];
  if (/^[0-9a-fA-F]{24}$/.test(cafeId)) {
    conditions.push({ _id: cafeId });
  }
  return Cafe.findOne({ $or: conditions });
};

const assertCafeAccess = (cafe, reqUser) => {
  if (!cafe) return { ok: false, status: 404, message: 'Cafe not found.' };
  if (reqUser.role === 'admin') return { ok: true };
  if (cafe.owner && cafe.owner.toString() === reqUser.id) return { ok: true };
  return {
    ok: false,
    status: 403,
    message: 'You are not authorized to manage this cafe.',
  };
};

const getOwnedCafe = (userId) => Cafe.findOne({ owner: userId, isActive: true });

// Public / Student / Admin / Cafe catalog list
const listAllCafes = async (req, res) => {
  try {
    const cafes = await Cafe.find({ isActive: true }).sort({ createdAt: 1 });
    return res.json({ cafes: cafes.map(formatCafe) });
  } catch (error) {
    console.error('List cafes error:', error);
    return res.status(500).json({ message: 'Could not load campus cafes.' });
  }
};

const toggleCafeOnline = async (req, res) => {
  try {
    const cafe = await findCafeByParam(req.params.cafeId);
    const access = assertCafeAccess(cafe, req.user);
    if (!access.ok) return res.status(access.status).json({ message: access.message });

    cafe.isOnline = !cafe.isOnline;
    await cafe.save();
    return res.json({
      message: `${cafe.name} is now ${cafe.isOnline ? 'Online' : 'Offline'}.`,
      cafe: formatCafe(cafe),
    });
  } catch (error) {
    console.error('Toggle cafe online error:', error);
    return res.status(500).json({ message: 'Could not update cafe online status.' });
  }
};

const ALLOWED_MENU_FIELDS = [
  'name',
  'price',
  'category',
  'description',
  'isVeg',
  'inStock',
  'availableQty',
  'isBestseller',
  'image',
  'variants',
  'addons',
  'prepMinutes',
  'flavourTags',
  'moodTags',
];

const pickMenuFields = (body = {}) => {
  const picked = {};
  for (const key of ALLOWED_MENU_FIELDS) {
    if (body[key] !== undefined) {
      picked[key] = body[key];
    }
  }
  return picked;
};

const validateVariantsAndAddons = (fields) => {
  if (fields.variants !== undefined) {
    if (!Array.isArray(fields.variants)) {
      return 'Variants must be an array.';
    }
    for (const v of fields.variants) {
      if (!v || typeof v !== 'object' || !String(v.name || '').trim()) {
        return 'Each variant must have a valid name.';
      }
      if (v.price !== undefined && (!Number.isFinite(Number(v.price)) || Number(v.price) < 0)) {
        return 'Variant price must be non-negative.';
      }
      if (v.priceDelta !== undefined && (!Number.isFinite(Number(v.priceDelta)) || Number(v.priceDelta) < 0)) {
        return 'Variant priceDelta must be non-negative.';
      }
    }
  }
  if (fields.addons !== undefined) {
    if (!Array.isArray(fields.addons)) {
      return 'Addons must be an array.';
    }
    for (const a of fields.addons) {
      if (!a || typeof a !== 'object' || !String(a.name || '').trim()) {
        return 'Each addon must have a valid name.';
      }
      if (!Number.isFinite(Number(a.price)) || Number(a.price) < 0) {
        return 'Addon price must be a non-negative number.';
      }
    }
  }
  return null;
};

const addMenuItem = async (req, res) => {
  try {
    const cafe = await findCafeByParam(req.params.cafeId);
    const access = assertCafeAccess(cafe, req.user);
    if (!access.ok) return res.status(access.status).json({ message: access.message });

    const safeFields = pickMenuFields(req.body);
    if (!String(safeFields.name || '').trim() || !Number.isFinite(Number(safeFields.price)) || Number(safeFields.price) < 0) {
      return res.status(400).json({ message: 'Valid item name and non-negative price are required.' });
    }
    const nestedErr = validateVariantsAndAddons(safeFields);
    if (nestedErr) return res.status(400).json({ message: nestedErr });

    const newItem = {
      id: `item-${crypto.randomBytes(6).toString('hex')}`,
      rating: 4.5,
      ratingCount: 1,
      inStock: true,
      availableQty: 20,
      variants: [],
      addons: [],
      ...safeFields,
      name: String(safeFields.name).trim(),
      price: Number(safeFields.price),
    };
    cafe.menu.unshift(newItem);
    await cafe.save();
    return res.status(201).json({ message: 'Menu item added.', item: newItem, cafe: formatCafe(cafe) });
  } catch (error) {
    console.error('Add menu item error:', error);
    return res.status(400).json({ message: 'Could not add menu item.' });
  }
};

const updateMenuItem = async (req, res) => {
  try {
    const cafe = await findCafeByParam(req.params.cafeId);
    const access = assertCafeAccess(cafe, req.user);
    if (!access.ok) return res.status(access.status).json({ message: access.message });

    const idx = cafe.menu.findIndex((m) => m.id === req.params.itemId);
    if (idx === -1) return res.status(404).json({ message: 'Menu item not found.' });
    const safeFields = pickMenuFields(req.body);
    if (safeFields.price !== undefined && (!Number.isFinite(Number(safeFields.price)) || Number(safeFields.price) < 0)) {
      return res.status(400).json({ message: 'Price must be non-negative.' });
    }
    const nestedErr = validateVariantsAndAddons(safeFields);
    if (nestedErr) return res.status(400).json({ message: nestedErr });
    cafe.menu[idx] = {
      ...(cafe.menu[idx].toObject ? cafe.menu[idx].toObject() : cafe.menu[idx]),
      ...safeFields,
      ...(safeFields.price !== undefined ? { price: Number(safeFields.price) } : {}),
    };
    await cafe.save();
    return res.json({ message: 'Menu item updated.', item: cafe.menu[idx], cafe: formatCafe(cafe) });
  } catch (error) {
    console.error('Update menu item error:', error);
    return res.status(400).json({ message: 'Could not update menu item.' });
  }
};

const deleteMenuItem = async (req, res) => {
  try {
    const cafe = await findCafeByParam(req.params.cafeId);
    const access = assertCafeAccess(cafe, req.user);
    if (!access.ok) return res.status(access.status).json({ message: access.message });

    const prevCount = cafe.menu.length;
    cafe.menu = cafe.menu.filter((m) => m.id !== req.params.itemId);
    if (cafe.menu.length === prevCount) {
      return res.status(404).json({ message: 'Menu item not found.' });
    }
    await cafe.save();
    return res.json({ message: 'Menu item deleted.', cafe: formatCafe(cafe) });
  } catch (error) {
    console.error('Delete menu item error:', error);
    return res.status(400).json({ message: 'Could not delete menu item.' });
  }
};

const getCafeStats = async (req, res) => {
  try {
    const cafe = await findCafeByParam(req.params.cafeId);
    const access = assertCafeAccess(cafe, req.user);
    if (!access.ok) return res.status(access.status).json({ message: access.message });

    const cafeId = cafe.slugId || cafe._id.toString();

    const [orders, reviews] = await Promise.all([
      Order.find({ cafeId, status: { $ne: 'payment_pending' } }).sort({ createdAt: -1 }),
      Review.find({ cafeId }).sort({ createdAt: -1 }),
    ]);

    const currentOrders = orders.filter((o) =>
      ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way'].includes(o.status)
    );
    const pastOrders = orders.filter((o) => ['delivered', 'cancelled', 'rejected'].includes(o.status));
    const now = new Date();
    const ordersThisMonth = orders.filter((o) => {
      const d = new Date(o.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const monthlyRevenue = ordersThisMonth
      .filter((o) => !['cancelled', 'rejected'].includes(o.status))
      .reduce((sum, o) => sum + (o.bill?.grandTotal ?? o.bill?.itemTotal ?? 0), 0);

    const avgRating =
      reviews.length > 0
        ? Number((reviews.reduce((s, r) => s + Number(r.foodRating || 5), 0) / reviews.length).toFixed(1))
        : cafe.rating;

    return res.json({
      cafe: formatCafe(cafe),
      stats: {
        currentOrdersCount: currentOrders.length,
        pastOrdersCount: pastOrders.length,
        ordersThisMonthCount: ordersThisMonth.length,
        monthlyRevenue,
        avgRating,
        reviewsCount: reviews.length,
      },
    });
  } catch (error) {
    console.error('Get cafe stats error:', error);
    return res.status(500).json({ message: 'Could not load cafe stats.' });
  }
};

// Existing Cafe Owner Profile & Restaurants endpoints
const getCafeProfile = async (req, res) => {
  try {
    const cafe = await Cafe.findOne({ owner: req.user.id }).populate('owner', 'name email');
    if (!cafe) return res.status(404).json({ message: 'Cafe profile not found.' });
    return res.json({ cafe: formatCafe(cafe) });
  } catch (error) {
    console.error('Get cafe profile error:', error);
    return res.status(500).json({ message: 'Could not fetch cafe profile.' });
  }
};

const updateCafeProfile = async (req, res) => {
  try {
    const allowed = ['name', 'description', 'phone', 'address'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = String(req.body[key]).trim();
    }
    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: 'No editable cafe fields were provided.' });
    }
    const cafe = await Cafe.findOneAndUpdate(
      { owner: req.user.id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
    if (!cafe) return res.status(404).json({ message: 'Cafe profile not found.' });
    return res.json({ message: 'Cafe profile updated successfully.', cafe: formatCafe(cafe) });
  } catch (error) {
    console.error('Update cafe profile error:', error);
    return res.status(400).json({ message: 'Could not update cafe profile.' });
  }
};

const listRestaurants = async (req, res) => {
  try {
    const cafe = await Cafe.findOne({ owner: req.user.id });
    if (!cafe) return res.status(404).json({ message: 'Cafe profile not found.' });
    const restaurants = await Restaurant.find({ cafe: cafe._id }).sort({ createdAt: -1 });
    return res.json({ restaurants });
  } catch (error) {
    console.error('List restaurants error:', error);
    return res.status(500).json({ message: 'Could not fetch restaurants.' });
  }
};

const createRestaurant = async (req, res) => {
  try {
    const cafe = await getOwnedCafe(req.user.id);
    if (!cafe) return res.status(404).json({ message: 'Active cafe profile not found.' });
    const { name, description = '', cuisine = [], address = '', phone = '', openingHours = '' } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Restaurant name is required.' });
    const restaurant = await Restaurant.create({
      cafe: cafe._id,
      name: name.trim(),
      description,
      cuisine: Array.isArray(cuisine)
        ? cuisine
        : String(cuisine).split(',').map((v) => v.trim()).filter(Boolean),
      address,
      phone,
      openingHours,
    });
    return res.status(201).json({ message: 'Restaurant added successfully.', restaurant });
  } catch (error) {
    console.error('Create restaurant error:', error);
    return res.status(400).json({ message: 'Could not create restaurant. Check the submitted details.' });
  }
};

const updateRestaurant = async (req, res) => {
  try {
    const cafe = await Cafe.findOne({ owner: req.user.id });
    if (!cafe) return res.status(404).json({ message: 'Cafe profile not found.' });
    const allowed = ['name', 'description', 'cuisine', 'address', 'phone', 'openingHours', 'isActive'];
    const updates = {};
    for (const key of allowed) if (req.body[key] !== undefined) updates[key] = req.body[key];
    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: 'No restaurant fields were provided.' });
    }
    if (updates.name !== undefined) updates.name = String(updates.name).trim();
    const restaurant = await Restaurant.findOneAndUpdate(
      { _id: req.params.restaurantId, cafe: cafe._id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
    if (!restaurant) return res.status(404).json({ message: 'Restaurant not found in your cafe account.' });
    return res.json({ message: 'Restaurant updated successfully.', restaurant });
  } catch (error) {
    console.error('Update restaurant error:', error);
    return res.status(400).json({ message: 'Could not update restaurant.' });
  }
};

const deactivateRestaurant = async (req, res) => {
  try {
    const cafe = await Cafe.findOne({ owner: req.user.id });
    if (!cafe) return res.status(404).json({ message: 'Cafe profile not found.' });
    const restaurant = await Restaurant.findOneAndUpdate(
      { _id: req.params.restaurantId, cafe: cafe._id },
      { $set: { isActive: false } },
      { returnDocument: 'after' }
    );
    if (!restaurant) return res.status(404).json({ message: 'Restaurant not found in your cafe account.' });
    return res.json({ message: 'Restaurant deactivated successfully.', restaurant });
  } catch (error) {
    console.error('Deactivate restaurant error:', error);
    return res.status(400).json({ message: 'Could not deactivate restaurant.' });
  }
};

module.exports = {
  listAllCafes,
  toggleCafeOnline,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getCafeStats,
  getCafeProfile,
  updateCafeProfile,
  listRestaurants,
  createRestaurant,
  updateRestaurant,
  deactivateRestaurant,
};
