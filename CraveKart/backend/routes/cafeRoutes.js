const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const {
  listAllCafes,
  toggleCafeOnline,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getCafeStats,
  getCafeProfile,
  updateCafeProfile,
  listRestaurants,
  createRestaurant,
  updateRestaurant,
  deactivateRestaurant,
} = require('../controllers/cafeController');

// Public campus cafe catalog
router.get('/', listAllCafes);

// Cafe-owner profile & restaurant management
router.get('/profile', authMiddleware, authorizeRoles('cafe_owner'), getCafeProfile);
router.put('/profile', authMiddleware, authorizeRoles('cafe_owner'), updateCafeProfile);
router.get('/restaurants', authMiddleware, authorizeRoles('cafe_owner'), listRestaurants);
router.post('/restaurants', authMiddleware, authorizeRoles('cafe_owner'), createRestaurant);
router.patch('/restaurants/:restaurantId', authMiddleware, authorizeRoles('cafe_owner'), updateRestaurant);
router.delete('/restaurants/:restaurantId', authMiddleware, authorizeRoles('cafe_owner'), deactivateRestaurant);

// Cafe operations (toggle online, menu CRUD, stats)
router.get('/:cafeId/stats', authMiddleware, authorizeRoles('cafe_owner', 'admin'), getCafeStats);
router.patch('/:cafeId/online', authMiddleware, authorizeRoles('cafe_owner', 'admin'), toggleCafeOnline);
router.post('/:cafeId/menu', authMiddleware, authorizeRoles('cafe_owner', 'admin'), addMenuItem);
router.patch('/:cafeId/menu/:itemId', authMiddleware, authorizeRoles('cafe_owner', 'admin'), updateMenuItem);
router.delete('/:cafeId/menu/:itemId', authMiddleware, authorizeRoles('cafe_owner', 'admin'), deleteMenuItem);

module.exports = router;
