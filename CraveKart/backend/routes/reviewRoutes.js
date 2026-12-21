const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const { listReviews, createReview, replyToReview, markHelpful } = require('../controllers/reviewController');

router.get('/', listReviews);
router.post('/', authMiddleware, createReview);
router.post('/:reviewId/reply', authMiddleware, authorizeRoles('cafe_owner', 'admin'), replyToReview);
router.post('/:reviewId/helpful', authMiddleware, markHelpful);

module.exports = router;
