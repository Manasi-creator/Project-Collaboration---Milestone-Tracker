const db = require('../config/db'); 

// Base Path: /api/projects/:projectId/tasks/:taskId/comments

// 1. Create Comment (POST)
exports.createComment = async (req, res) => {
    // Get TaskID from URL and UserID from the JWT payload
    const taskId = req.params.taskId;
    const userId = req.user.id; 
    const { CommentText } = req.body;
    
    if (!CommentText) {
        return res.status(400).json({ message: 'CommentText is required.' });
    }

    const sql = `
        INSERT INTO comment (CommentText, TaskID, UserID)
        VALUES (?, ?, ?)
    `;
    
    try {
        const [result] = await db.query(sql, [CommentText, taskId, userId]);

        res.status(201).json({ 
            message: 'Comment created successfully!', 
            commentID: result.insertId,
            taskID: taskId
        });

    } catch (error) {
        console.error('Error creating comment:', error);
        res.status(500).json({ 
            message: 'Failed to create comment.', 
            error: error.message 
        });
    }
};

// 2. Get All Comments for a Task (GET /)
exports.getCommentByTask = async (req, res) => {
    const taskId = req.params.taskId;

    // Join with the user table to show the creator's username
    const sql = `
        SELECT 
            c.CommentID, 
            c.CommentText, 
            c.Timestamp, 
            u.Username, 
            u.UserID 
        FROM comment c
        JOIN user u ON c.UserID = u.UserID
        WHERE c.TaskID = ?
        ORDER BY c.Timestamp ASC
    `;
    
    try {
        const [rows] = await db.query(sql, [taskId]);
        res.status(200).json(rows);

    } catch (error) {
        console.error('Error fetching comments:', error);
        res.status(500).json({ 
            message: 'Failed to retrieve comments.', 
            error: error.message 
        });
    }
};

// 3. Update Comment (PUT /:commentId)
exports.updateComment = async (req, res) => {
    const commentId = req.params.commentId;
    const userId = req.user.id; // Only the original creator can update
    const { CommentText } = req.body;

    if (!CommentText) {
        return res.status(400).json({ message: 'CommentText is required for update.' });
    }
    
    const sql = `
        UPDATE comment 
        SET CommentText = ?
        WHERE CommentID = ? AND UserID = ?
    `;

    try {
        const [result] = await db.query(sql, [CommentText, commentId, userId]);

        if (result.affectedRows === 0) {
            // Either the comment wasn't found, or the current user is not the creator
            return res.status(403).json({ message: 'Comment not found or you are not authorized to update it.' });
        }

        res.status(200).json({ message: `Comment ${commentId} updated successfully.` });

    } catch (error) {
        console.error('Error updating comment:', error);
        res.status(500).json({ message: 'Failed to update comment.', error: error.message });
    }
};

// 4. Delete Comment (DELETE /:commentId)
exports.deleteComment = async (req, res) => {
    const commentId = req.params.commentId;
    const userId = req.user.id; 
    
    let sql = `DELETE FROM comment WHERE CommentID = ? AND UserID = ?`;
    let values = [commentId, userId];

    // If the user is an Admin, they can delete any comment (remove the UserID check from WHERE clause)
    if (req.user.role === 'Admin') {
        sql = `DELETE FROM comment WHERE CommentID = ?`;
        values = [commentId];
    }
    
    try {
        const [result] = await db.query(sql, values);

        if (result.affectedRows === 0) {
            return res.status(403).json({ message: 'Comment not found or you are not authorized to delete it.' });
        }

        res.status(200).json({ message: `Comment ${commentId} deleted successfully.` });

    } catch (error) {
        console.error('Error deleting comment:', error);
        res.status(500).json({ message: 'Failed to delete comment.', error: error.message });
    }
};