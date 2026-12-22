require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const connectDB = require('./config/db');
const { seedDatabaseIfEmpty } = require('./config/seedData');
const { initSocket } = require('./socket');

const app = express();
app.set('trust proxy', 1); // behind Render/Vercel proxies, so rate limits see the real client IP
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL
      ? process.env.CLIENT_URL.split(',').map((v) => v.trim())
      : true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/', (req, res) => res.json({ message: 'CraveKart API is running.' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'CraveKart API' }));
// Global API rate limiter + stricter auth limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.API_RATE_LIMIT) || 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down.' },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});
app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter, require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/cafes', require('./routes/cafeRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/volunteers', require('./routes/volunteerRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/discover', require('./routes/discoverRoutes'));
app.use('/api/resale', require('./routes/resaleRoutes'));
app.use('/api/loyalty', require('./routes/loyaltyRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/community', require('./routes/communityRoutes'));

app.use((req, res) => res.status(404).json({ message: 'API route not found.' }));
app.use((error, req, res, next) => {
  console.error('Unhandled server error:', error);
  res.status(500).json({ message: 'Internal server error.' });
});

const startServer = async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is missing from backend/.env');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to a random secret of at least 32 characters.');
  }
  if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_URL) {
    throw new Error('CLIENT_URL must be set in production (the frontend address, used for CORS).');
  }
  await connectDB();
  await seedDatabaseIfEmpty();

  const httpServer = http.createServer(app);
  const io = initSocket(httpServer);
  app.set('io', io);

  const port = process.env.PORT || 5000;
  httpServer.listen(port, () => console.log(`CraveKart API running on http://localhost:${port}`));
  return httpServer;
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  });
}

module.exports = app;