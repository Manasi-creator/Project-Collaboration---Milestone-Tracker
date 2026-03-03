const express = require('express');
const router = express.Router({ mergeParams: true });
const { protect } = require('../middleware/authMiddleware');
const { requireProjectLead, requireProjectMember } = require('../middleware/projectAuth');
const controller = require('../controller/projectTeamController');

// GET team members (members only)
router.get('/', protect, requireProjectMember, controller.getProjectTeam);

// Replace team (lead only)
router.put('/', protect, requireProjectLead, controller.setProjectTeam);

// Add member (lead only)
router.post('/add', protect, requireProjectLead, controller.addMember);

// Remove member (lead only)
router.delete('/:userId', protect, requireProjectLead, controller.removeMember);

module.exports = router;


