const Food = require("../models/Food");
const Restaurant = require("../models/Restaurant");
const Order = require("../models/Order");

const createFood = async (req, res) => {
  try {
    const restaurantExists = await Restaurant.findById(req.body.restaurant);
    if (!restaurantExists) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found. Provide a valid restaurant ID.",
      });
    }

    const food = await Food.create(req.body);
    res.status(201).json({
      success: true,
      data: food,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getAllFoods = async (req, res) => {
  try {
    const {
      mood,
      maxPrice,
      minPrice,
      minRating,
      isVeg,
      category,
      search,
      restaurant,
      clusterId,
      sortBy,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = { isAvailable: true };

    if (restaurant) {
      filter.restaurant = restaurant;
    }

    if (mood) {
      filter.moodTags = { $regex: mood, $options: "i" };
    }

    if (category) {
      filter.category = { $regex: category, $options: "i" };
    }

    if (isVeg !== undefined) {
      filter.isVeg = isVeg === "true";
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
        { moodTags: { $regex: search, $options: "i" } },
      ];
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
    }

    if (minRating !== undefined) {
      filter.rating = { $gte: Number(minRating) };
    }

    if (clusterId !== undefined) {
      filter.clusterId = Number(clusterId);
    }

    const sortOptions = {
      recommended: { recommendedScore: -1, rating: -1 },
      rating: { rating: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      newest: { createdAt: -1 },
    };

    const sortQuery = sortOptions[sortBy] || { recommendedScore: -1, createdAt: -1 };
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(100, Math.max(1, Number(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [foods, total] = await Promise.all([
      Food.find(filter)
        .populate("restaurant", "name city rating deliveryTime isOpen")
        .sort(sortQuery)
        .skip(skip)
        .limit(limitNum),
      Food.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: foods.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: foods,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const updateFood = async (req, res) => {
  try {
    const food = await Food.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Food item not found",
      });
    }

    res.status(200).json({
      success: true,
      data: food,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const toggleFoodAvailability = async (req, res) => {
  try {
    const food = await Food.findById(req.params.id);

    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Food item not found",
      });
    }

    food.isAvailable = !food.isAvailable;
    await food.save();

    res.status(200).json({
      success: true,
      message: `${food.name} is now ${food.isAvailable ? "Available" : "Out of Stock"}`,
      data: food,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const deleteFood = async (req, res) => {
  try {
    const food = await Food.findByIdAndDelete(req.params.id);

    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Food item not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Food item deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET /api/foods/mystery — Returns blind surprise bags per open outlet
const getMysteryBoxes = async (req, res) => {
  try {
    const restaurants = await Restaurant.find({ isOpen: { $ne: false } });
    const mysteryBoxes = [];

    for (const rest of restaurants) {
      const menu = await Food.find({ restaurant: rest._id, isAvailable: true });
      if (menu.length < 2) continue;

      const shuffled = [...menu].sort(() => 0.5 - Math.random());
      const sample = shuffled.slice(0, 2);
      const originalValue = sample.reduce((sum, item) => sum + item.price, 0);
      const mysteryPrice = Math.max(30, Math.round(originalValue * 0.6)); // 40% off

      mysteryBoxes.push({
        restaurant: {
          _id: rest._id,
          name: rest.name,
          city: rest.city,
          rating: rest.rating,
          deliveryTime: rest.deliveryTime,
        },
        itemCount: 2,
        originalValue,
        mysteryPrice,
        isVeg: sample.every((item) => item.isVeg),
        label: "Mystery Meal Bag (2 Secret Items)",
      });
    }

    res.status(200).json({
      success: true,
      count: mysteryBoxes.length,
      data: mysteryBoxes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// POST /api/foods/mystery/claim — Places mystery order while hiding dish names until Delivered
const claimMysteryBox = async (req, res) => {
  try {
    const { restaurantId, isVegOnly, deliveryAddress, paymentMethod } = req.body;

    if (
      !restaurantId ||
      !deliveryAddress?.street ||
      !deliveryAddress?.city ||
      !deliveryAddress?.phone
    ) {
      return res.status(400).json({
        success: false,
        message: "Restaurant and complete deliveryAddress (street, city, phone) are required.",
      });
    }

    const filter = { restaurant: restaurantId, isAvailable: true };
    if (isVegOnly) filter.isVeg = true;

    const menu = await Food.find(filter);
    if (menu.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Not enough items available for a mystery bag.",
      });
    }

    const chosen = [...menu].sort(() => 0.5 - Math.random()).slice(0, 2);
    const itemsTotal = chosen.reduce((sum, i) => sum + i.price, 0);
    const discountedItemsTotal = Math.max(30, Math.round(itemsTotal * 0.6));
    const discountAmount = itemsTotal - discountedItemsTotal;
    const deliveryFee = 10;
    const totalAmount = discountedItemsTotal + deliveryFee;

    const order = await Order.create({
      user: req.user._id,
      restaurant: restaurantId,
      items: chosen.map((item) => ({
        food: item._id,
        name: item.name, // Saved in DB for kitchen/admin & revealed upon delivery
        price: item.price,
        quantity: 1,
      })),
      itemsTotal,
      deliveryFee,
      discountAmount,
      totalAmount,
      deliveryAddress: {
        street: deliveryAddress.street,
        city: deliveryAddress.city,
        pincode: deliveryAddress.pincode || "211004",
        phone: deliveryAddress.phone,
      },
      paymentMethod: ["COD", "Online"].includes(paymentMethod) ? paymentMethod : "COD",
      isMysteryBox: true,
    });

    if (req.io) {
      req.io.to("admin:orders").emit("order:new", order);
    }

    // Mask dish names in the student response until status becomes "Delivered"
    const maskedOrder = order.toObject();
    maskedOrder.items = maskedOrder.items.map((_, idx) => ({
      name: `🎁 Mystery Item #${idx + 1} (Reveals on Delivery!)`,
      quantity: 1,
    }));

    res.status(201).json({
      success: true,
      data: maskedOrder,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createFood,
  getAllFoods,
  updateFood,
  toggleFoodAvailability,
  deleteFood,
  getMysteryBoxes,
  claimMysteryBox,
};