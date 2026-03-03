const mysql = require('mysql2');

// Create a connection pool using the environment variables
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Convert the pool methods to use Promises
const promisePool = pool.promise();

// Export the pool so we can use it in our controllers/routes
module.exports = promisePool;