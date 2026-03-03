const db = require('../config/db'); 
const fs = require('fs');
const path = require('path');

// Base Path: /api/projects/:projectId/tasks/:taskId/attachments

async function isUserAssignedToTask(userId, taskId) {
    try {
        const [rows] = await db.query('SELECT AssignedToID FROM task WHERE TaskID = ? LIMIT 1', [taskId]);
        if (rows.length === 0) return false;
        return rows[0].AssignedToID === userId;
    } catch (e) {
        return false;
    }
}

// 1. Upload File Attachment (POST)
exports.uploadAttachment = async (req, res) => {
    const taskId = req.params.taskId;
    const userId = req.user.UserID; 
    
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded.' });
    }

    // Authorization: only the assigned user can upload
    if (!(await isUserAssignedToTask(userId, taskId))) {
        return res.status(403).json({ message: 'Forbidden. Only the assigned user can upload files to this task.' });
    }

    // 1. REMOVE 'size' FROM DESTRUCTURING
    const { originalname, path: filePath } = req.file; 

    const sql = `
        INSERT INTO file_attachment 
        (FileName, FilePath, TaskID, UserID)  
        VALUES (?, ?, ?, ?)                  
    `;
    
    try {
        // 4. REMOVE 'size' from the values array passed to db.query
        const [result] = await db.query(sql, [originalname, filePath, taskId, userId]); 

        res.status(201).json({ 
            message: 'File uploaded successfully!', 
            attachmentID: result.insertId,
            fileName: originalname
            // 5. REMOVE 'size' from success response payload
        });

    } catch (error) {
        console.error('Error recording file attachment metadata:', error);
        // ... (error handling remains the same)
    }
};

// 2. Get All Attachments for a Task (GET /)
exports.getAttachmentsByTask = async (req, res) => {
    const taskId = req.params.taskId;
    const userId = req.user.UserID;

    // Authorization: only the assigned user can view
    if (!(await isUserAssignedToTask(userId, taskId))) {
        return res.status(403).json({ message: 'Forbidden. Only the assigned user can view attachments for this task.' });
    }

    const sql = `
        SELECT 
            fa.FileID AS AttachmentID, 
            fa.FileName,  
            fa.UploadDate,
            u.Username, 
            u.UserID 
        FROM file_attachment fa 
        JOIN user u ON fa.UserID = u.UserID 
        WHERE fa.TaskID = ?
        ORDER BY fa.UploadDate DESC
    `; 
    
    try {
        const [rows] = await db.query(sql, [taskId]);
        res.status(200).json(rows);

    } catch (error) {
        console.error('Error fetching attachments:', error);
        res.status(500).json({ message: 'Failed to retrieve attachments.', error: error.message });
    }
};

// 3. Download Attachment (GET /:attachmentId/download) - Uses FileID
exports.downloadAttachment = async (req, res) => {
    const attachmentId = req.params.attachmentId;
    const userId = req.user.UserID;

    const sql = 'SELECT FileName, FilePath, TaskID FROM file_attachment WHERE FileID = ?';
    
    try {
        const [rows] = await db.query(sql, [attachmentId]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Attachment not found.' });
        }
        
        const file = rows[0];

        // Authorization: only assigned user can download
        if (!(await isUserAssignedToTask(userId, file.TaskID))) {
            return res.status(403).json({ message: 'Forbidden. Only the assigned user can download attachments for this task.' });
        }
        
        res.download(file.FilePath, file.FileName, (err) => {
            if (err) {
                console.error("Error downloading file:", err);
                if (!res.headersSent) {
                    res.status(500).send({ message: "Could not download the file." });
                }
            }
        });

    } catch (error) {
        console.error('Error retrieving file path:', error);
        res.status(500).json({ message: 'Failed to retrieve file path.', error: error.message });
    }
};

// 4. Delete Attachment (DELETE /:attachmentId) - Uses FileID
exports.deleteAttachment = async (req, res) => {
    const attachmentId = req.params.attachmentId;
    // ASSUMPTION: req.user contains UserID property from auth middleware
    const userId = req.user.UserID; 
    
    // First, fetch the path and verify ownership/admin role
    const selectSql = 'SELECT FilePath, UserID, TaskID FROM file_attachment WHERE FileID = ?';
    
    try {
        const [attachments] = await db.query(selectSql, [attachmentId]);

        if (attachments.length === 0) {
            return res.status(404).json({ message: 'Attachment not found.' });
        }

        const attachment = attachments[0];

        // Authorization: must be assigned to the task AND must be the uploader
        const assigned = await isUserAssignedToTask(userId, attachment.TaskID);
        if (!assigned) {
            return res.status(403).json({ message: 'Forbidden. Only the assigned user can delete attachments for this task.' });
        }
        if (attachment.UserID !== userId) {
            return res.status(403).json({ message: 'Not authorized. Only the uploader can delete this attachment.' });
        }

        // Delete the record from the database
        const deleteSql = 'DELETE FROM file_attachment WHERE FileID = ?';
        await db.query(deleteSql, [attachmentId]);

        // Delete the physical file from the disk
        fs.unlink(attachment.FilePath, (err) => {
            if (err) {
                console.error("Failed to delete physical file:", attachment.FilePath, err);
            }
        });

        res.status(200).json({ message: `Attachment ${attachmentId} deleted successfully.` });

    } catch (error) {
        console.error('Error deleting attachment:', error);
        res.status(500).json({ message: 'Failed to delete attachment.', error: error.message });
    }
};