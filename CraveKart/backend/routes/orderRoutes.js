const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { listOrders, createOrders, updateOrderStatus, cancelOrder, assignVolunteer } = require('../controllers/orderController');

router.use(authMiddleware);
router.get('/', listOrders);
router.post('/', createOrders);
router.patch('/:orderId/status', updateOrderStatus);
router.patch('/:orderId/cancel', cancelOrder);
router.post('/:orderId/assign-volunteer', assignVolunteer);

module.exports = router;
