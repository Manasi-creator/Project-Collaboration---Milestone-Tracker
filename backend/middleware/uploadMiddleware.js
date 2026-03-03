const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure the uploads directory exists
const uploadDir = path.join(__dirname, '..', 'uploads', 'attachments');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure storage destination and filename
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // The file will be stored in backend/uploads/attachments
        cb(null, uploadDir); 
    },
    filename: (req, file, cb) => {
        // Use the current timestamp to ensure unique filenames
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        // Preserve the original extension (e.g., 'document-123456.pdf')
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// Configure the multer instance
// 'file' is the name of the input field in the frontend form
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 1024 * 1024 * 10 } // Limit files to 10MB
});

module.exports = upload;