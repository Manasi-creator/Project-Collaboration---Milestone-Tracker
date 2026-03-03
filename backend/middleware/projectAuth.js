const db = require('../config/db');

// Returns boolean: whether the given user is the lead of the project
async function isProjectLead(userId, projectId) {
	try {
		const [rows] = await db.query(
			'SELECT 1 FROM project WHERE ProjectID = ? AND ProjectLeadID = ? LIMIT 1',
			[projectId, userId]
		);
		return rows.length > 0;
	} catch (err) {
		return false;
	}
}

// Returns boolean: whether the given user is a member of the project (lead counts as member)
async function isProjectMember(userId, projectId) {
	try {
		// Lead is implicitly a member
		const lead = await isProjectLead(userId, projectId);
		if (lead) return true;
		const [rows] = await db.query(
			'SELECT 1 FROM project_team WHERE ProjectID = ? AND UserID = ? LIMIT 1',
			[projectId, userId]
		);
		return rows.length > 0;
	} catch (err) {
		return false;
	}
}

// Middleware: require the requester to be the project lead
async function requireProjectLead(req, res, next) {
	const currentUserId = req.user?.UserID;
	const projectId = req.params.projectId || req.params.id;
	if (!currentUserId) {
		return res.status(401).json({ message: 'Unauthorized' });
	}
	if (!projectId) {
		return res.status(400).json({ message: 'Project ID is required' });
	}
	if (await isProjectLead(currentUserId, projectId)) {
		return next();
	}
	return res.status(403).json({ message: 'Forbidden. Only the Project Lead can perform this action.' });
}

// Middleware: require the requester to be a project member (lead allowed)
async function requireProjectMember(req, res, next) {
	const currentUserId = req.user?.UserID;
	const projectId = req.params.projectId || req.params.id;
	if (!currentUserId) {
		return res.status(401).json({ message: 'Unauthorized' });
	}
	if (!projectId) {
		return res.status(400).json({ message: 'Project ID is required' });
	}
	if (await isProjectMember(currentUserId, projectId)) {
		return next();
	}
	return res.status(403).json({ message: 'Forbidden. Only team members can access this project.' });
}

module.exports = {
	isProjectLead,
	isProjectMember,
	requireProjectLead,
	requireProjectMember,
};


