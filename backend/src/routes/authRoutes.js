const express = require('express');
const authController = require('../controllers/authController');
const { catchAsync } = require('../utils/catchAsync');

const router = express.Router();

// Public routes
router.post('/login', catchAsync(authController.login));

// Protected routes (authentication required)
router.use(authController.protect);

router.get('/logout', catchAsync(authController.logout));
router.patch('/update-password', catchAsync(authController.updatePassword));

module.exports = router;
