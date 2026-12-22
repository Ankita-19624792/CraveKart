const mongoose = require('mongoose');

const ALLOWED_ROOMS = ['iit-north-general', 'aryabhatta-hostel', 'exam-week-fuel'];

const communityMessageSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      index: true,
      enum: ALLOWED_ROOMS,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    author: {
      type: String,
      required: true,
      trim: true,
    },
    hostel: {
      type: String,
      default: 'Campus Hostel',
      trim: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

communityMessageSchema.index({ roomId: 1, createdAt: -1 });

const CommunityMessage = mongoose.model('CommunityMessage', communityMessageSchema);
CommunityMessage.ALLOWED_ROOMS = ALLOWED_ROOMS;

module.exports = CommunityMessage;
