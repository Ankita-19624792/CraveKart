const express = require("express");
const router = express.Router();
const {
  createRestaurant,
  getAllRestaurants,
  getRestaurantById,
  updateRestaurant,
  toggleRestaurantStatus,
  deleteRestaurant,
} = require("../controllers/restaurantController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.route("/").post(protect, adminOnly, createRestaurant).get(getAllRestaurants);
router
  .route("/:id")
  .get(getRestaurantById)
  .put(protect, adminOnly, updateRestaurant)
  .delete(protect, adminOnly, deleteRestaurant);
router.route("/:id/toggle-status").patch(protect, adminOnly, toggleRestaurantStatus);

module.exports = router;
