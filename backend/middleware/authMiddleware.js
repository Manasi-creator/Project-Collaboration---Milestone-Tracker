// module.exports = { protect };

const jwt = require('jsonwebtoken');
const db = require('../config/db'); // <-- IMPORTANT: Must import your DB connection here!

// Middleware must be async to use await for the database query
const protect = async (req, res, next) => { // <-- ADD async
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            token = req.headers.authorization.split(' ')[1];

            // 1. Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            
            // 2. Fetch the user's CURRENT data from the database
            const [rows] = await db.query(
                'SELECT UserID, Username, UserRole FROM user WHERE UserID = ?', 
                [decoded.id]
            );

            if (rows.length === 0) {
                // User ID in the token does not exist in the database (e.g., deleted user)
                return res.status(401).json({ message: 'Not authorized, user not found' });
            }

            // 3. Attach the REAL and CURRENT user data to the request
            // We attach the whole row object (rows[0]), which includes UserID, Username, and UserRole
            req.user = rows[0]; 

            next();
        } catch (error) {
            console.error('JWT Verification Error:', error.message);
            // Token is invalid, expired, or DB connection failed
            return res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        // No token provided in the request
        return res.status(401).json({ message: 'Not authorized, no token' });
    }
};

module.exports = { protect };