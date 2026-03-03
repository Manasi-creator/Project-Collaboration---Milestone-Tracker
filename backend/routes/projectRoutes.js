const express = require('express');
const router = express.Router();
const projectController = require('../controller/projectController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const { requireProjectMember, requireProjectLead } = require('../middleware/projectAuth');

// ======================================================================
// Base Path for this router is: /api/projects
// ======================================================================

// POST /api/projects
// Route to create a new project - MUST be authenticated
router.post('/', protect, projectController.createProject);

// GET /api/projects
// Route to fetch all existing projects - MUST be authenticated
router.get('/', protect, projectController.getProjects);

// ============================================================
// ⚠️ CRITICAL: Specific routes MUST come BEFORE :id route
// ============================================================

// GET /api/projects/leads
// Returns list of eligible users to act as project leads
router.get('/leads', protect, projectController.getProjectLeads);

// GET /api/projects/:id (MUST BE LAST in GET routes)
router.get('/:id', protect, requireProjectMember, projectController.getProjectById);

// PUT /api/projects/:id
// Route to update an existing project by ID
router.put('/:id', protect, requireProjectLead, projectController.updateProject);

// DELETE /api/projects/:id
// Route to delete an existing project by ID - ADMIN ONLY
router.delete('/:id', protect, projectController.deleteProject);

// Export the router to be used by the main server.js file
module.exports = router;