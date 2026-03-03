const express = require('express');
const router = express.Router({ mergeParams: true }); 
const attachmentController = require('../controller/attachmentController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware'); // Import multer middleware

// Base Path: /api/projects/:projectId/tasks/:taskId/attachments

// 1. Upload new attachment (Requires protect and multer middleware)
// 'file' must match the fieldname in the frontend form
router.post('/', protect, upload.single('file'), attachmentController.uploadAttachment);

// 2. Get all attachments for a task
router.get('/', protect, attachmentController.getAttachmentsByTask);

// 3. Download a specific attachment
router.get('/:attachmentId/download', protect, attachmentController.downloadAttachment);

// 4. Delete a specific attachment
router.delete('/:attachmentId', protect, attachmentController.deleteAttachment);

module.exports = router;