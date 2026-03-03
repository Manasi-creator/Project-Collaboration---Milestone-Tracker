const db = require('../config/db');
const { isProjectLead } = require('../middleware/projectAuth');

// Function to create a new task for a specific project
exports.createTask = async (req, res) => {
    // 1. Get ProjectID from the URL parameters
    const projectId = req.params.projectId;

    // 2. Get task details from the request body
    const { 
        TaskName, 
        Description, 
        DueDate, 
        Priority, 
        Status, 
        AssignedToID 
    } = req.body;

    // 3. Basic Validation
    if (!TaskName || !AssignedToID || !DueDate) {
        return res.status(400).json({ 
            message: 'Missing required fields: TaskName, DueDate, and AssignedToID are necessary.' 
        });
    }

    // 4. SQL for insertion
    const sql = `
        INSERT INTO task (TaskName, Description, DueDate, Priority, Status, ProjectID, AssignedToID)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    // Default Priority to 'Medium' and Status to 'To Do' if not provided
    const values = [
        TaskName, 
        Description, 
        DueDate, 
        Priority || 'Medium', 
        Status || 'To Do', 
        projectId, // Use the ProjectID from the URL
        AssignedToID
    ];

    try {
        const [result] = await db.query(sql, values);

        // Fetch the created task with assignee username
        const fetchSql = `
            SELECT 
                t.TaskID, 
                t.TaskName, 
                t.Description, 
                t.DueDate, 
                t.Priority, 
                t.Status, 
                t.AssignedToID,
                u.Username as Assignee
            FROM task t
            LEFT JOIN user u ON t.AssignedToID = u.UserID
            WHERE t.TaskID = ?
        `;
        const [createdTask] = await db.query(fetchSql, [result.insertId]);

        res.status(201).json(createdTask[0] || { 
            message: 'Task created successfully!', 
            TaskID: result.insertId,
            projectID: projectId,
            data: req.body
        });

    } catch (error) {
        console.error('Error creating task:', error);
        // This is where a foreign key error (ProjectID or AssignedToID) would occur
        res.status(500).json({ 
            message: 'Failed to create task due to a server error (check ProjectID or AssignedToID).', 
            error: error.message 
        });
    }
};

// Function to fetch all tasks for a specific project
exports.getTasksByProject = async (req, res) => {
    // 1. Get ProjectID from the URL parameters
    const projectId = req.params.projectId;

    // 2. Define the SQL query with JOIN to get assignee username
    const sql = `
        SELECT 
            t.TaskID, 
            t.TaskName, 
            t.Description, 
            t.DueDate, 
            t.Priority, 
            t.Status, 
            t.AssignedToID,
            u.Username as Assignee
        FROM task t
        LEFT JOIN user u ON t.AssignedToID = u.UserID
        WHERE t.ProjectID = ?
        ORDER BY t.DueDate ASC
    `;
    
    try {
        // 3. Execute the query
        const [rows] = await db.query(sql, [projectId]);

        // 4. Send the list of tasks (empty array if none found)
        res.status(200).json(rows);

    } catch (error) {
        console.error(`Error fetching tasks for Project ${projectId}:`, error);
        res.status(500).json({ 
            message: 'Failed to retrieve tasks due to a server error.', 
            error: error.message 
        });
    }
};

// --- 3. PUT: Update Task ---
exports.updateTask = async (req, res) => {
    const taskId = req.params.taskId; // New parameter needed from the URL
    const projectId = req.params.projectId;
    
    // Updated data from the request body
    const { 
        TaskName, 
        Description, 
        DueDate, 
        Priority, 
        Status, 
        AssignedToID 
    } = req.body;

  // Authorization: Only the assignee can update TaskName/Description
  try {
    const [rows] = await db.query('SELECT AssignedToID FROM task WHERE TaskID = ? AND ProjectID = ?', [taskId, projectId]);
    if (rows.length === 0) {
      return res.status(404).json({ message: `Task with ID ${taskId} not found in Project ${projectId}.` });
    }
    const currentUserId = req.user?.UserID;
    if (!currentUserId) {
      return res.status(401).json({ message: 'Unauthorized. Please log in.' });
    }
    const assigneeId = rows[0].AssignedToID;
    if (parseInt(currentUserId) !== assigneeId) {
      return res.status(403).json({ message: 'Forbidden. Only the task assignee can update this task.', errorCode: 'NOT_TASK_ASSIGNEE' });
    }
  } catch (permErr) {
    return res.status(500).json({ message: 'Failed to validate task permissions.', error: permErr.message });
  }

  const sql = `
        UPDATE task 
        SET 
            TaskName = ?, 
            Description = ?, 
            DueDate = ?, 
            Priority = ?, 
            Status = ?, 
            AssignedToID = ? 
        WHERE TaskID = ? AND ProjectID = ?
    `;
    
    const values = [
        TaskName, 
        Description, 
        DueDate, 
        Priority, 
        Status, 
        AssignedToID, 
        taskId,       // TaskID for the WHERE clause
        projectId     // ProjectID for the WHERE clause (ensures task belongs to project)
    ];

    try {
        const [result] = await db.query(sql, values);

        if (result.affectedRows === 0) {
            return res.status(404).json({ 
                message: `Task with ID ${taskId} not found in Project ${projectId}.` 
            });
        }

        res.status(200).json({ 
            message: `Task ${taskId} in Project ${projectId} updated successfully.`,
            changes: req.body
        });

    } catch (error) {
        console.error('Error updating task:', error);
        res.status(500).json({ 
            message: 'Failed to update task due to a server error.', 
            error: error.message 
        });
    }
};

// --- 4. Get Tasks by User ID ---
exports.getTasksByUser = async (req, res) => {
    const userId = req.user.UserID; // Get user ID from authenticated request
    
    // Define the SQL query with JOIN to get assignee username and project info
    const sql = `
        SELECT 
            t.TaskID, 
            t.TaskName, 
            t.Description, 
            t.DueDate, 
            t.Priority, 
            t.Status, 
            t.AssignedToID,
            t.ProjectID,
            u.Username as Assignee,
            p.ProjectName
        FROM task t
        LEFT JOIN user u ON t.AssignedToID = u.UserID
        LEFT JOIN project p ON t.ProjectID = p.ProjectID
        WHERE t.AssignedToID = ?
        ORDER BY t.DueDate ASC
    `;
    
    try {
        const [rows] = await db.query(sql, [userId]);
        res.status(200).json(rows);
    } catch (error) {
        console.error(`Error fetching tasks for User ${userId}:`, error);
        res.status(500).json({ 
            message: 'Failed to retrieve tasks due to a server error.', 
            error: error.message 
        });
    }
};

// --- 5. DELETE: Delete Task ---
exports.deleteTask = async (req, res) => {
    const taskId = req.params.taskId;
    const projectId = req.params.projectId;
    // Ensure requester is authenticated
    const currentUserId = req.user?.UserID;
    if (!currentUserId) {
        return res.status(401).json({ message: 'Unauthorized. Please log in.' });
    }

    try {
        // First fetch the task to see if it exists and whether it's assigned
        const [rows] = await db.query('SELECT AssignedToID FROM task WHERE TaskID = ? AND ProjectID = ?', [taskId, projectId]);
        if (rows.length === 0) {
            return res.status(404).json({ message: `Task with ID ${taskId} not found in Project ${projectId}.` });
        }

        const assignedTo = rows[0].AssignedToID;

        // If the task is assigned to someone, only the project lead can delete it
        if (assignedTo !== null && assignedTo !== undefined) {
            const lead = await isProjectLead(currentUserId, projectId);
            if (!lead) {
                return res.status(403).json({ message: 'Forbidden. Only the Project Lead can delete assigned tasks.' });
            }
        }

        // Proceed with deletion (either unassigned task or requester is project lead)
        const sql = `
            DELETE FROM task
            WHERE TaskID = ? AND ProjectID = ?
        `;

        const [result] = await db.query(sql, [taskId, projectId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ 
                message: `Task with ID ${taskId} not found in Project ${projectId}.` 
            });
        }

        res.status(200).json({ 
            message: `Task ${taskId} in Project ${projectId} deleted successfully.`,
            deletedID: taskId
        });

    } catch (error) {
        console.error('Error deleting task:', error);
        res.status(500).json({ 
            message: 'Failed to delete task due to a server error.', 
            error: error.message 
        });
    }
};