const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { getWallet, validateLoyalty } = require('../controllers/loyaltyController');

router.use(authMiddleware);
router.get('/', getWallet);
router.post('/validate', validateLoyalty);

module.exports = router;
