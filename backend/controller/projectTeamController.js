const db = require('../config/db');
const { isProjectLead, isProjectMember } = require('../middleware/projectAuth');

// GET /api/projects/:projectId/team
// Returns team members for a project. Only visible to members (incl. lead).
exports.getProjectTeam = async (req, res) => {
	const projectId = req.params.projectId;
	const currentUserId = req.user?.UserID;
	try {
		if (!(await isProjectMember(currentUserId, projectId))) {
			return res.status(403).json({ message: 'Forbidden. Only team members can view team list.' });
		}
		const [rows] = await db.query(
			`SELECT u.UserID, u.Username, u.Email
       FROM project_team pt
       JOIN user u ON u.UserID = pt.UserID
       WHERE pt.ProjectID = ?
       ORDER BY u.Username ASC`,
			[projectId]
		);
		res.status(200).json(rows);
	} catch (err) {
		console.error('Error fetching project team:', err);
		res.status(500).json({ message: 'Failed to fetch project team', error: err.message });
	}
};

// PUT /api/projects/:projectId/team
// Replace team assignment with provided userId list. Lead-only.
exports.setProjectTeam = async (req, res) => {
	const projectId = req.params.projectId;
	const currentUserId = req.user?.UserID;
	const { userIds } = req.body; // expects array of user IDs

	if (!Array.isArray(userIds)) {
		return res.status(400).json({ message: 'userIds must be an array' });
	}
	try {
		if (!(await isProjectLead(currentUserId, projectId))) {
			return res.status(403).json({ message: 'Forbidden. Only the project lead can manage team members.' });
		}
		// Start transaction
		await db.query('START TRANSACTION');
		await db.query('DELETE FROM project_team WHERE ProjectID = ?', [projectId]);
		if (userIds.length > 0) {
			const values = userIds.map((uid) => [projectId, uid]);
			await db.query('INSERT INTO project_team (ProjectID, UserID) VALUES ?', [values]);
		}
		await db.query('COMMIT');
		res.status(200).json({ message: 'Project team updated', projectId, userIds });
	} catch (err) {
		await db.query('ROLLBACK');
		console.error('Error setting project team:', err);
		res.status(500).json({ message: 'Failed to update project team', error: err.message });
	}
};

// POST /api/projects/:projectId/team/add
// Add single member. Lead-only.
exports.addMember = async (req, res) => {
	const projectId = req.params.projectId;
	const currentUserId = req.user?.UserID;
	const { userId } = req.body;
	if (!userId) return res.status(400).json({ message: 'userId is required' });
	try {
		if (!(await isProjectLead(currentUserId, projectId))) {
			return res.status(403).json({ message: 'Forbidden. Only the project lead can manage team members.' });
		}
		await db.query('INSERT IGNORE INTO project_team (ProjectID, UserID) VALUES (?, ?)', [projectId, userId]);
		res.status(201).json({ message: 'Member added', projectId, userId });
	} catch (err) {
		console.error('Error adding member:', err);
		res.status(500).json({ message: 'Failed to add member', error: err.message });
	}
};

// DELETE /api/projects/:projectId/team/:userId
// Remove member. Lead-only.
exports.removeMember = async (req, res) => {
	const projectId = req.params.projectId;
	const currentUserId = req.user?.UserID;
	const userId = req.params.userId;
	try {
		if (!(await isProjectLead(currentUserId, projectId))) {
			return res.status(403).json({ message: 'Forbidden. Only the project lead can manage team members.' });
		}
		const [result] = await db.query('DELETE FROM project_team WHERE ProjectID = ? AND UserID = ?', [
			projectId,
			userId,
		]);
		if (result.affectedRows === 0) {
			return res.status(404).json({ message: 'Member not found in project' });
		}
		res.status(200).json({ message: 'Member removed', projectId, userId });
	} catch (err) {
		console.error('Error removing member:', err);
		res.status(500).json({ message: 'Failed to remove member', error: err.message });
	}
};