import mysql from 'mysql2/promise'
import dotenv from 'dotenv/config'

const pool = mysql.createPool({
    host:process.env.DB_HOST || "localhost",
    user:process.env.DB_USER || "root",
    password:process.env.DB_PASSWORD,
    database:process.env.DB_NAME || "db_kasir05",
    port:process.env.DB_PORT || 3319,
    waitForConnections: true,
    queueLimit: 0,
    connectionLimit: 10
});

export default pool;