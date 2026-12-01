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

router.route("/").post(createRestaurant).get(getAllRestaurants);
router.route("/:id").get(getRestaurantById).put(updateRestaurant).delete(deleteRestaurant);
router.route("/:id/toggle-status").patch(toggleRestaurantStatus);

module.exports = router;