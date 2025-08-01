const Message = require('../models/messageModel');
const Email = require('../models/emailModel');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const logger = require('../utils/logger');
const { getPaginationParams } = require('../utils/helpers');

// @desc    Get all messages (for admin purposes)
// @route   GET /api/messages
// @access  Private/Admin
exports.getAllMessages = catchAsync(async (req, res, next) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  
  // Build the query
  const query = {};
  
  // Filter by email if provided
  if (req.query.email) {
    const email = await Email.findOne({ address: req.query.email });
    if (email) {
      query.email = email._id;
    }
  }
  
  // Execute query with pagination
  const [messages, total] = await Promise.all([
    Message.find(query)
      .sort('-receivedAt')
      .skip(skip)
      .limit(limit)
      .select('-__v -email')
      .populate('email', 'address -_id'),
    Message.countDocuments(query)
  ]);
  
  res.status(200).json({
    status: 'success',
    results: messages.length,
    data: {
      messages,
    },
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    },
  });
});

// @desc    Get a single message
// @route   GET /api/messages/:id
// @access  Private
exports.getMessage = catchAsync(async (req, res, next) => {
  const message = await Message.findById(req.params.id)
    .select('-__v')
    .populate('email', 'address -_id');
  
  if (!message) {
    return next(new AppError('No message found with that ID', 404));
  }
  
  // Mark as read if not already
  if (!message.isRead) {
    message.isRead = true;
    await message.save({ validateBeforeSave: false });
  }
  
  res.status(200).json({
    status: 'success',
    data: {
      message,
    },
  });
});

// @desc    Delete a message
// @route   DELETE /api/messages/:id
// @access  Private
exports.deleteMessage = catchAsync(async (req, res, next) => {
  const message = await Message.findByIdAndDelete(req.params.id);
  
  if (!message) {
    return next(new AppError('No message found with that ID', 404));
  }
  
  logger.info(`Message deleted: ${message._id}`);
  
  res.status(204).json({
    status: 'success',
    data: null,
  });
});

// @desc    Receive a new message (webhook)
// @route   POST /api/messages
// @access  Public
exports.receiveMessage = catchAsync(async (req, res, next) => {
  const { from, to, subject, text, html, headers } = req.body;
  
  if (!to || !from) {
    return next(new AppError('Missing required fields', 400));
  }
  
  // Find the email address
  const email = await Email.findOne({ address: to.toLowerCase() });
  
  if (!email) {
    return next(new AppError('Email address not found', 404));
  }
  
  // Parse the from field
  let fromName = '';
  let fromAddress = from;
  
  // Handle "Name <email@example.com>" format
  const fromMatch = from.match(/([^<]+)?\s*<([^>]+)>/);
  if (fromMatch) {
    fromName = (fromMatch[1] || '').trim().replace(/["']/g, '');
    fromAddress = fromMatch[2].trim();
  }
  
  // Create the message
  const newMessage = await Message.create({
    email: email._id,
    from: {
      name: fromName,
      address: fromAddress,
    },
    to: email.address,
    subject: subject || '(No subject)',
    text: text || '',
    html: html || '',
    headers: headers || {},
  });
  
  // Update email's last activity
  email.lastActivity = new Date();
  await email.save({ validateBeforeSave: false });
  
  logger.info(`New message received for ${email.address} from ${fromAddress}`);
  
  // In a real app, you might want to emit a WebSocket event here
  // to notify the client of the new message
  
  res.status(201).json({
    status: 'success',
    data: {
      message: newMessage,
    },
  });
});

// @desc    Search messages
// @route   GET /api/messages/search
// @access  Private
exports.searchMessages = catchAsync(async (req, res, next) => {
  const { query } = req.query;
  
  if (!query) {
    return next(new AppError('Please provide a search query', 400));
  }
  
  const { page, limit, skip } = getPaginationParams(req.query);
  
  // Build the search query
  const searchQuery = {
    $or: [
      { subject: { $regex: query, $options: 'i' } },
      { 'from.name': { $regex: query, $options: 'i' } },
      { 'from.address': { $regex: query, $options: 'i' } },
      { text: { $regex: query, $options: 'i' } },
    ],
  };
  
  // Filter by email if provided
  if (req.query.email) {
    const email = await Email.findOne({ address: req.query.email });
    if (email) {
      searchQuery.email = email._id;
    }
  }
  
  // Execute search with pagination
  const [messages, total] = await Promise.all([
    Message.find(searchQuery)
      .sort('-receivedAt')
      .skip(skip)
      .limit(limit)
      .select('-__v -email')
      .populate('email', 'address -_id'),
    Message.countDocuments(searchQuery)
  ]);
  
  res.status(200).json({
    status: 'success',
    results: messages.length,
    data: {
      messages,
    },
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    },
  });
});

// @desc    Get message statistics
// @route   GET /api/messages/stats
// @access  Private/Admin
exports.getMessageStats = catchAsync(async (req, res, next) => {
  const stats = await Message.aggregate([
    {
      $group: {
        _id: null,
        totalMessages: { $sum: 1 },
        unreadMessages: {
          $sum: { $cond: [{ $eq: ['$isRead', false] }, 1, 0] },
        },
        avgMessageSize: { $avg: { $strLenCP: { $ifNull: ['$text', ''] } } },
        messagesByDay: {
          $push: {
            $dateToString: { format: '%Y-%m-%d', date: '$receivedAt' },
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        totalMessages: 1,
        unreadMessages: 1,
        avgMessageSize: { $round: ['$avgMessageSize', 2] },
        messagesByDay: {
          $reduce: {
            input: '$messagesByDay',
            initialValue: [],
            in: {
              $cond: {
                if: { $in: ['$$this', '$$value'] },
                then: '$$value',
                else: { $concatArrays: ['$$value', ['$$this']] },
              },
            },
          },
        },
      },
    },
  ]);
  
  res.status(200).json({
    status: 'success',
    data: {
      stats: stats[0] || {},
    },
  });
});

// @desc    Mark message as read
// @route   PATCH /api/messages/:id/read
// @access  Private
exports.markAsRead = catchAsync(async (req, res, next) => {
  const message = await Message.findByIdAndUpdate(
    req.params.id,
    { isRead: true },
    { new: true, runValidators: true }
  );
  
  if (!message) {
    return next(new AppError('No message found with that ID', 404));
  }
  
  res.status(200).json({
    status: 'success',
    data: {
      message,
    },
  });
});

// @desc    Mark message as unread
// @route   PATCH /api/messages/:id/unread
// @access  Private
exports.markAsUnread = catchAsync(async (req, res, next) => {
  const message = await Message.findByIdAndUpdate(
    req.params.id,
    { isRead: false },
    { new: true, runValidators: true }
  );
  
  if (!message) {
    return next(new AppError('No message found with that ID', 404));
  }
  
  res.status(200).json({
    status: 'success',
    data: {
      message,
    },
  });
});
