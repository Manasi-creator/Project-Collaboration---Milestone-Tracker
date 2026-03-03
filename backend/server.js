require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./config/db'); // Import the connection pool
const teamRoutes = require('./routes/teamRoutes');
const projectRoutes = require('./routes/projectRoutes'); 
const taskRoutes = require('./routes/taskRoutes');
const userRoutes = require('./routes/userRoutes');
const userTaskRoutes = require('./routes/userTaskRoutes');
const milestoneRoutes = require('./routes/milestoneRoutes');
const allMilestonesRoutes = require('./routes/allMilestonesRoutes');
const commentRoutes = require('./routes/commentRoutes');
const attachmentRoutes = require('./routes/attachmentRoutes');
const projectTeamRoutes = require('./routes/projectTeamRoutes');
const chatRoutes = require('./routes/chatRoutes');
const authRoutes = require('./routes/authRoutes');
const app = express();
const PORT = process.env.PORT || 3000; 

// 2. CONFIGURE CORS
const corsOptions = {
    // Allow common frontend ports (Vite, React, etc.)
    origin: ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:8080', 'http://localhost:5174'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true, // Allow cookies and authentication headers
    optionsSuccessStatus: 204
};
app.use(cors(corsOptions));

// Middleware (Crucial for handling JSON data from POST requests)
app.use(express.json()); 

app.use('/api/projects', projectRoutes);
app.use('/api/projects/:projectId/tasks', taskRoutes);
app.use('/api/users', userRoutes);
app.use('/api/users', userTaskRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/projects/:projectId/milestones', milestoneRoutes);
app.use('/api/milestones', allMilestonesRoutes);
app.use('/api/projects/:projectId/tasks/:taskId/comment', commentRoutes);
app.use('/api/projects/:projectId/tasks/:taskId/attachments', attachmentRoutes);
app.use('/api/projects/:projectId/team', projectTeamRoutes);
app.use('/api/projects/:projectId/chat', chatRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/projects', require('./routes/projectRoutes'));

// --- Connection Test Function ---
async function testDbConnection() {
    try {
        // Simple query to test the connection (should return a single row with '1')
        const [rows] = await db.query('SELECT 1 + 1 AS solution');
        console.log('✅ MySQL Connection successful!');
        console.log('Test Query Result:', rows[0].solution);

        // Start the server only if the database connection is successful
        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error('❌ MySQL Connection failed:', error.message);
        console.error('Please check your .env credentials and ensure MySQL is running.');
        process.exit(1);
    }
}

// Start the process by testing the connection
testDbConnection();

