const express = require("express");
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
} = require("../controllers/orderController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// Every order route requires a logged-in user
router.use(protect);

router.post("/", createOrder);
router.get("/my", getMyOrders); // must stay above "/:id"
router.get("/:id", getOrderById);
router.patch("/:id/cancel", cancelOrder);
router.patch("/:id/status", adminOnly, updateOrderStatus);

module.exports = router;
