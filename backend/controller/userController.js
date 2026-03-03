const db = require('../config/db');
const bcrypt = require('bcryptjs'); // Import the hashing library
const jwt = require('jsonwebtoken'); // <-- Import JWT

// Function for User Registration
// BACKEND: src/controllers/userController.js

// Function for User Registration
exports.registerUser = async (req, res) => {
    // 1. Destructure required fields from the request body
    const { 
        Username, 
        Email, 
        Password, // Plain-text password received from the client
        UserRole,
        Mobile
    } = req.body;

    // 2. Input Validation
    if (!Username || !Email || !Password) {
        return res.status(400).json({ 
            message: 'Username, Email, and Password are required for registration.' 
        });
    }

    // 3. Define the default role if none is provided
    const role = UserRole || 'Member'; 

    try {
        // --- Security Step: Check if user already exists ---
        const [existingUsers] = await db.query('SELECT UserID FROM user WHERE Email = ?', [Email]);

        console.log('--- DB Check Results ---');
    
        if (existingUsers.length > 0) {
            return res.status(409).json({ message: 'User with this email already exists.' });
        }
        
        // --- Security Step: Hash the password ---
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(Password, salt);

        // 4. SQL Insertion Query (Note: Uses PasswordHash column name from your DB)
        const sql = `
            INSERT INTO user (Username, Email, PasswordHash, UserRole, Mobile)
            VALUES (?, ?, ?, ?, ?)
        `;
        
        const values = [Username, Email, hashedPassword, role, Mobile || null];

        const [result] = await db.query(sql, values);

        // --- FIX: GENERATE JWT for auto-login ---
        const payload = {
            id: result.insertId, // The ID of the newly created user
            username: Username,
            role: role
        };

        const token = jwt.sign(
            payload, 
            process.env.JWT_SECRET, 
            { expiresIn: '7d' }
        );
        // --- END FIX ---


        // 5. Success Response: Send back the token and user info, matching the LoginResponse structure
        res.status(201).json({ 
            message: 'User registered successfully and logged in!', 
            token, // <-- NOW INCLUDED
            user: { // <-- NOW STRUCTURED FOR FRONTEND
                id: result.insertId,
                username: Username,
                role: role
            }
        });

    } catch (error) {
        console.error('Error during user registration:', error);
        res.status(500).json({ 
            message: 'Registration failed due to a server error.', 
            error: error.message 
        });
    }
};

// Function for User Login
exports.loginUser = async (req, res) => {
    // 1. Destructure login credentials (can be email or username)
    const { Email, Password } = req.body;

    // 2. Input Validation
    if (!Email || !Password) {
        return res.status(400).json({ 
            message: 'Please provide both email/username and password.' 
        });
    }

    try {
        // 3. Find the user by email OR username
        const sql = 'SELECT UserID, Username, Email, PasswordHash, UserRole FROM user WHERE Email = ? OR Username = ?';
        const [users] = await db.query(sql, [Email, Email]);

        // 4. Check if user exists
        if (users.length === 0) {
            return res.status(401).json({ message: 'Invalid credentials.' });
        }

        const user = users[0];
        
        // 5. Compare the provided password with the stored hash
        const isMatch = await bcrypt.compare(Password, user.PasswordHash);

        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials.' });
        }

        // --- Security Step: Generate JWT ---
        // 6. Define the payload for the token (data we want to store)
        const payload = {
            id: user.UserID,
            username: user.Username,
            role: user.UserRole
        };

        // 7. Sign the token
        // JWT_SECRET is accessed via process.env because it's in your .env file
        const token = jwt.sign(
            payload, 
            process.env.JWT_SECRET, 
            { expiresIn: '7d' } // Token expires in 1 hour
        );

        // 8. Success Response: Send back the token and user info
        res.status(200).json({ 
            message: 'Login successful!',
            token, // Send the token back to the client
            user: {
                id: user.UserID,
                username: user.Username,
                role: user.UserRole
            }
        });

    } catch (error) {
        console.error('Error during user login:', error);
        res.status(500).json({ 
            message: 'Login failed due to a server error.', 
            error: error.message 
        });
    }
};

exports.getAllUsers = async (req, res) => {
  const sql = `
    SELECT
      UserID,
      Username,
      Email,
      UserRole AS role,
      CONCAT('https://ui-avatars.com/api/?name=', REPLACE(Username, ' ', '+'), '&background=7C3AED&color=fff&rounded=true&size=80') AS AvatarUrl
    FROM user
    ORDER BY UserID ASC
  `;

  try {
    const [users] = await db.query(sql);
    if (users.length === 0) {
      return res.status(200).json([]);
    }
    res.status(200).json(users);
  } catch (error) {
    console.error('Error fetching all users:', error);
    res.status(500).json({
      message: 'Failed to retrieve users due to a server error.',
      error: error.message
    });
  }
};

