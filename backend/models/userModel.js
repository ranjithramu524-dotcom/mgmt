const { getPool } = require('../config/db');

async function findUserByEmail(email) {
  const pool = getPool();
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [
    String(email).trim().toLowerCase(),
  ]);
  return rows[0] || null;
}

async function findUserById(id) {
  const pool = getPool();
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function createUser({ full_name, email, password_hash, role = 'Student', student_ref_id = null }) {
  const pool = getPool();
  const [result] = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role, student_ref_id)
     VALUES (?, ?, ?, ?, ?)`,
    [
      String(full_name).trim(),
      String(email).trim().toLowerCase(),
      password_hash,
      role,
      student_ref_id,
    ]
  );
  return findUserById(result.insertId);
}

module.exports = { findUserByEmail, findUserById, createUser };
