const express = require('express');
const router = express.Router();
const userController = require('../controller/userController');
const { protect } = require('../middleware/authMiddleware');

// POST /api/users/register
router.post('/register', userController.registerUser);

// POST /api/users/login
router.post('/login', userController.loginUser);

// GET /api/users - Get all users (NO AUTH REQUIRED - all can see)
router.get('/', userController.getAllUsers);

// GET /api/users/profile - Get current user profile
router.get('/profile', protect, userController.getProfile);

// PUT /api/users/profile - Update user profile (username and/or password)
router.put('/profile', protect, userController.updateUser);

module.exports = router;
