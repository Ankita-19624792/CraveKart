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
      type: [String],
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
      type: Number,
      default: 30,
    },
    costForTwo: {
      type: Number,
      required: [true, "Average cost for two is required"],
    },
    recommendedScore: {
      type: Number,
      default: 0,
    },
    clusterId: {
      type: Number,
      default: null,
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

restaurantSchema.index({ city: 1, isOpen: 1 });
restaurantSchema.index({ recommendedScore: -1, rating: -1 });
restaurantSchema.index({ clusterId: 1 });

module.exports = mongoose.model("Restaurant", restaurantSchema);