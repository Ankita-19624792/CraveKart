const mongoose = require("mongoose");

const foodSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "Restaurant reference is required"],
    },
    name: {
      type: String,
      required: [true, "Food name is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },
    isVeg: {
      type: Boolean,
      default: true,
    },
    moodTags: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      default: 4.0,
      min: 0,
      max: 5,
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
      default: "",
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

foodSchema.index({ restaurant: 1, category: 1 });
foodSchema.index({ price: 1, moodTags: 1 });
foodSchema.index({ recommendedScore: -1, rating: -1 });
foodSchema.index({ clusterId: 1 });

module.exports = mongoose.model("Food", foodSchema);