const Food = require("../models/Food");
const Restaurant = require("../models/Restaurant");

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

module.exports = {
  createFood,
  getAllFoods,
  updateFood,
  toggleFoodAvailability,
  deleteFood,
};