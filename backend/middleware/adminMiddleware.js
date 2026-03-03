// This middleware runs AFTER the protect middleware, which attaches req.user
const admin = (req, res, next) => {
    // 1. Check if the user object exists (already done by 'protect')
    // 2. Check if the user's role is 'Admin' (case-sensitive, based on your DB enum)
    if (req.user && req.user.role === 'Admin') {
        // User is an Admin, proceed to the next handler
        next();
    } else {
        // User is authenticated but is not an Admin (e.g., 'Member')
        res.status(403).json({ 
            message: 'Not authorized as an administrator. Access forbidden.' 
        });
    }
};

module.exports = { admin };