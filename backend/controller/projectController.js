const db = require('../config/db');

// ====================================================================
// 1. Create Project (POST)
// ====================================================================
exports.createProject = async (req, res) => {
  const {
    ProjectName,
    Description,
    StartDate,
    DueDate,
    Status,
    ProjectLeadID: leadNameOrId
  } = req.body;

  console.log('Received Project Data for Creation:', req.body);

  if (!ProjectName || !Description) {
    return res.status(400).json({
      message: 'Missing required fields: ProjectName and Description are necessary.'
    });
  }

  let actualProjectLeadID = leadNameOrId;

  try {
    // If the lead is a name (a string), look up the corresponding ID
    if (typeof leadNameOrId === 'string' && isNaN(parseInt(leadNameOrId))) {
      const [userRows] = await db.query(
        'SELECT UserID FROM user WHERE Username = ?',
        [leadNameOrId]
      );

      if (userRows.length === 0) {
        return res.status(400).json({
          message: `Project Lead user "${leadNameOrId}" not found.`,
          tip: 'Please select a valid Project Lead.'
        });
      }

      actualProjectLeadID = userRows[0].UserID;
    }

    const sql = `
      INSERT INTO project (ProjectName, Description, StartDate, DueDate, Status, ProjectLeadID)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    const values = [
      ProjectName,
      Description,
      StartDate,
      DueDate,
      Status || 'Planned',
      actualProjectLeadID || null
    ];

    const [result] = await db.query(sql, values);

    const newProject = {
      ProjectID: result.insertId,
      ProjectName,
      Description,
      StartDate,
      DueDate,
      Status: Status || 'Planned',
      ProjectLeadID: actualProjectLeadID || null
    };

    res.status(201).json(newProject);

  } catch (error) {
    console.error('Error creating project:', error);

    if (error.errno === 1048) {
      return res.status(400).json({
        message: 'One or more required fields is empty.',
        details: error.message
      });
    }

    if (error.errno === 1452) {
      return res.status(400).json({
        message: `The Project Lead ID provided (${actualProjectLeadID}) does not exist.`,
        details: error.message
      });
    }

    res.status(500).json({
      message: 'Failed to create project.',
      error: error.message
    });
  }
};

// ====================================================================
// 2. Get All Projects (GET)
// ====================================================================
exports.getProjects = async (req, res) => {
  const sql = `
    SELECT
      p.ProjectID,
      p.ProjectName,
      p.Description,
      p.StartDate,
      p.DueDate,
      p.Status,
      p.ProjectLeadID,
      u.Username as ProjectLeadName
    FROM project p
    LEFT JOIN user u ON p.ProjectLeadID = u.UserID
    ORDER BY p.ProjectID DESC
  `;

  try {
    const [rows] = await db.query(sql);
    res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({
      message: 'Failed to retrieve projects.',
      error: error.message
    });
  }
};

// ====================================================================
// 3. Get Project by ID (GET)
// ====================================================================
exports.getProjectById = async (req, res) => {
  const projectId = req.params.id;

  const sql = `
    SELECT
      p.ProjectID,
      p.ProjectName,
      p.Description,
      p.StartDate,
      p.DueDate,
      p.Status,
      p.ProjectLeadID,
      u.Username as ProjectLeadName
    FROM project p
    LEFT JOIN user u ON p.ProjectLeadID = u.UserID
    WHERE p.ProjectID = ?
  `;

  try {
    const [rows] = await db.query(sql, [projectId]);

    if (rows.length === 0) {
      return res.status(404).json({
        message: `Project with ID ${projectId} not found.`
      });
    }

    res.status(200).json(rows[0]);

  } catch (error) {
    console.error('Error fetching project by ID:', error);
    res.status(500).json({
      message: 'Failed to retrieve project details.',
      error: error.message
    });
  }
};

// ====================================================================
// 4. Update Project (PUT)
// ====================================================================
exports.updateProject = async (req, res) => {
  const projectId = req.params.id;
  const {
    ProjectName,
    Description,
    StartDate,
    DueDate,
    Status,
    ProjectLeadID
  } = req.body;

  if (Object.keys(req.body).length === 0) {
    return res.status(400).json({ message: 'Request body cannot be empty.' });
  }

  // Authorization: only the Project Lead can update
  try {
    const [rows] = await db.query('SELECT ProjectLeadID FROM project WHERE ProjectID = ?', [projectId]);
    if (rows.length === 0) {
      return res.status(404).json({ message: `Project with ID ${projectId} not found.` });
    }
    const currentUserId = req.user?.UserID;
    if (!currentUserId) {
      return res.status(401).json({ message: 'Unauthorized. Please log in.' });
    }
    if (rows[0].ProjectLeadID !== parseInt(currentUserId)) {
      return res.status(403).json({ message: 'Forbidden. Only the Project Lead can edit this project.', errorCode: 'NOT_PROJECT_LEAD' });
    }
  } catch (authErr) {
    return res.status(500).json({ message: 'Failed to validate permissions.', error: authErr.message });
  }

  // Convert empty string ProjectLeadID to null
  const leadId = ProjectLeadID === '' || ProjectLeadID === undefined ? null : ProjectLeadID;

  const sql = `
    UPDATE project
    SET
      ProjectName = ?,
      Description = ?,
      StartDate = ?,
      DueDate = ?,
      Status = ?,
      ProjectLeadID = ?
    WHERE ProjectID = ?
  `;

  const values = [
    ProjectName,
    Description,
    StartDate,
    DueDate,
    Status,
    leadId,
    projectId
  ];

  try {
    const [result] = await db.query(sql, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: `Project with ID ${projectId} not found.`
      });
    }

    res.status(200).json({
      message: 'Project updated successfully.',
      ProjectID: projectId,
      ...req.body
    });

  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({
      message: 'Failed to update project.',
      error: error.message
    });
  }
};

// ====================================================================
// 5. Delete Project (DELETE) - 🛑 PROJECT LEAD ONLY
// ====================================================================
exports.deleteProject = async (req, res) => {
  const projectId = req.params.id;
  const currentUserId = req.user?.UserID; // ✅ Get current user ID from auth middleware (matches authMiddleware)

  console.log(`🗑️ User ${currentUserId} attempting to delete project ID: ${projectId}`);

  // Validate user is authenticated
  if (!currentUserId) {
    return res.status(401).json({
      message: 'Unauthorized. Please log in.'
    });
  }

  try {
    // First, get the project and verify it exists + check if user is the lead
    const checkSql = `SELECT ProjectID, ProjectLeadID FROM project WHERE ProjectID = ?`;
    const [projectRows] = await db.query(checkSql, [projectId]);

    if (projectRows.length === 0) {
      return res.status(404).json({
        message: `Project with ID ${projectId} not found.`,
        deletedID: null
      });
    }

    const projectLeadID = projectRows[0].ProjectLeadID;

    // ✅ NEW: Check if current user is the project lead
    if (parseInt(currentUserId) !== projectLeadID) {
      console.log(`❌ Access Denied: User ${currentUserId} is not the lead (${projectLeadID}) of project ${projectId}`);
      return res.status(403).json({
        message: 'Forbidden. Only the Project Lead can delete this project.',
        errorCode: 'NOT_PROJECT_LEAD'
      });
    }

    // If user is the lead, proceed to delete
    const deleteSql = `DELETE FROM project WHERE ProjectID = ?`;
    const [result] = await db.query(deleteSql, [projectId]);

    if (result.affectedRows === 0) {
      return res.status(500).json({
        message: 'Failed to delete project despite it existing.',
        deletedID: null
      });
    }

    console.log(`✅ Project ${projectId} successfully deleted by lead user ${currentUserId}`);

    res.status(200).json({
      message: `Project ${projectId} deleted successfully.`,
      deletedID: projectId,
      affectedRows: result.affectedRows
    });

  } catch (error) {
    console.error('❌ Error deleting project:', error);

    // Handle Foreign Key Constraint (tasks still exist)
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
      return res.status(409).json({
        message: `Cannot delete Project ${projectId}. Tasks or other data are still linked to it.`,
        tip: 'Please delete associated tasks first or set ON DELETE CASCADE.',
        errorCode: 'FK_CONSTRAINT_VIOLATION'
      });
    }

    res.status(500).json({
      message: 'Failed to delete project due to a server error.',
      error: error.message,
      errorCode: error.code
    });
  }
};

// ====================================================================
// 6. Get All Project Leads (For Dropdown)
// ====================================================================
exports.getProjectLeads = async (req, res) => {
  const sql = `
    SELECT UserID, Username
    FROM user
    WHERE UserRole IN ('Admin', 'Member')
    ORDER BY Username ASC
  `;

  try {
    const [rows] = await db.query(sql);
    res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching project leads:', error);
    res.status(500).json({
      message: 'Failed to retrieve project leads.',
      error: error.message
    });
  }
};