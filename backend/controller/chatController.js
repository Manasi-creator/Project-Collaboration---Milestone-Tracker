const db = require('../config/db');
const { isProjectMember, isProjectLead } = require('../middleware/projectAuth');

// GET /api/projects/:projectId/chat
exports.listMessages = async (req, res) => {
	const projectId = req.params.projectId;
	const currentUserId = req.user?.UserID;
	try {
		if (!(await isProjectMember(currentUserId, projectId))) {
			return res.status(403).json({ message: 'Forbidden. Team members only.' });
		}
		const [rows] = await db.query(
			`SELECT c.MessageID, c.ProjectID, c.UserID, u.Username, c.message, c.CreatedAt, c.UpdatedAt
		   FROM project_chat c
		   JOIN user u ON u.UserID = c.UserID
		   WHERE c.ProjectID = ?
		   ORDER BY c.MessageID ASC`,
			[projectId]
		);
		res.status(200).json(rows);
	} catch (err) {
		console.error('Error listing chat messages:', err);
		res.status(500).json({ message: 'Failed to list messages', error: err.message });
	}
};

// POST /api/projects/:projectId/chat
exports.createMessage = async (req, res) => {
	const projectId = req.params.projectId;
	const currentUserId = req.user?.UserID;
	const { content } = req.body;
	if (!content || typeof content !== 'string' || content.trim().length === 0) {
		return res.status(400).json({ message: 'content is required' });
	}
	try {
		if (!(await isProjectMember(currentUserId, projectId))) {
			return res.status(403).json({ message: 'Forbidden. Team members only.' });
		}
		// Store CreatedAt as the current timestamp on insert
		const [result] = await db.query(
			'INSERT INTO project_chat (ProjectID, UserID, message, CreatedAt) VALUES (?, ?, ?, NOW())',
			[projectId, currentUserId, content.trim()]
		);
		const [rows] = await db.query(
			`SELECT c.MessageID, c.ProjectID, c.UserID, u.Username, c.message, c.CreatedAt, c.UpdatedAt
		   FROM project_chat c
		   JOIN user u ON u.UserID = c.UserID
		   WHERE c.MessageID = ?`,
			[result.insertId]
		);
		res.status(201).json(rows[0]);
	} catch (err) {
		console.error('Error creating message:', err);
		res.status(500).json({ message: 'Failed to create message', error: err.message });
	}
};

// PUT /api/projects/:projectId/chat/:messageId
exports.updateMessage = async (req, res) => {
	const projectId = req.params.projectId;
	const messageId = req.params.messageId;
	const currentUserId = req.user?.UserID;
	const { content } = req.body;
	if (!content || typeof content !== 'string' || content.trim().length === 0) {
		return res.status(400).json({ message: 'content is required' });
	}
	try {
		// verify author and membership
		const [rows] = await db.query('SELECT UserID FROM project_chat WHERE MessageID = ? AND ProjectID = ?', [
			messageId,
			projectId,
		]);
		if (rows.length === 0) return res.status(404).json({ message: 'Message not found' });
		if (rows[0].UserID !== currentUserId) {
			return res.status(403).json({ message: 'Only the author can edit this message' });
		}
		if (!(await isProjectMember(currentUserId, projectId))) {
			return res.status(403).json({ message: 'Forbidden. Team members only.' });
		}
		await db.query('UPDATE project_chat SET message = ?, UpdatedAt = NOW() WHERE MessageID = ?', [
			content.trim(),
			messageId,
		]);

		// Return the updated row so frontend can confirm the change and show CreatedAt
		const [updatedRows] = await db.query(
			`SELECT c.MessageID, c.ProjectID, c.UserID, u.Username, c.message, c.CreatedAt, c.UpdatedAt
			 FROM project_chat c
			 JOIN user u ON u.UserID = c.UserID
			 WHERE c.MessageID = ?`,
			[messageId]
		);
		if (updatedRows.length === 0) return res.status(404).json({ message: 'Message not found after update' });
		res.status(200).json(updatedRows[0]);
	} catch (err) {
		console.error('Error updating message:', err);
		res.status(500).json({ message: 'Failed to update message', error: err.message });
	}
};

// DELETE /api/projects/:projectId/chat/:messageId
exports.deleteMessage = async (req, res) => {
	const projectId = req.params.projectId;
	const messageId = req.params.messageId;
	const currentUserId = req.user?.UserID;
	try {
		const [rows] = await db.query('SELECT UserID FROM project_chat WHERE MessageID = ? AND ProjectID = ?', [
			messageId,
			projectId,
		]);
		if (rows.length === 0) return res.status(404).json({ message: 'Message not found' });
		const messageUserId = rows[0].UserID;
		const numericCurrent = Number(currentUserId);
		// allow deletion if requester is the message sender OR the project lead
		const allowed = messageUserId === numericCurrent || (await isProjectLead(numericCurrent, projectId));
		if (!allowed) {
			return res.status(403).json({ message: 'Forbidden. Only the author or project lead can delete this message.' });
		}
		await db.query('DELETE FROM project_chat WHERE MessageID = ?', [messageId]);
		res.status(200).json({ message: 'Message deleted' });
	} catch (err) {
		console.error('Error deleting message:', err);
		res.status(500).json({ message: 'Failed to delete message', error: err.message });
	}
};


