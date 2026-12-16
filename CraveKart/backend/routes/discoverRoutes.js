const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { searchFoods, getMysteryBags, claimMysteryBag } = require('../controllers/discoverController');

router.get('/foods', searchFoods);
router.get('/mystery', getMysteryBags);
router.post('/mystery/claim', authMiddleware, claimMysteryBag);

module.exports = router;
