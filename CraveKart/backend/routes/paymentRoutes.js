const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { createPaymentSession, simulatePayment } = require('../controllers/paymentController');

router.use(authMiddleware);

router.post('/session', createPaymentSession);
router.post('/simulate', simulatePayment);

module.exports = router;
