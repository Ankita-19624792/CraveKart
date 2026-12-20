const crypto = require('crypto');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Cafe = require('../models/Cafe');
const User = require('../models/User');
const HybeTransaction = require('../models/HybeTransaction');
const { getIO } = require('../socket');

const isSafeImageUrl = (raw) => {
  const val = String(raw || '').trim();
  if (!val) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(val)) {
    return val.length <= 2_000_000;
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const formatReviewPublic = (doc) => {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.helpfulBy;
  return obj;
};

const listReviews = async (req, res) => {
  try {
    const reviews = await Review.find({}).sort({ createdAt: -1 });
    return res.json({ reviews: reviews.map(formatReviewPublic) });
  } catch (error) {
    console.error('List reviews error:', error);
    return res.status(500).json({ message: 'Could not load reviews.' });
  }
};

const createReview = async (req, res) => {
  let claimedOrderId = '';
  try {
    const { orderId, cafeId, author, hostel, foodRating, deliveryRating, text, photoUrl } = req.body;
    const cleanOrderId = String(orderId || '').trim();
    const trimmedPhoto = String(photoUrl || '').trim();

    if (trimmedPhoto && !isSafeImageUrl(trimmedPhoto)) {
      return res.status(400).json({
        message: 'Photo URL must be a valid https:// URL or base64 image data URL.',
      });
    }

    const hasVerifiedPhoto = Boolean(trimmedPhoto && isSafeImageUrl(trimmedPhoto));
    let bonus = 0;

    // Points require a valid delivered order owned by the student and atomically claiming reviewed: false -> true
    if (cleanOrderId) {
      const claimed = await Order.findOneAndUpdate(
        { id: cleanOrderId, studentId: req.user.id, status: 'delivered', reviewed: false },
        { $set: { reviewed: true } },
        { returnDocument: 'after' }
      );
      if (!claimed) {
        const existingOrder = await Order.findOne({ id: cleanOrderId }).select('studentId status reviewed');
        if (!existingOrder) {
          return res.status(404).json({ message: 'Order not found.' });
        }
        if (existingOrder.studentId !== req.user.id) {
          return res.status(403).json({ message: 'You can only review your own orders.' });
        }
        if (existingOrder.status !== 'delivered') {
          return res.status(400).json({ message: 'Only delivered orders can be reviewed.' });
        }
        return res.status(409).json({ message: 'You have already reviewed this order.' });
      }
      claimedOrderId = cleanOrderId;
      bonus = hasVerifiedPhoto ? 25 : 10;
    }

    const review = await Review.create({
      id: `rev-${crypto.randomBytes(6).toString('hex')}`,
      cafeId,
      orderId: cleanOrderId,
      studentId: req.user.id,
      author: author || req.user.name || 'Student',
      hostel: hostel || 'Campus Hostel',
      foodRating: Number(foodRating || 5),
      deliveryRating: Number(deliveryRating || 5),
      text: text || '',
      photoUrl: hasVerifiedPhoto ? trimmedPhoto : '',
      verificationStatus: hasVerifiedPhoto ? 'verified' : 'unverified',
      helpfulCount: 0,
      helpfulBy: [],
    });

    let updatedUser = null;
    if (bonus > 0) {
      updatedUser = await User.findByIdAndUpdate(
        req.user.id,
        { $inc: { hybePoints: bonus } },
        { returnDocument: 'after' }
      ).select('hybePoints completedOrdersCount');

      await HybeTransaction.create({
        userId: req.user.id,
        title: hasVerifiedPhoto ? 'Verified Photo Review Bonus' : 'Order Review Bonus',
        points: bonus,
        type: 'earned',
        orderId: cleanOrderId,
      });

      const io = getIO();
      if (io && updatedUser) {
        io.to(`user_${req.user.id}`).emit('loyalty:rewarded', {
          orderId: cleanOrderId,
          pointsEarned: bonus,
          totalHybePoints: updatedUser.hybePoints,
          completedOrdersCount: updatedUser.completedOrdersCount || 0,
        });
      }
    }

    return res.status(201).json({
      message: 'Review submitted.',
      review: formatReviewPublic(review),
      bonus,
      ...(updatedUser ? { totalHybePoints: updatedUser.hybePoints } : {}),
    });
  } catch (error) {
    if (claimedOrderId) {
      await Order.findOneAndUpdate({ id: claimedOrderId }, { $set: { reviewed: false } }).catch(() => {});
    }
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

    const existing = await Review.findOne({ id: reviewId });
    if (!existing) return res.status(404).json({ message: 'Review not found.' });

    if (req.user.role === 'cafe_owner') {
      const conditions = [{ slugId: existing.cafeId }];
      if (/^[0-9a-fA-F]{24}$/.test(existing.cafeId)) {
        conditions.push({ _id: existing.cafeId });
      }
      const ownedCafe = await Cafe.findOne({ owner: req.user.id, $or: conditions }).select('_id');
      if (!ownedCafe) {
        return res.status(403).json({ message: 'You are not authorized to reply to reviews for this cafe.' });
      }
    }

    const review = await Review.findOneAndUpdate(
      { id: reviewId },
      { $set: { ownerReply: replyText.trim(), ownerReplyAt: new Date() } },
      { returnDocument: 'after' }
    );
    return res.json({ message: 'Reply posted.', review: formatReviewPublic(review) });
  } catch (error) {
    console.error('Reply review error:', error);
    return res.status(400).json({ message: 'Could not post reply.' });
  }
};

const markHelpful = async (req, res) => {
  try {
    const review = await Review.findOneAndUpdate(
      { id: req.params.reviewId, helpfulBy: { $ne: req.user.id } },
      { $inc: { helpfulCount: 1 }, $addToSet: { helpfulBy: req.user.id } },
      { returnDocument: 'after' }
    );
    if (!review) {
      const exists = await Review.exists({ id: req.params.reviewId });
      if (!exists) return res.status(404).json({ message: 'Review not found.' });
      return res.status(409).json({ message: 'You have already marked this review helpful.' });
    }
    return res.json({ review: formatReviewPublic(review) });
  } catch (error) {
    console.error('Helpful review error:', error);
    return res.status(400).json({ message: 'Could not update review.' });
  }
};

module.exports = { listReviews, createReview, replyToReview, markHelpful };
