const mongoose = require('mongoose');
const validator = require('validator');
const { v4: uuidv4 } = require('uuid');

const messageSchema = new mongoose.Schema(
  {
    email: {
      type: mongoose.Schema.ObjectId,
      ref: 'Email',
      required: [true, 'A message must belong to an email'],
    },
    messageId: {
      type: String,
      default: () => uuidv4(),
      unique: true,
    },
    from: {
      name: {
        type: String,
        trim: true,
      },
      address: {
        type: String,
        required: [true, 'A message must have a sender address'],
        trim: true,
        lowercase: true,
        validate: [validator.isEmail, 'Please provide a valid email address'],
      },
    },
    to: {
      type: String,
      required: [true, 'A message must have a recipient address'],
      trim: true,
      lowercase: true,
      validate: [validator.isEmail, 'Please provide a valid email address'],
    },
    subject: {
      type: String,
      trim: true,
      default: '(No subject)',
    },
    text: {
      type: String,
      trim: true,
    },
    html: {
      type: String,
      trim: true,
    },
    textAsHtml: {
      type: String,
      trim: true,
    },
    headers: {
      type: Map,
      of: String,
    },
    attachments: [
      {
        filename: String,
        contentType: String,
        contentDisposition: String,
        size: Number,
        content: {
          type: Buffer,
          select: false,
        },
      },
    ],
    isRead: {
      type: Boolean,
      default: false,
    },
    receivedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(+new Date() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      index: { expires: 0 }, // TTL index
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
messageSchema.index({ email: 1, receivedAt: -1 });
messageSchema.index({ messageId: 1 }, { unique: true });
messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Document middleware
messageSchema.pre('save', function (next) {
  // If no HTML content but text is available, create a simple HTML version
  if (!this.html && this.text) {
    this.textAsHtml = this.text
      .split('\n')
      .map((paragraph) => `<p>${paragraph}</p>`)
      .join('');
  } else if (!this.textAsHtml && this.html) {
    // If no textAsHtml but HTML is available, create a text version
    this.text = this.html.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
    this.textAsHtml = this.html;
  }
  next();
});

// Query middleware
messageSchema.pre(/^find/, function (next) {
  this.sort('-receivedAt');
  next();
});

// Static method to get message stats
messageSchema.statics.calcMessageStats = async function (emailId) {
  const stats = await this.aggregate([
    {
      $match: { email: emailId },
    },
    {
      $group: {
        _id: '$email',
        nMessages: { $sum: 1 },
        lastMessage: { $max: '$receivedAt' },
      },
    },
  ]);

  if (stats.length > 0) {
    await this.model('Email').findByIdAndUpdate(emailId, {
      messageCount: stats[0].nMessages,
      lastActivity: stats[0].lastMessage,
    });
  }
};

// Update email stats after saving a message
messageSchema.post('save', function () {
  this.constructor.calcMessageStats(this.email);
});

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;
