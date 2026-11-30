const Food = require("../models/Food");
const Restaurant = require("../models/Restaurant");

// @desc    Add a new food item to a restaurant
// @route   POST /api/foods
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

// @desc    Discover foods with filters (mood, maxPrice, minPrice, isVeg, category, search, restaurant)
// @route   GET /api/foods
const getAllFoods = async (req, res) => {
  try {
    const { mood, maxPrice, minPrice, isVeg, category, search, restaurant } =
      req.query;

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
      filter.name = { $regex: search, $options: "i" };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
    }

    const foods = await Food.find(filter)
      .populate("restaurant", "name city rating deliveryTime isOpen")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: foods.length,
      data: foods,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update a food item (price, description, moodTags, etc.)
// @route   PUT /api/foods/:id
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

// @desc    Toggle food availability (in-stock / out-of-stock)
// @route   PATCH /api/foods/:id/availability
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

// @desc    Delete a food item
// @route   DELETE /api/foods/:id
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