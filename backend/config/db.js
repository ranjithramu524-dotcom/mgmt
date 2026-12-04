const mysql = require('mysql2/promise');
const path = require('path');
const { createInMemoryMysqlPool } = require('./inMemoryMysqlFallback');

let activePool = null;
let dbConnected = false;
let dbEngine = 'mysql';
let lastDbError = null;

function createMysqlPool(overrides = {}) {
  return mysql.createPool({
    host: overrides.host || process.env.DB_HOST || '127.0.0.1',
    port: Number(overrides.port || process.env.DB_PORT) || 3306,
    user: overrides.user || process.env.DB_USER || 'root',
    password:
      overrides.password !== undefined
        ? overrides.password
        : process.env.DB_PASSWORD || '',
    database: overrides.database || process.env.DB_NAME || 'student_management_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: false,
  });
}

function getPool() {
  if (!activePool) {
    activePool = createMysqlPool();
  }
  return activePool;
}

function setPool(customPool) {
  activePool = customPool;
  dbConnected = Boolean(customPool);
  lastDbError = null;
}

async function ensureDatabaseAndTables() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'student_management_db';

  const bootstrapConn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    multipleStatements: true,
  });

  try {
    await bootstrapConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await bootstrapConn.query(`USE \`${dbName.replace(/`/g, '')}\`;`);

    await bootstrapConn.query(`
      CREATE TABLE IF NOT EXISTS students (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        student_id VARCHAR(20) NOT NULL,
        full_name VARCHAR(100) NOT NULL,
        profile_photo VARCHAR(255) NOT NULL DEFAULT '',
        date_of_birth DATE NOT NULL,
        gender ENUM('Male', 'Female', 'Other') NOT NULL,
        email VARCHAR(150) NOT NULL,
        mobile_number VARCHAR(20) NOT NULL DEFAULT '',
        department VARCHAR(100) NOT NULL,
        course VARCHAR(120) NOT NULL,
        year_of_study ENUM('1st Year', '2nd Year', '3rd Year', '4th Year') NOT NULL,
        semester ENUM(
          'Semester 1','Semester 2','Semester 3','Semester 4',
          'Semester 5','Semester 6','Semester 7','Semester 8'
        ) NOT NULL,
        register_number VARCHAR(30) NOT NULL,
        address VARCHAR(255) NOT NULL,
        city VARCHAR(80) NOT NULL,
        state VARCHAR(80) NOT NULL,
        pincode VARCHAR(10) NOT NULL,
        guardian_name VARCHAR(100) NOT NULL,
        guardian_contact VARCHAR(20) NOT NULL DEFAULT '',
        admission_date DATE NOT NULL,
        status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_students_student_id (student_id),
        UNIQUE KEY uq_students_email (email),
        UNIQUE KEY uq_students_register_number (register_number),
        INDEX idx_students_full_name (full_name),
        INDEX idx_students_department (department),
        INDEX idx_students_course (course),
        INDEX idx_students_filters (department, year_of_study, gender, status),
        INDEX idx_students_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bootstrapConn.query(`
      CREATE TABLE IF NOT EXISTS student_counters (
        counter_key VARCHAR(40) NOT NULL,
        seq_value INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (counter_key)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bootstrapConn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        full_name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('Student', 'Admin') NOT NULL DEFAULT 'Student',
        student_ref_id INT UNSIGNED NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_users_email (email),
        CONSTRAINT fk_users_student_ref
          FOREIGN KEY (student_ref_id) REFERENCES students(id)
          ON DELETE SET NULL
          ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bootstrapConn.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        id TINYINT UNSIGNED NOT NULL DEFAULT 1,
        institution_name VARCHAR(150) NOT NULL DEFAULT 'CourseFlow Institute of Technology',
        academic_year VARCHAR(30) NOT NULL DEFAULT '2026-2027',
        default_page_size INT UNSIGNED NOT NULL DEFAULT 10,
        theme ENUM('dark', 'light') NOT NULL DEFAULT 'dark',
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bootstrapConn.query(`
      INSERT IGNORE INTO system_settings (id, institution_name, academic_year, default_page_size, theme)
      VALUES (1, 'CourseFlow Institute of Technology', '2026-2027', 10, 'dark');
    `);
  } finally {
    await bootstrapConn.end();
  }
}

async function verifyDatabaseConnection() {
  try {
    await ensureDatabaseAndTables();
    const pool = getPool();
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    dbConnected = true;
    dbEngine = 'mysql';
    lastDbError = null;
    console.log(
      `MySQL connected: ${process.env.DB_HOST || '127.0.0.1'}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME || 'student_management_db'}`
    );
    return true;
  } catch (err) {
    if (process.env.USE_INMEMORY_MYSQL_FALLBACK === 'true') {
      const persistFile = path.join(__dirname, '..', '.mysql-fallback-data.json');
      activePool = createInMemoryMysqlPool({ persistFile });
      dbConnected = true;
      dbEngine = 'mysql-fallback-store';
      lastDbError = err.message;
      console.warn(
        `MySQL unreachable (${err.message}). Using local persistent SQL fallback store (${persistFile}).`
      );
      return true;
    }
    dbConnected = false;
    lastDbError = err.message;
    console.error('MySQL connection error:', err.message);
    throw err;
  }
}

function getDbStatus() {
  return {
    engine: dbEngine,
    connected: dbConnected,
    readyStateLabel: dbConnected ? 'connected' : 'disconnected',
    database: process.env.DB_NAME || 'student_management_db',
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    lastError: lastDbError,
  };
}

module.exports = {
  getPool,
  setPool,
  createMysqlPool,
  verifyDatabaseConnection,
  getDbStatus,
};
