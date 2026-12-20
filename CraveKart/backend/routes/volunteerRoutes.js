const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const { listVolunteers, toggleMyOnline, toggleVolunteerById } = require('../controllers/volunteerController');

router.use(authMiddleware);
router.get('/', authorizeRoles('admin', 'volunteer'), listVolunteers);
router.patch('/me/online', authorizeRoles('volunteer'), toggleMyOnline);
router.patch('/:volunteerId/online', authorizeRoles('admin'), toggleVolunteerById);

module.exports = router;
