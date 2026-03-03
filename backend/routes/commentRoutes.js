const express = require('express');
// mergeParams: true is essential to access :projectId and :taskId
const router = express.Router({ mergeParams: true }); 
const commentController = require('../controller/commentController');
const { protect } = require('../middleware/authMiddleware'); // Secure all routes

// Base Path for this router is: /api/projects/:projectId/tasks/:taskId/comments

// POST /api/projects/:projectId/tasks/:taskId/comments (Create)
router.post('/', protect, commentController.createComment);

// GET /api/projects/:projectId/tasks/:taskId/comments (Read All)
router.get('/', protect, commentController.getCommentByTask);

// PUT /api/projects/:projectId/tasks/:taskId/comments/:commentId (Update)
router.put('/:commentId', protect, commentController.updateComment);

// DELETE /api/projects/:projectId/tasks/:taskId/comments/:commentId (Delete)
router.delete('/:commentId', protect, commentController.deleteComment);

module.exports = router;