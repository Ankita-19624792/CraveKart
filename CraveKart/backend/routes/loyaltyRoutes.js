const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { getWallet, validateLoyalty, redeemReward } = require('../controllers/loyaltyController');

router.use(authMiddleware);
router.get('/', getWallet);
router.post('/validate', validateLoyalty);
router.post('/redeem', redeemReward);

module.exports = router;
