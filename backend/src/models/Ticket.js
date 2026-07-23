const mongoose = require('mongoose');
const { applyIdTransform } = require('../utils/toJSON');

const STATUS_ENUM = ['Open', 'In Progress', 'Resolved', 'Closed', 'Cancelled'];
const PRIORITY_ENUM = ['Low', 'Medium', 'High'];

const ticketSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [1, 'Title cannot be empty'],
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [1, 'Description cannot be empty'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    priority: {
      type: String,
      required: [true, 'Priority is required'],
      enum: {
        values: PRIORITY_ENUM,
        message: 'Priority must be Low, Medium, or High',
      },
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: STATUS_ENUM,
        message: 'Invalid ticket status',
      },
      default: 'Open',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'createdBy is required'],
    },
  },
  {
    timestamps: true,
    collection: 'tickets',
  }
);

ticketSchema.index({ status: 1 });
ticketSchema.index({ title: 'text', description: 'text' });
ticketSchema.index({ createdBy: 1 });
ticketSchema.index({ assignedTo: 1 }, { sparse: true });
ticketSchema.index({ createdAt: -1 });

applyIdTransform(ticketSchema);

module.exports = mongoose.model('Ticket', ticketSchema);
module.exports.STATUS_ENUM = STATUS_ENUM;
module.exports.PRIORITY_ENUM = PRIORITY_ENUM;
