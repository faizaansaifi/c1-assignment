const mongoose = require('mongoose');
const { applyIdTransform } = require('../utils/toJSON');

const commentSchema = new mongoose.Schema(
  {
    ticketId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: [true, 'ticketId is required'],
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      minlength: [1, 'Message cannot be empty'],
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'createdBy is required'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'comments',
  }
);

commentSchema.index({ ticketId: 1, createdAt: 1 });
commentSchema.index({ createdBy: 1 });

applyIdTransform(commentSchema);

module.exports = mongoose.model('Comment', commentSchema);
