const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const { listResaleMeals, claimResaleMeal, listFromOrder } = require('../controllers/resaleController');

router.use(authMiddleware);
router.get('/', listResaleMeals);
router.post('/:listingId/claim', claimResaleMeal);
router.post('/from-order/:orderId', authorizeRoles('cafe_owner', 'admin'), listFromOrder);

module.exports = router;
