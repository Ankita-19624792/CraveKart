const mongoose = require("mongoose");

const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Restaurant name is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    cuisine: {
      type: [String], // e.g., ["North Indian", "Chinese", "Fast Food"]
      required: [true, "At least one cuisine type is required"],
    },
    address: {
      type: String,
      required: [true, "Restaurant address is required"],
      trim: true,
    },
    city: {
      type: String,
      required: [true, "City is required"],
      trim: true,
    },
    rating: {
      type: Number,
      default: 4.0,
      min: 0,
      max: 5,
    },
    deliveryTime: {
      type: Number, // in minutes, e.g., 30
      default: 30,
    },
    costForTwo: {
      type: Number, // in INR, e.g., 400
      required: [true, "Average cost for two is required"],
    },
    image: {
      type: String,
      default: "https://via.placeholder.com/400x250?text=CraveKart+Restaurant",
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Restaurant", restaurantSchema);