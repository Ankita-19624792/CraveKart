const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { listResaleMeals, claimResaleMeal } = require('../controllers/resaleController');

router.use(authMiddleware);
router.get('/', listResaleMeals);
router.post('/:listingId/claim', claimResaleMeal);

module.exports = router;
