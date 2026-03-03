const db = require('../config/db'); 

// Base Path: /api/projects/:projectId/milestones

// 1. Create Milestone (POST)
exports.createMilestone = async (req, res) => {
    // ProjectID is pulled from the URL parameters (thanks to mergeParams: true)
    const projectId = req.params.projectId;
    const { MilestoneName, TargetDate, CompletionDate } = req.body;
    
    // Basic validation
    if (!MilestoneName || !TargetDate) {
        return res.status(400).json({ message: 'MilestoneName and TargetDate are required.' });
    }

    const sql = `
        INSERT INTO milestone (MilestoneName, TargetDate, ProjectID, CompletionDate)
        VALUES (?, ?, ?, ?)
    `;
    
    try {
        const [result] = await db.query(sql, [MilestoneName, TargetDate, projectId, CompletionDate || null]);

        res.status(201).json({ 
            message: 'Milestone created successfully!', 
            MilestoneID: result.insertId,
            MilestoneName,
            TargetDate,
            CompletionDate: CompletionDate || null,
            ProjectID: projectId
        });

    } catch (error) {
        console.error('Error creating milestone:', error);
        res.status(500).json({ 
            message: 'Failed to create milestone.', 
            error: error.message 
        });
    }
};

// 2. Get All Milestones for a Project (GET /)
exports.getMilestonesByProject = async (req, res) => {
    const projectId = req.params.projectId;

    const sql = `
        SELECT MilestoneID, MilestoneName, TargetDate, ProjectID, CompletionDate 
        FROM milestone
        WHERE ProjectID = ?
        ORDER BY TargetDate ASC
    `;
    
    try {
        const [rows] = await db.query(sql, [projectId]);
        res.status(200).json(rows);

    } catch (error) {
        console.error('Error fetching milestones:', error);
        res.status(500).json({ 
            message: 'Failed to retrieve milestones.', 
            error: error.message 
        });
    }
};

// 5. Get All Milestones (for all projects) - Filtered by signed-in user
exports.getAllMilestones = async (req, res) => {
    const userId = req.user.UserID; // Get user ID from authenticated request
    
    // Get milestones from projects where user is either:
    // 1. Project Lead (ProjectLeadID = userId)
    // 2. Has tasks assigned to them in that project (AssignedToID = userId)
    const sql = `
        SELECT DISTINCT
            m.MilestoneID, 
            m.MilestoneName, 
            m.TargetDate, 
            m.ProjectID, 
            m.CompletionDate,
            p.ProjectName
        FROM milestone m
        LEFT JOIN project p ON m.ProjectID = p.ProjectID
        WHERE m.ProjectID IN (
            SELECT DISTINCT ProjectID 
            FROM project 
            WHERE ProjectLeadID = ?
            UNION
            SELECT DISTINCT ProjectID 
            FROM task 
            WHERE AssignedToID = ?
        )
        ORDER BY m.TargetDate ASC
    `;
    
    try {
        const [rows] = await db.query(sql, [userId, userId]);
        res.status(200).json(rows);

    } catch (error) {
        console.error('Error fetching all milestones:', error);
        res.status(500).json({ 
            message: 'Failed to retrieve milestones.', 
            error: error.message 
        });
    }
};

// 3. Update Milestone (PUT /:milestoneId)
exports.updateMilestone = async (req, res) => {
    const milestoneId = req.params.milestoneId;
    const { MilestoneName, TargetDate } = req.body;

    // Only allow update if at least one field is provided
    if (!MilestoneName && !TargetDate) {
        return res.status(400).json({ message: 'Must provide MilestoneName or TargetDate to update.' });
    }
    
    // Simple way to handle dynamic updates
    let updates = [];
    let values = [];

    if (MilestoneName !== undefined) {
        updates.push('MilestoneName = ?');
        values.push(MilestoneName);
    }
    if (TargetDate !== undefined) {
        updates.push('TargetDate = ?');
        values.push(TargetDate);
    }

    if (updates.length === 0) {
        return res.status(304).json({ message: 'No change data provided.' }); // 304 Not Modified
    }

    // Append the ID for the WHERE clause
    values.push(milestoneId);

    const sql = `
        UPDATE milestone 
        SET ${updates.join(', ')}
        WHERE MilestoneID = ?
    `;

    try {
        const [result] = await db.query(sql, values);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: `Milestone with ID ${milestoneId} not found.` });
        }

        res.status(200).json({ message: `Milestone ${milestoneId} updated successfully.` });

    } catch (error) {
        console.error('Error updating milestone:', error);
        res.status(500).json({ message: 'Failed to update milestone.', error: error.message });
    }
};

// 4. Delete Milestone (DELETE /:milestoneId)
exports.deleteMilestone = async (req, res) => {
    const milestoneId = req.params.milestoneId;

    const sql = `
        DELETE FROM milestone
        WHERE MilestoneID = ?
    `;
    
    try {
        const [result] = await db.query(sql, [milestoneId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: `Milestone with ID ${milestoneId} not found.` });
        }

        res.status(200).json({ message: `Milestone ${milestoneId} deleted successfully.` });

    } catch (error) {
        console.error('Error deleting milestone:', error);
        res.status(500).json({ message: 'Failed to delete milestone.', error: error.message });
    }
};