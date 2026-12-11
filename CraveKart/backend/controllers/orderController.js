const Order = require('../models/Order');
const User = require('../models/User');

const generateOrderId = () => `CK-${Math.floor(100000 + Math.random() * 900000)}`;
const generateOtp = () => String(Math.floor(1000 + Math.random() * 9000));

const listOrders = async (req, res) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (error) {
    console.error('List orders error:', error);
    return res.status(500).json({ message: 'Could not load orders.' });
  }
};

const createOrders = async (req, res) => {
  try {
    const payload = req.body;
    const entries = Array.isArray(payload.orders) ? payload.orders : [payload];
    if (!entries.length) {
      return res.status(400).json({ message: 'Order payload is required.' });
    }

    const docs = entries.map((entry) => ({
      id: entry.id || generateOrderId(),
      batchId: entry.batchId || null,
      batchOrderIds: entry.batchOrderIds || [],
      cafeId: entry.cafeId,
      cafeName: entry.cafeName,
      cafeLocation: entry.cafeLocation || '',
      studentId: req.user.id,
      studentName: entry.studentName || req.user.name,
      studentPhone: entry.studentPhone || '',
      address: entry.address || {},
      items: entry.items || [],
      bill: entry.bill || {},
      couponCode: entry.couponCode || null,
      paymentMethod: entry.paymentMethod || 'UPI',
      cookingInstructions: entry.cookingInstructions || '',
      deliveryInstructions: entry.deliveryInstructions || '',
      status: entry.status || 'placed',
      prepMinutes: entry.prepMinutes || 15,
      deliveryOtp: entry.deliveryOtp || generateOtp(),
      volunteer: entry.volunteer || null,
      hybePointsEarned: entry.hybePointsEarned || Math.max(5, Math.floor((entry.bill?.grandTotal || 50) / 10)),
      reviewed: false,
    }));

    const created = await Order.insertMany(docs);
    return res.status(201).json({
      message: created.length > 1 ? `${created.length} orders placed!` : 'Order placed!',
      orders: created,
    });
  } catch (error) {
    console.error('Create order error:', error);
    return res.status(400).json({ message: 'Could not place order.' });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, prepMinutes, rejectReason, cancelReason, otp } = req.body;

    const order = await Order.findOne({ id: orderId });
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    if (status === 'delivered' && otp !== undefined) {
      if (String(otp).trim() !== String(order.deliveryOtp)) {
        return res.status(400).json({ message: `Incorrect OTP. Ask student for ${order.deliveryOtp}.` });
      }
    }

    const prevStatus = order.status;
    if (status) order.status = status;
    if (prepMinutes !== undefined) order.prepMinutes = prepMinutes;
    if (rejectReason !== undefined) order.rejectReason = rejectReason;
    if (cancelReason !== undefined) order.cancelReason = cancelReason;
    await order.save();

    if (status === 'delivered' && prevStatus !== 'delivered' && order.volunteer?.id) {
      await User.findByIdAndUpdate(order.volunteer.id, {
        $inc: { deliveriesToday: 1, totalDeliveries: 1 },
      }).catch(() => {});
    }

    return res.json({ message: `Order #${order.id} updated.`, order });
  } catch (error) {
    console.error('Update order status error:', error);
    return res.status(400).json({ message: 'Could not update order.' });
  }
};

const assignVolunteer = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findOne({ id: orderId });
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const volUser = await User.findById(req.user.id);
    order.volunteer = {
      id: req.user.id,
      name: volUser?.name || req.user.name,
      phone: volUser?.phone || req.body?.phone || '9811223344',
      rating: volUser?.rating || 4.9,
      vehicle: volUser?.vehicle || 'Campus Cycle',
    };
    await order.save();
    return res.json({ message: `Assigned to Order #${order.id}.`, order });
  } catch (error) {
    console.error('Assign volunteer error:', error);
    return res.status(400).json({ message: 'Could not assign volunteer.' });
  }
};

module.exports = { listOrders, createOrders, updateOrderStatus, assignVolunteer };
