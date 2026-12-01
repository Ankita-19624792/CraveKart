const express = require("express");
const router = express.Router();
const {
  createFood,
  getAllFoods,
  updateFood,
  toggleFoodAvailability,
  deleteFood,
} = require("../controllers/foodController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// Anyone can browse the menu; only admins can change it
router
  .route("/")
  .post(protect, adminOnly, createFood)
  .get(getAllFoods);

router
  .route("/:id")
  .put(protect, adminOnly, updateFood)
  .delete(protect, adminOnly, deleteFood);

router
  .route("/:id/availability")
  .patch(protect, adminOnly, toggleFoodAvailability);

module.exports = router;
