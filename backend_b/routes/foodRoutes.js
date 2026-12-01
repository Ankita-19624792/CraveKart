const express = require("express");
const router = express.Router();
const {
  createFood,
  getAllFoods,
  updateFood,
  toggleFoodAvailability,
  deleteFood,
} = require("../controllers/foodController");

router.route("/").post(createFood).get(getAllFoods);
router.route("/:id").put(updateFood).delete(deleteFood);
router.route("/:id/availability").patch(toggleFoodAvailability);

module.exports = router;
