const express = require('express');
const router = express.Router();
// 🛑 FIX: Import 'protect' middleware to resolve the TypeError crash 🛑
const { protect, authenticateToken } = require('../middleware/authMiddleware'); 
const teamController = require('../controller/teamController');

router.get('/', protect, teamController.getAllTeamMembers);

module.exports = router;