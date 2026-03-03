const express = require('express');
const router = express.Router({ mergeParams: true }); 
const taskController = require('../controller/taskController');
const { protect } = require('../middleware/authMiddleware');

// Base Path for this router is: /api/projects/:projectId/tasks

// POST /api/projects/:projectId/tasks
// Create Task - Requires authentication
router.post('/', protect, taskController.createTask);

// GET /api/projects/:projectId/tasks
// Get all Tasks for a Project - Requires authentication
router.get('/', protect, taskController.getTasksByProject);

// GET /api/projects/:projectId/tasks/:taskId
// Get a single Task by ID - Requires authentication
router.get('/:taskId', protect, taskController.getTasksByProject); 

// PUT /api/projects/:projectId/tasks/:taskId
// Update Task - Requires authentication
router.put('/:taskId', protect, taskController.updateTask);

// DELETE /api/projects/:projectId/tasks/:taskId
// Delete Task - Requires authentication
router.delete('/:taskId', protect, taskController.deleteTask);

module.exports = router;