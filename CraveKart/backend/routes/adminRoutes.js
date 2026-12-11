const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const { getAdminOverview } = require('../controllers/adminController');

router.use(authMiddleware, authorizeRoles('admin'));
router.get('/overview', getAdminOverview);

module.exports = router;
