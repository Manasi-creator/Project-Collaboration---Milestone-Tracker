const express = require('express');
// mergeParams: true is essential to access :projectId from the parent router
const router = express.Router({ mergeParams: true }); 
const milestoneController = require('../controller/milestoneController');
const { protect } = require('../middleware/authMiddleware'); // Secure all routes

// Base Path for this router is: /api/projects/:projectId/milestones

// POST /api/projects/:projectId/milestones
router.post('/', protect, milestoneController.createMilestone);

// GET /api/projects/:projectId/milestones
router.get('/', protect, milestoneController.getMilestonesByProject);

// PUT /api/projects/:projectId/milestones/:milestoneId
router.put('/:milestoneId', protect, milestoneController.updateMilestone);

// DELETE /api/projects/:projectId/milestones/:milestoneId
router.delete('/:milestoneId', protect, milestoneController.deleteMilestone);

module.exports = router;