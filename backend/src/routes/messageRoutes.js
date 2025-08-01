const express = require('express');
const messageController = require('../controllers/messageController');
const authController = require('../controllers/authController');
const { catchAsync } = require('../utils/catchAsync');

const router = express.Router();

// Public route for receiving messages (webhook)
router.post('/', catchAsync(messageController.receiveMessage));

// Protected routes (authentication required)
router.use(authController.protect);

// Message CRUD operations
router.get('/', catchAsync(messageController.getAllMessages));
router.get('/search', catchAsync(messageController.searchMessages));
router.get('/stats', authController.restrictTo('admin'), catchAsync(messageController.getMessageStats));
router.get('/:id', catchAsync(messageController.getMessage));
router.delete('/:id', catchAsync(messageController.deleteMessage));

// Message status updates
router.patch('/:id/read', catchAsync(messageController.markAsRead));
router.patch('/:id/unread', catchAsync(messageController.markAsUnread));

module.exports = router;