// Function to get current user profile
exports.getProfile = async (req, res) => {
    const userId = req.user.UserID;

    try {
        const [users] = await db.query('SELECT UserID, Username, Email, UserRole FROM user WHERE UserID = ?', [userId]);
        
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found.' });
        }

        const user = users[0];
        res.status(200).json({
            user: {
                id: user.UserID,
                username: user.Username,
                email: user.Email,
                role: user.UserRole
            }
        });
    } catch (error) {
        console.error('Error fetching user profile:', error);
        res.status(500).json({ 
            message: 'Failed to fetch user profile.', 
            error: error.message 
        });
    }
};

// Function to update user profile (username and/or password)
exports.updateUser = async (req, res) => {
    const userId = req.user.UserID; // Get user ID from authenticated request
    const { Username, OldPassword, NewPassword } = req.body;

    // Validate that at least one field is being updated
    if (!Username && !OldPassword && !NewPassword) {
        return res.status(400).json({ 
            message: 'Please provide Username or both OldPassword and NewPassword to update.' 
        });
    }

    // If password is being changed, both old and new passwords are required
    if ((OldPassword || NewPassword) && (!OldPassword || !NewPassword)) {
        return res.status(400).json({ 
            message: 'Both OldPassword and NewPassword are required to change password.' 
        });
    }

    try {
        // Get current user data
        const [users] = await db.query('SELECT UserID, Username, Email, PasswordHash FROM user WHERE UserID = ?', [userId]);
        
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found.' });
        }

        const currentUser = users[0];

        // Validate username is not taken (if username is being changed)
        if (Username && Username !== currentUser.Username) {
            // Check if username already exists
            const [existingUsername] = await db.query('SELECT UserID FROM user WHERE Username = ? AND UserID != ?', [Username, userId]);
            if (existingUsername.length > 0) {
                return res.status(409).json({ message: 'Username already exists. Please choose a different username.' });
            }

            // Check if username matches any existing email
            const [existingEmail] = await db.query('SELECT UserID FROM user WHERE Email = ? AND UserID != ?', [Username, userId]);
            if (existingEmail.length > 0) {
                return res.status(409).json({ message: 'Username cannot be an existing email address.' });
            }
        }

        // Validate old password if password is being changed
        if (OldPassword && NewPassword) {
            const isMatch = await bcrypt.compare(OldPassword, currentUser.PasswordHash);
            if (!isMatch) {
                return res.status(401).json({ message: 'Old password is incorrect.' });
            }

            // Hash the new password
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(NewPassword, salt);

            // Update both username and password
            if (Username) {
                const sql = 'UPDATE user SET Username = ?, PasswordHash = ? WHERE UserID = ?';
                await db.query(sql, [Username, hashedPassword, userId]);
            } else {
                const sql = 'UPDATE user SET PasswordHash = ? WHERE UserID = ?';
                await db.query(sql, [hashedPassword, userId]);
            }
        } else if (Username) {
            // Only update username
            const sql = 'UPDATE user SET Username = ? WHERE UserID = ?';
            await db.query(sql, [Username, userId]);
        }

        // Fetch updated user data
        const [updatedUsers] = await db.query('SELECT UserID, Username, Email, UserRole FROM user WHERE UserID = ?', [userId]);
        const updatedUser = updatedUsers[0];

        res.status(200).json({ 
            message: 'User profile updated successfully.',
            user: {
                id: updatedUser.UserID,
                username: updatedUser.Username,
                email: updatedUser.Email,
                role: updatedUser.UserRole
            }
        });

    } catch (error) {
        console.error('Error updating user:', error);
        res.status(500).json({ 
            message: 'Failed to update user profile due to a server error.', 
            error: error.message 
        });
    }
};

// Function to delete a user by ID (Admin only)
exports.deleteUser = async (req, res) => {
    const userId = req.params.id;

    // IMPORTANT: In a real app, Admins should NOT be able to delete themselves.
    // You could add: if (req.user.id == userId) return res.status(403)...

    const sql = 'DELETE FROM user WHERE UserID = ?';

    try {
        const [result] = await db.query(sql, [userId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: `User with ID ${userId} not found.` });
        }

        res.status(200).json({ 
            message: `User ${userId} deleted successfully.`,
            deletedID: userId
        });
    } catch (error) {
        console.error('Error deleting user:', error);
        // Handle foreign key constraint failure if the user is a ProjectLead
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
             return res.status(409).json({ 
                message: `Cannot delete User ${userId} because they are associated with existing projects or tasks.`,
                tip: 'Reassign or delete the associated records first.'
            });
        }
        res.status(500).json({ 
            message: 'Failed to delete user due to a server error.', 
            error: error.message 
        });
    }
};