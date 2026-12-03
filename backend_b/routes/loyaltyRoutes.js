const express = require("express");
const router = express.Router();
const {
  getMyLoyaltyWallet,
  validateLoyaltyRewards,
} = require("../controllers/loyaltyController");
const { protect } = require("../middleware/authMiddleware");

router.get("/", protect, getMyLoyaltyWallet);
router.post("/validate", protect, validateLoyaltyRewards);

module.exports = router;