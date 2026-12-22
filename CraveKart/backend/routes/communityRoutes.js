const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authMiddleware = require('../middleware/authMiddleware');
const { listRoomMessages, postRoomMessage } = require('../controllers/communityController');

const router = express.Router();

const chatMessageLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.CHAT_RATE_LIMIT) || 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many messages sent. Please wait a moment.' },
});

router.use(authMiddleware);
router.get('/:roomId/messages', listRoomMessages);
router.post('/:roomId/messages', chatMessageLimiter, postRoomMessage);

module.exports = router;
