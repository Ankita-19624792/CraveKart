const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { getProfile, updateProfile, updatePreferences } = require('../controllers/userController');

router.use(authMiddleware);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.patch('/profile', updateProfile);
router.put('/preferences', updatePreferences);
router.patch('/preferences', updatePreferences);

module.exports = router;
