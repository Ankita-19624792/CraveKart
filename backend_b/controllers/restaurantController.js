const Restaurant = require("../models/Restaurant");
const Food = require("../models/Food");

const createRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.create(req.body);
    res.status(201).json({
      success: true,
      data: restaurant,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getAllRestaurants = async (req, res) => {
  try {
    const {
      city,
      cuisine,
      isOpen,
      search,
      minRating,
      maxDeliveryTime,
      clusterId,
      sortBy,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};

    if (city) {
      filter.city = { $regex: city, $options: "i" };
    }

    if (cuisine) {
      filter.cuisine = { $regex: cuisine, $options: "i" };
    }

    if (isOpen !== undefined) {
      filter.isOpen = isOpen === "true";
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { cuisine: { $regex: search, $options: "i" } },
        { city: { $regex: search, $options: "i" } },
      ];
    }

    if (minRating !== undefined) {
      filter.rating = { $gte: Number(minRating) };
    }

    if (maxDeliveryTime !== undefined) {
      filter.deliveryTime = { $lte: Number(maxDeliveryTime) };
    }

    if (clusterId !== undefined) {
      filter.clusterId = Number(clusterId);
    }

    const sortOptions = {
      recommended: { recommendedScore: -1, rating: -1 },
      rating: { rating: -1 },
      deliveryTime: { deliveryTime: 1 },
      newest: { createdAt: -1 },
    };

    const sortQuery = sortOptions[sortBy] || { recommendedScore: -1, rating: -1 };
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(100, Math.max(1, Number(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [restaurants, total] = await Promise.all([
      Restaurant.find(filter).sort(sortQuery).skip(skip).limit(limitNum),
      Restaurant.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: restaurants.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: restaurants,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getRestaurantById = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    const menu = await Food.find({ restaurant: restaurant._id }).sort({
      recommendedScore: -1,
      rating: -1,
    });

    res.status(200).json({
      success: true,
      data: {
        restaurant,
        menu,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const updateRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    res.status(200).json({
      success: true,
      data: restaurant,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const toggleRestaurantStatus = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    restaurant.isOpen = !restaurant.isOpen;
    await restaurant.save();

    res.status(200).json({
      success: true,
      message: `Restaurant is now ${restaurant.isOpen ? "Open" : "Closed"}`,
      data: restaurant,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const deleteRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findByIdAndDelete(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    await Food.deleteMany({ restaurant: restaurant._id });

    res.status(200).json({
      success: true,
      message: "Restaurant deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createRestaurant,
  getAllRestaurants,
  getRestaurantById,
  updateRestaurant,
  toggleRestaurantStatus,
  deleteRestaurant,
};