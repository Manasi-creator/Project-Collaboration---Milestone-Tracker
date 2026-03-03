const express = require('express');
const router = express.Router();
const milestoneController = require('../controller/milestoneController');
const { protect } = require('../middleware/authMiddleware');

// GET /api/milestones - Get all milestones across all projects
router.get('/', protect, milestoneController.getAllMilestones);

module.exports = router;

