const Review = require('../models/Review');
const Order = require('../models/Order');
const User = require('../models/User');
const HybeTransaction = require('../models/HybeTransaction');
const { getIO } = require('../socket');

const listReviews = async (req, res) => {
  try {
    const reviews = await Review.find({}).sort({ createdAt: -1 });
    return res.json({ reviews });
  } catch (error) {
    console.error('List reviews error:', error);
    return res.status(500).json({ message: 'Could not load reviews.' });
  }
};

const createReview = async (req, res) => {
  try {
    const { orderId, cafeId, author, hostel, foodRating, deliveryRating, text, photoUrl } = req.body;
    const cleanOrderId = String(orderId || '').trim();

    if (cleanOrderId) {
      const order = await Order.findOne({ id: cleanOrderId });
      if (!order) {
        return res.status(404).json({ message: 'Order not found.' });
      }
      if (order.studentId !== req.user.id) {
        return res.status(403).json({ message: 'You can only review your own orders.' });
      }
      if (order.reviewed) {
        return res.status(409).json({ message: 'You have already reviewed this order.' });
      }
    }

    const hasPhoto = Boolean(photoUrl && String(photoUrl).trim());
    const bonus = hasPhoto ? 25 : 10;

    const review = await Review.create({
      id: `rev-${Date.now()}`,
      cafeId,
      orderId: cleanOrderId,
      studentId: req.user.id,
      author: author || req.user.name || 'Student',
      hostel: hostel || 'Campus Hostel',
      foodRating: Number(foodRating || 5),
      deliveryRating: Number(deliveryRating || 5),
      text: text || '',
      photoUrl: photoUrl || '',
      verificationStatus: hasPhoto ? 'verified' : 'unverified',
      helpfulCount: 0,
    });

    if (cleanOrderId) {
      await Order.findOneAndUpdate({ id: cleanOrderId }, { $set: { reviewed: true } }).catch(() => {});
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { $inc: { hybePoints: bonus } },
      { returnDocument: 'after' }
    ).select('hybePoints completedOrdersCount');

    await HybeTransaction.create({
      userId: req.user.id,
      title: hasPhoto ? 'Verified Photo Review Bonus' : 'Order Review Bonus',
      points: bonus,
      type: 'earned',
      orderId: cleanOrderId,
    });

    const io = getIO();
    if (io && updatedUser) {
      io.to(`user_${req.user.id}`).emit('loyalty:rewarded', {
        orderId: cleanOrderId || review.id,
        pointsEarned: bonus,
        totalHybePoints: updatedUser.hybePoints,
        completedOrdersCount: updatedUser.completedOrdersCount || 0,
      });
    }

    return res.status(201).json({
      message: 'Review submitted.',
      review,
      bonus,
      totalHybePoints: updatedUser?.hybePoints,
    });
  } catch (error) {
    console.error('Create review error:', error);
    return res.status(400).json({ message: 'Could not submit review.' });
  }
};

const replyToReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { replyText } = req.body;
    if (!replyText?.trim()) {
      return res.status(400).json({ message: 'Reply text is required.' });
    }
    const review = await Review.findOneAndUpdate(
      { id: reviewId },
      { $set: { ownerReply: replyText.trim(), ownerReplyAt: new Date() } },
      { returnDocument: 'after' }
    );
    if (!review) return res.status(404).json({ message: 'Review not found.' });
    return res.json({ message: 'Reply posted.', review });
  } catch (error) {
    console.error('Reply review error:', error);
    return res.status(400).json({ message: 'Could not post reply.' });
  }
};

const markHelpful = async (req, res) => {
  try {
    const review = await Review.findOneAndUpdate(
      { id: req.params.reviewId },
      { $inc: { helpfulCount: 1 } },
      { returnDocument: 'after' }
    );
    if (!review) return res.status(404).json({ message: 'Review not found.' });
    return res.json({ review });
  } catch (error) {
    console.error('Helpful review error:', error);
    return res.status(400).json({ message: 'Could not update review.' });
  }
};

module.exports = { listReviews, createReview, replyToReview, markHelpful };
