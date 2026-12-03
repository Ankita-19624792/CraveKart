const mongoose = require("mongoose");
const Order = require("../models/Order");
const Food = require("../models/Food");
const Restaurant = require("../models/Restaurant");

const DELIVERY_FEE = 40;

const STATUS_FLOW = [
  "Placed",
  "Confirmed",
  "Preparing",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

// @desc    Place a new order (prices are always read from the database, never from the client)
// @route   POST /api/orders
// @body    { items: [{ food: "<foodId>", quantity: 2 }], deliveryAddress: { street, city, pincode, phone }, paymentMethod }
const createOrder = async (req, res) => {
  try {
    const { items, deliveryAddress, paymentMethod } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Order must contain at least one item",
      });
    }

    // Merge duplicate food ids and validate quantities
    const quantities = new Map();
    for (const item of items) {
      if (!item.food || !mongoose.isValidObjectId(item.food)) {
        return res.status(400).json({
          success: false,
          message: "Every item needs a valid food id",
        });
      }
      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
        return res.status(400).json({
          success: false,
          message: "Quantity must be a whole number between 1 and 20",
        });
      }
      const key = String(item.food);
      quantities.set(key, (quantities.get(key) || 0) + qty);
    }

    const foods = await Food.find({ _id: { $in: [...quantities.keys()] } });

    if (foods.length !== quantities.size) {
      return res.status(400).json({
        success: false,
        message: "One or more food items were not found",
      });
    }

    // All items must come from the same restaurant
    const restaurantId = String(foods[0].restaurant);
    if (foods.some((f) => String(f.restaurant) !== restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "All items in an order must be from the same restaurant",
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant || !restaurant.isOpen) {
      return res.status(400).json({
        success: false,
        message: "This restaurant is currently closed",
      });
    }

    const unavailable = foods.find((f) => !f.isAvailable);
    if (unavailable) {
      return res.status(400).json({
        success: false,
        message: `${unavailable.name} is currently unavailable`,
      });
    }

    const orderItems = foods.map((f) => ({
      food: f._id,
      name: f.name,
      price: f.price,
      quantity: quantities.get(String(f._id)),
    }));

    const itemsTotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

    const order = await Order.create({
      user: req.user._id,
      restaurant: restaurant._id,
      items: orderItems,
      deliveryAddress,
      paymentMethod,
      itemsTotal,
      deliveryFee: DELIVERY_FEE,
      totalAmount: itemsTotal + DELIVERY_FEE,
    });

    // Notify restaurant dashboard of new order in real time
    const io = req.app.get("io");
    if (io) {
      io.to(`restaurant_${restaurant._id}`).emit("new_order", order);
    }

    res.status(201).json({
      success: true,
      data: order,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get the logged-in user's orders (newest first)
// @route   GET /api/orders/my
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate("restaurant", "name city")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get a single order (owner or admin only)
// @route   GET /api/orders/:id
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("restaurant", "name city address")
      .populate("user", "name email");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const isOwner = String(order.user._id) === String(req.user._id);
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You can only view your own orders",
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Cancel an order (owner only, and only while it is still "Placed")
// @route   PATCH /api/orders/:id/cancel
// @desc    Cancel an order (triggers Campus Resale if already Confirmed/Preparing)
// @route   PATCH /api/orders/:id/cancel
const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (String(order.user) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You can only cancel your own orders",
      });
    }

    const cancellableStatuses = ["Placed", "Confirmed", "Preparing"];
    if (!cancellableStatuses.includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Order can no longer be cancelled (status: ${order.status})`,
      });
    }

    const previousStatus = order.status;
    order.status = "Cancelled";
    await order.save();

    const io = req.app.get("io");
    if (io) {
      io.to(`order_${order._id}`).emit("order_updated", {
        orderId: order._id,
        status: order.status,
        order,
      });
      io.to(`restaurant_${order.restaurant}`).emit("order_updated", {
        orderId: order._id,
        status: order.status,
        order,
      });
    }

    let resaleData = null;
    if (previousStatus === "Confirmed" || previousStatus === "Preparing") {
      resaleData = await createResaleFromCancelledOrder(order, io);
    }

    res.status(200).json({
      success: true,
      message: resaleData
        ? "Order cancelled and listed on Campus Resale!"
        : "Order cancelled",
      data: order,
      resale: resaleData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update order status (admin only)
// @route   PATCH /api/orders/:id/status
// @body    { status: "Confirmed" }
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!STATUS_FLOW.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${STATUS_FLOW.join(", ")}`,
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    order.status = status;
    await order.save();

    // Push live status update to anyone watching this order
    const io = req.app.get("io");
    if (io) {
      io.to(`order_${order._id}`).emit("order_updated", {
        orderId: order._id,
        status: order.status,
        order,
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
};