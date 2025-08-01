const Email = require('../models/emailModel');
const Message = require('../models/messageModel');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const logger = require('../utils/logger');
const { generateRandomString } = require('../utils/helpers');

// Helper function to generate a random email address
const generateRandomEmail = () => {
  const username = generateRandomString(10).toLowerCase();
  const domains = ['maildrop.cc', 'temp-mail.io', 'tempmail.com', 'mailinator.com'];
  const domain = domains[Math.floor(Math.random() * domains.length)];
  return `${username}@${domain}`;
};

// @desc    Create a new temporary email
// @route   POST /api/emails
// @access  Public
exports.createEmail = catchAsync(async (req, res, next) => {
  // Generate a random email if none provided
  const emailAddress = req.body.address || generateRandomEmail();
  const password = req.body.password || generateRandomString(12);

  // Check if email already exists
  const existingEmail = await Email.findOne({ address: emailAddress });
  if (existingEmail) {
    return next(new AppError('Email already exists', 400));
  }

  // Create new email
  const newEmail = await Email.create({
    address: emailAddress,
    password: password,
  });

  // Don't send back the password
  newEmail.password = undefined;

  logger.info(`New email created: ${emailAddress}`);

  res.status(201).json({
    status: 'success',
    data: {
      email: newEmail,
    },
  });
});

// @desc    Get all emails (for admin purposes)
// @route   GET /api/emails
// @access  Private/Admin
exports.getAllEmails = catchAsync(async (req, res, next) => {
  const emails = await Email.find().select('-password -__v');

  res.status(200).json({
    status: 'success',
    results: emails.length,
    data: {
      emails,
    },
  });
});

// @desc    Get a single email
// @route   GET /api/emails/:id
// @access  Private
exports.getEmail = catchAsync(async (req, res, next) => {
  const email = await Email.findById(req.params.id).select('-password -__v');

  if (!email) {
    return next(new AppError('No email found with that ID', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      email,
    },
  });
});

// @desc    Update an email
// @route   PATCH /api/emails/:id
// @access  Private
exports.updateEmail = catchAsync(async (req, res, next) => {
  // 1) Filter out unwanted fields that are not allowed to be updated
  const filteredBody = {};
  const allowedFields = ['isActive', 'lastActivity'];
  
  Object.keys(req.body).forEach(el => {
    if (allowedFields.includes(el)) filteredBody[el] = req.body[el];
  });

  // 2) Update email document
  const updatedEmail = await Email.findByIdAndUpdate(
    req.params.id,
    filteredBody,
    {
      new: true,
      runValidators: true,
    }
  ).select('-password -__v');

  if (!updatedEmail) {
    return next(new AppError('No email found with that ID', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      email: updatedEmail,
    },
  });
});

// @desc    Delete an email
// @route   DELETE /api/emails/:id
// @access  Private
exports.deleteEmail = catchAsync(async (req, res, next) => {
  const email = await Email.findByIdAndDelete(req.params.id);

  if (!email) {
    return next(new AppError('No email found with that ID', 404));
  }

  // Also delete all messages associated with this email
  await Message.deleteMany({ email: req.params.id });

  logger.info(`Email deleted: ${email.address}`);

  res.status(204).json({
    status: 'success',
    data: null,
  });
});

// @desc    Get email statistics
// @route   GET /api/emails/stats
// @access  Private/Admin
exports.getEmailStats = catchAsync(async (req, res, next) => {
  const stats = await Email.aggregate([
    {
      $group: {
        _id: null,
        totalEmails: { $sum: 1 },
        activeEmails: {
          $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] },
        },
        avgMessagesPerEmail: { $avg: '$messageCount' },
        totalMessages: { $sum: '$messageCount' },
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

// @desc    Get messages for an email
// @route   GET /api/emails/:id/messages
// @access  Private
exports.getEmailMessages = catchAsync(async (req, res, next) => {
  // 1) Check if email exists
  const email = await Email.findById(req.params.id);
  if (!email) {
    return next(new AppError('No email found with that ID', 404));
  }

  // 2) Get messages for this email with pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const skip = (page - 1) * limit;

  const messages = await Message.find({ email: req.params.id })
    .sort('-receivedAt')
    .skip(skip)
    .limit(limit)
    .select('-__v -email');

  // 3) Get total count for pagination
  const total = await Message.countDocuments({ email: req.params.id });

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

// @desc    Check if an email exists
// @route   HEAD /api/emails/check/:address
// @access  Public
exports.checkEmailExists = catchAsync(async (req, res, next) => {
  const email = await Email.findOne({ address: req.params.address });
  
  if (!email) {
    return res.status(404).end();
  }
  
  return res.status(200).end();
});

// @desc    Validate email credentials
// @route   POST /api/emails/validate
// @access  Public
exports.validateEmailCredentials = catchAsync(async (req, res, next) => {
  const { address, password } = req.body;

  if (!address || !password) {
    return next(new AppError('Please provide email and password', 400));
  }

  const email = await Email.findOne({ address }).select('+password');

  if (!email || !(await email.correctPassword(password, email.password))) {
    return next(new AppError('Incorrect email or password', 401));
  }

  // Update last activity
  email.lastActivity = Date.now();
  await email.save({ validateBeforeSave: false });

  // Don't send back the password
  email.password = undefined;

  res.status(200).json({
    status: 'success',
    data: {
      email,
    },
  });
});