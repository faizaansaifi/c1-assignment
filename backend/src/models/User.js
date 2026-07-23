const mongoose = require('mongoose');
const { applyIdTransform } = require('../utils/toJSON');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [1, 'Name cannot be empty'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      enum: {
        values: ['Agent', 'Lead', 'Admin'],
        message: 'Role must be Agent, Lead, or Admin',
      },
    },
  },
  {
    timestamps: false,
    collection: 'users',
  }
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ name: 1 });

applyIdTransform(userSchema);

module.exports = mongoose.model('User', userSchema);
