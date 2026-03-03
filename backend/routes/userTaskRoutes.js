const express = require('express');
const router = express.Router();
const taskController = require('../controller/taskController');
const { protect } = require('../middleware/authMiddleware');

// GET /api/users/me/tasks - Get all tasks assigned to the logged-in user
router.get('/me/tasks', protect, taskController.getTasksByUser);

module.exports = router;

