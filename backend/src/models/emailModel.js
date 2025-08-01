const mongoose = require('mongoose');
const validator = require('validator');
const crypto = require('crypto');
const logger = require('../utils/logger');

const emailSchema = new mongoose.Schema(
  {
    address: {
      type: String,
      required: [true, 'An email must have an address'],
      unique: true,
      trim: true,
      lowercase: true,
      validate: [validator.isEmail, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'An email must have a password'],
      minlength: [8, 'A password must have at least 8 characters'],
      select: false,
    },
    isActive: {
      type: Boolean,
      default: true,
      select: false,
    },
    createdAt: {
      type: Date,
      default: Date.now(),
      select: false,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(+new Date() + 24 * 60 * 60 * 1000), // 24 hours from now
      index: { expires: 0 }, // TTL index
    },
    lastActivity: {
      type: Date,
      default: Date.now(),
    },
    messageCount: {
      type: Number,
      default: 0,
    },
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
emailSchema.index({ address: 1 }, { unique: true });
emailSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Document middleware
emailSchema.pre('save', async function (next) {
  // Only run this function if password was modified
  if (!this.isModified('password')) return next();

  try {
    // Hash the password with cost of 12
    this.password = await crypto
      .createHash('sha256')
      .update(this.password)
      .digest('hex');
    next();
  } catch (err) {
    logger.error(`Error hashing password: ${err}`);
    next(err);
  }
});

// Query middleware
emailSchema.pre(/^find/, function (next) {
  // this points to the current query
  this.find({ isActive: { $ne: false } });
  this.select('-__v');
  next();
});

// Virtual populate
emailSchema.virtual('messages', {
  ref: 'Message',
  foreignField: 'email',
  localField: '_id',
});

// Instance method to verify password
emailSchema.methods.correctPassword = async function (
  candidatePassword,
  userPassword
) {
  const hashedCandidate = crypto
    .createHash('sha256')
    .update(candidatePassword)
    .digest('hex');
  return hashedCandidate === userPassword;
};

const Email = mongoose.model('Email', emailSchema);

module.exports = Email;
