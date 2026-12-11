const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required. Please provide a Bearer token.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) return res.status(401).json({ message: 'Authentication token is missing.' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('_id name email role');
    if (!user) return res.status(401).json({ message: 'The account for this token no longer exists.' });

    req.user = { id: user._id.toString(), userId: user._id.toString(), name: user.name, email: user.email, role: user.role };
    next();
  } catch (error) {
    return res.status(401).json({ message: error.name === 'TokenExpiredError' ? 'Session expired. Please log in again.' : 'Invalid authentication token.' });
  }
};

module.exports = authMiddleware;
