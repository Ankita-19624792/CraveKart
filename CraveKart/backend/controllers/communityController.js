const CommunityMessage = require('../models/CommunityMessage');
const User = require('../models/User');
const { getIO } = require('../socket');

const ALLOWED_ROOMS = CommunityMessage.ALLOWED_ROOMS;

const formatMessage = (doc) => ({
  id: doc._id.toString(),
  roomId: doc.roomId,
  userId: doc.userId.toString(),
  author: doc.author,
  hostel: doc.hostel || 'Campus Hostel',
  text: doc.text,
  createdAt: doc.createdAt,
});

const listRoomMessages = async (req, res) => {
  try {
    const roomId = String(req.params.roomId || '').trim();
    if (!ALLOWED_ROOMS.includes(roomId)) {
      return res.status(400).json({ message: 'Invalid community room ID.' });
    }

    const parsedLimit = parseInt(req.query.limit, 10);
    const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 50;

    const latestDesc = await CommunityMessage.find({ roomId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const orderedAsc = latestDesc.reverse().map(formatMessage);
    return res.json({ messages: orderedAsc });
  } catch (error) {
    console.error('List community messages error:', error);
    return res.status(500).json({ message: 'Could not load community messages.' });
  }
};

const postRoomMessage = async (req, res) => {
  try {
    const roomId = String(req.params.roomId || '').trim();
    if (!ALLOWED_ROOMS.includes(roomId)) {
      return res.status(400).json({ message: 'Invalid community room ID.' });
    }

    const rawText = req.body?.text;
    if (typeof rawText !== 'string') {
      return res.status(400).json({ message: 'Message text must be a non-empty string.' });
    }
    const cleanText = rawText.trim();
    if (cleanText.length < 1 || cleanText.length > 500) {
      return res.status(400).json({
        message: 'Message text must be between 1 and 500 characters.',
      });
    }

    const user = await User.findById(req.user.id).select('_id name hostel');
    if (!user) {
      return res.status(404).json({ message: 'Authenticated user account not found.' });
    }

    const created = await CommunityMessage.create({
      roomId,
      userId: user._id,
      author: user.name,
      hostel: user.hostel?.trim() || 'Campus Hostel',
      text: cleanText,
    });

    const formatted = formatMessage(created);
    const io = getIO();
    if (io) {
      io.to(`community_${roomId}`).emit('community:message', { message: formatted });
    }

    return res.status(201).json({ message: formatted });
  } catch (error) {
    console.error('Post community message error:', error);
    return res.status(400).json({ message: 'Could not send message.' });
  }
};

module.exports = {
  listRoomMessages,
  postRoomMessage,
};
