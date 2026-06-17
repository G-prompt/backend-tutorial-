import pool from '../db.js';

async function createTable() {
  const sql = `
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
  `;

  try {
    await pool.query(sql);
    console.log('Users table created or already exists');
    process.exit(0);
  } catch (err) {
    console.error('Error creating users table', err);
    process.exit(1);
  }
}

createTable();
