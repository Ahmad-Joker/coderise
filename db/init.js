// db/init.js — run once with `npm run init-db`
// Creates the database (if missing), runs schema.sql, and creates a default admin user.

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function main() {
  const dbName = process.env.DB_NAME || 'coderise';

  // Step 1: connect WITHOUT picking a database, so we can CREATE DATABASE
  const root = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });
  console.log('✓ Connected to MySQL server');

  await root.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4`);
  console.log(`✓ Database \`${dbName}\` ready`);
  await root.end();

  // Step 2: connect to that database and run schema.sql
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: dbName,
    multipleStatements: true,
  });

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  await conn.query(schema);
  console.log('✓ Schema and seed data loaded');

  // Step 3: create default admin user (idempotent)
  // Credentials come from environment variables so they are never hardcoded.
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@coderise.local';
  const adminPassword = process.env.ADMIN_PASSWORD || null;

  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    console.warn('⚠  ADMIN_EMAIL / ADMIN_PASSWORD not set in .env — falling back to defaults.');
    console.warn('   Set these variables before running in production!');
  }

  const finalPassword = adminPassword || 'admin123';

  const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (existing.length === 0) {
    const hash = await bcrypt.hash(finalPassword, 10);
    await conn.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      ['Admin', adminEmail, hash, 'admin']
    );
    console.log(`✓ Default admin created`);
    console.log(`  email:    ${adminEmail}`);
    if (!adminPassword) {
      console.log(`  password: admin123  ← CHANGE THIS before going live!`);
    } else {
      console.log(`  password: (from ADMIN_PASSWORD env var)`);
    }
  } else {
    console.log('✓ Admin user already exists, skipped');
  }

  await conn.end();
  console.log('\n✓ Done. Run `npm start` to launch the server.');
}

main().catch((err) => {
  console.error('✗ Init failed:', err.message);
  if (err.code === 'ECONNREFUSED') {
    console.error('\nIs MySQL running? If you installed XAMPP, open the XAMPP control panel and click Start next to MySQL.');
  }
  if (err.code === 'ER_ACCESS_DENIED_ERROR') {
    console.error('\nWrong DB_USER or DB_PASSWORD in your .env file. For XAMPP, the default is user=root with no password.');
  }
  process.exit(1);
});
