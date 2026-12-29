// db/pool.js — shared MySQL connection pool
// Every route that talks to the database imports `db` from here.

const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'coderise',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Allow multiple statements so we can run schema.sql in one go on init
  multipleStatements: true,
});

module.exports = pool;
