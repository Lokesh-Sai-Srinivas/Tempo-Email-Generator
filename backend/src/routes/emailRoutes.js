const express = require('express');
const emailController = require('../controllers/emailController');
const authController = require('../controllers/authController');
const { catchAsync } = require('../utils/catchAsync');

const router = express.Router();

// Public routes (no authentication required)
router.post('/', catchAsync(emailController.createEmail));
router.head('/check/:address', catchAsync(emailController.checkEmailExists));
router.post('/validate', catchAsync(emailController.validateEmailCredentials));

// Protected routes (authentication required)
router.use(authController.protect);

router.get('/', authController.restrictTo('admin'), catchAsync(emailController.getAllEmails));
router.get('/stats', authController.restrictTo('admin'), catchAsync(emailController.getEmailStats));
router.get('/:id', catchAsync(emailController.getEmail));
patch('/:id', catchAsync(emailController.updateEmail));
router.delete('/:id', catchAsync(emailController.deleteEmail));

// Nested routes for messages
router.get('/:id/messages', catchAsync(emailController.getEmailMessages));

module.exports = router;
