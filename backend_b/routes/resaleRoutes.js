const express = require("express");
const router = express.Router();
const {
  getActiveResaleListings,
  claimResaleListing,
} = require("../controllers/resaleController");
const { protect } = require("../middleware/authMiddleware");

router.get("/", getActiveResaleListings);
router.post("/:id/claim", protect, claimResaleListing);

module.exports = router;