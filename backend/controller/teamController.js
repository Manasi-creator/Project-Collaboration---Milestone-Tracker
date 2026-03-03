// src/controller/teamController.js

const db = require('../config/db');
// 🛑 REMOVED: const { get } = require('../routes/teamRoutes'); // This circular import is unnecessary and dangerous.
const { get } = require('express/lib/request'); // You probably meant to import something else, but this line is unnecessary for the functions below.

// ----------------------------------------------------------------------
// FIX: Export the getAllTeamMembers function directly
// ----------------------------------------------------------------------
exports.getAllTeamMembers = async (req, res) => {
  try {
    const query = `
      SELECT 
        UserID AS id,
        Username AS username,
        Email AS email,
        UserRole AS role
      FROM user
      ORDER BY Username ASC
    `;

    const [rows] = await db.query(query);
    res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching team members:', error);
    res.status(500).json({ message: 'Failed to fetch team members' });
  }
};

