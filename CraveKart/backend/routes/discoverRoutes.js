const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { searchFoods, getMysteryBags } = require('../controllers/discoverController');

router.use(authMiddleware);
router.get('/foods', searchFoods);
router.get('/mystery', getMysteryBags);

module.exports = router;
