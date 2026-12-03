const http = require("http");
const express = require("express");
const { Server } = require("socket.io");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");
const restaurantRoutes = require("./routes/restaurantRoutes");
const foodRoutes = require("./routes/foodRoutes");
const authRoutes = require("./routes/authRoutes");
const orderRoutes = require("./routes/orderRoutes");
const resaleRoutes = require("./routes/resaleRoutes");
const loyaltyRoutes = require("./routes/loyaltyRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

// Load environment variables from .env
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: "*", // Restrict to your frontend URL in production
    methods: ["GET", "POST", "PATCH", "DELETE"],
  },
});

// Make io accessible in controllers via req.app.get("io")
app.set("io", io);

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // Campus resale live feed room
  socket.on("join_resale_feed", () => {
    socket.join("campus_resale");
    console.log(`Socket ${socket.id} joined room campus_resale`);
  });

  // Customer joins a private room for their specific order
  socket.on("join_order", (orderId) => {
    if (orderId) {
      socket.join(`order_${orderId}`);
      console.log(`Socket ${socket.id} joined room order_${orderId}`);
    }
  });

  // Optional: Restaurant dashboard joins a room to get new order alerts
  socket.on("join_restaurant", (restaurantId) => {
    if (restaurantId) {
      socket.join(`restaurant_${restaurantId}`);
    }
  });

  // Optional: Delivery partner streams live GPS coordinates
  socket.on("driver_location", ({ orderId, lat, lng }) => {
    if (orderId && lat != null && lng != null) {
      io.to(`order_${orderId}`).emit("driver_location_updated", {
        orderId,
        lat,
        lng,
      });
    }
  });

  socket.on("disconnect", () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/restaurants", restaurantRoutes);
app.use("/api/foods", foodRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/resale", resaleRoutes);
app.use("/api/loyalty", loyaltyRoutes);

// Health-check route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "CraveKart Backend B API is running!",
  });
});

// Error Handling Middleware (must come after routes)
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});