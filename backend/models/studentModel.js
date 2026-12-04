const { getPool } = require('../config/db');

const SORT_COLUMN_MAP = {
  fullName: 'full_name',
  full_name: 'full_name',
  createdAt: 'created_at',
  created_at: 'created_at',
  admissionDate: 'admission_date',
  admission_date: 'admission_date',
  studentId: 'student_id',
  student_id: 'student_id',
  registerNumber: 'register_number',
  register_number: 'register_number',
  department: 'department',
};

function formatDateOnly(val) {
  if (!val) return null;
  if (val instanceof Date) {
    return val.toISOString().split('T')[0];
  }
  const str = String(val);
  return str.includes('T') ? str.split('T')[0] : str;
}

function mapStudentRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    student_id: row.student_id,
    full_name: row.full_name,
    profile_photo: row.profile_photo || '',
    date_of_birth: formatDateOnly(row.date_of_birth),
    gender: row.gender,
    email: row.email,
    mobile_number: row.mobile_number || '',
    department: row.department,
    course: row.course,
    year_of_study: row.year_of_study,
    semester: row.semester,
    register_number: row.register_number,
    address: row.address,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    guardian_name: row.guardian_name,
    guardian_contact: row.guardian_contact || '',
    admission_date: formatDateOnly(row.admission_date),
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function formatStudentId(year, seq) {
  return `STU-${year}-${String(seq).padStart(4, '0')}`;
}

async function peekNextStudentId() {
  const pool = getPool();
  const year = new Date().getFullYear();
  const key = `student_id_${year}`;
  const [rows] = await pool.query(
    'SELECT seq_value FROM student_counters WHERE counter_key = ? LIMIT 1',
    [key]
  );
  const nextSeq = rows.length ? Number(rows[0].seq_value) + 1 : 1;
  return formatStudentId(year, nextSeq);
}

async function generateNextStudentId(conn) {
  const executor = conn || getPool();
  const year = new Date().getFullYear();
  const key = `student_id_${year}`;

  await executor.query(
    `INSERT INTO student_counters (counter_key, seq_value)
     VALUES (?, 1)
     ON DUPLICATE KEY UPDATE seq_value = LAST_INSERT_ID(seq_value + 1)`,
    [key]
  );

  const [rows] = await executor.query(
    'SELECT seq_value FROM student_counters WHERE counter_key = ? LIMIT 1',
    [key]
  );
  const seq = rows.length ? Number(rows[0].seq_value) : 1;
  return formatStudentId(year, seq);
}

async function findDuplicateFields(email, registerNumber, excludeNumericId = null, studentId = null) {
  const pool = getPool();
  const errors = {};

  if (studentId && String(studentId).trim()) {
    const cleanStudentId = String(studentId).trim().toUpperCase();
    const sidSql = excludeNumericId
      ? 'SELECT id FROM students WHERE student_id = ? AND id <> ? LIMIT 1'
      : 'SELECT id FROM students WHERE student_id = ? LIMIT 1';
    const sidParams = excludeNumericId ? [cleanStudentId, excludeNumericId] : [cleanStudentId];
    const [sidRows] = await pool.query(sidSql, sidParams);
    if (sidRows.length > 0) {
      errors.student_id = 'This Student ID is already assigned to another student';
    }
  }

  const emailSql = excludeNumericId
    ? 'SELECT id FROM students WHERE email = ? AND id <> ? LIMIT 1'
    : 'SELECT id FROM students WHERE email = ? LIMIT 1';
  const emailParams = excludeNumericId
    ? [email.toLowerCase(), excludeNumericId]
    : [email.toLowerCase()];

  const [emailRows] = await pool.query(emailSql, emailParams);
  if (emailRows.length > 0) {
    errors.email = 'This email address is already registered';
  }

  const regSql = excludeNumericId
    ? 'SELECT id FROM students WHERE register_number = ? AND id <> ? LIMIT 1'
    : 'SELECT id FROM students WHERE register_number = ? LIMIT 1';
  const regParams = excludeNumericId
    ? [registerNumber.toUpperCase(), excludeNumericId]
    : [registerNumber.toUpperCase()];

  const [regRows] = await pool.query(regSql, regParams);
  if (regRows.length > 0) {
    errors.register_number = 'This register number is already assigned to another student';
  }

  return errors;
}

async function createStudent(data) {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let studentId = data.student_id ? String(data.student_id).trim().toUpperCase() : '';
    if (!studentId) {
      studentId = await generateNextStudentId(conn);
      // Guard against pre-existing custom IDs
      let [existsRows] = await conn.query(
        'SELECT id FROM students WHERE student_id = ? LIMIT 1',
        [studentId]
      );
      while (existsRows.length > 0) {
        studentId = await generateNextStudentId(conn);
        [existsRows] = await conn.query(
          'SELECT id FROM students WHERE student_id = ? LIMIT 1',
          [studentId]
        );
      }
    }

    const [insertResult] = await conn.query(
      `INSERT INTO students (
        student_id, full_name, profile_photo, date_of_birth, gender,
        email, mobile_number, department, course, year_of_study,
        semester, register_number, address, city, state, pincode,
        guardian_name, guardian_contact, admission_date, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        studentId,
        data.full_name,
        data.profile_photo || '',
        data.date_of_birth,
        data.gender,
        data.email.toLowerCase(),
        data.mobile_number || '',
        data.department,
        data.course,
        data.year_of_study,
        data.semester,
        data.register_number.toUpperCase(),
        data.address,
        data.city,
        data.state,
        data.pincode,
        data.guardian_name,
        data.guardian_contact || '',
        data.admission_date,
        data.status || 'Active',
      ]
    );

    await conn.commit();
    const [rows] = await pool.query('SELECT * FROM students WHERE id = ? LIMIT 1', [
      insertResult.insertId,
    ]);
    return mapStudentRow(rows[0]);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

function buildWhereClause(filters) {
  const clauses = [];
  const params = [];

  if (filters.department && filters.department !== 'All') {
    clauses.push('department = ?');
    params.push(filters.department);
  }
  if (filters.course && filters.course !== 'All') {
    clauses.push('course = ?');
    params.push(filters.course);
  }
  if (filters.year_of_study && filters.year_of_study !== 'All') {
    clauses.push('year_of_study = ?');
    params.push(filters.year_of_study);
  }
  if (filters.gender && filters.gender !== 'All') {
    clauses.push('gender = ?');
    params.push(filters.gender);
  }
  if (filters.status && filters.status !== 'All') {
    clauses.push('status = ?');
    params.push(filters.status);
  }
  if (filters.search && String(filters.search).trim() !== '') {
    const likePattern = `%${String(filters.search).trim()}%`;
    clauses.push(
      '(full_name LIKE ? OR student_id LIKE ? OR register_number LIKE ? OR email LIKE ? OR department LIKE ? OR mobile_number LIKE ?)'
    );
    params.push(likePattern, likePattern, likePattern, likePattern, likePattern, likePattern);
  }

  return {
    whereSql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

async function findStudents(queryOptions = {}) {
  const pool = getPool();
  const page = Math.max(1, parseInt(queryOptions.page, 10) || 1);
  const limit = Math.min(1000, Math.max(1, parseInt(queryOptions.limit, 10) || 10));
  const sortCol = SORT_COLUMN_MAP[queryOptions.sortBy] || 'created_at';
  const sortDir = String(queryOptions.sortOrder).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  const { whereSql, params } = buildWhereClause(queryOptions);

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM students ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const offset = (safePage - 1) * limit;

  const [rows] = await pool.query(
    `SELECT * FROM students ${whereSql} ORDER BY ${sortCol} ${sortDir}, id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    students: rows.map(mapStudentRow),
    pagination: {
      total,
      page: safePage,
      limit,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
  };
}

async function searchStudents(queryText, limit = 20) {
  const pool = getPool();
  const clean = String(queryText || '').trim();
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  if (!clean) {
    const [rows] = await pool.query(
      'SELECT * FROM students ORDER BY created_at DESC, id DESC LIMIT ?',
      [safeLimit]
    );
    return rows.map(mapStudentRow);
  }

  const pattern = `%${clean}%`;
  const [rows] = await pool.query(
    `SELECT * FROM students
     WHERE full_name LIKE ?
        OR student_id LIKE ?
        OR register_number LIKE ?
        OR email LIKE ?
        OR department LIKE ?
     ORDER BY created_at DESC, id DESC
     LIMIT ?`,
    [pattern, pattern, pattern, pattern, pattern, safeLimit]
  );
  return rows.map(mapStudentRow);
}

async function findStudentById(idOrCode) {
  const pool = getPool();
  const raw = String(idOrCode || '').trim();
  if (/^\d+$/.test(raw)) {
    const [rows] = await pool.query(
      'SELECT * FROM students WHERE id = ? OR student_id = ? LIMIT 1',
      [Number(raw), raw.toUpperCase()]
    );
    return mapStudentRow(rows[0]);
  }
  const [rows] = await pool.query(
    'SELECT * FROM students WHERE student_id = ? LIMIT 1',
    [raw.toUpperCase()]
  );
  return mapStudentRow(rows[0]);
}

async function updateStudent(numericId, data) {
  const pool = getPool();
  await pool.query(
    `UPDATE students SET
      full_name = ?,
      profile_photo = ?,
      date_of_birth = ?,
      gender = ?,
      email = ?,
      mobile_number = ?,
      department = ?,
      course = ?,
      year_of_study = ?,
      semester = ?,
      register_number = ?,
      address = ?,
      city = ?,
      state = ?,
      pincode = ?,
      guardian_name = ?,
      guardian_contact = ?,
      admission_date = ?,
      status = ?,
      student_id = ?,
      updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      data.full_name,
      data.profile_photo,
      data.date_of_birth,
      data.gender,
      data.email.toLowerCase(),
      data.mobile_number || '',
      data.department,
      data.course,
      data.year_of_study,
      data.semester,
      data.register_number.toUpperCase(),
      data.address,
      data.city,
      data.state,
      data.pincode,
      data.guardian_name,
      data.guardian_contact || '',
      data.admission_date,
      data.status || 'Active',
      data.student_id,
      numericId,
    ]
  );

  const [rows] = await pool.query('SELECT * FROM students WHERE id = ? LIMIT 1', [numericId]);
  return mapStudentRow(rows[0]);
}

async function updateStudentStatus(numericId, status) {
  const pool = getPool();
  await pool.query(
    'UPDATE students SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [status, numericId]
  );
  const [rows] = await pool.query('SELECT * FROM students WHERE id = ? LIMIT 1', [numericId]);
  return mapStudentRow(rows[0]);
}

async function deleteStudent(numericId) {
  const pool = getPool();
  const [existing] = await pool.query('SELECT * FROM students WHERE id = ? LIMIT 1', [numericId]);
  if (!existing.length) return null;
  await pool.query('DELETE FROM students WHERE id = ?', [numericId]);
  return mapStudentRow(existing[0]);
}

async function getDashboardStats() {
  const pool = getPool();
  const [
    [summaryRows],
    [genderRows],
    [deptRows],
    [courseRows],
    [yearRows],
    [recentRows],
    [timelineRows],
    [dateRows],
  ] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*) AS totalStudents,
        SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS activeStudents,
        SUM(CASE WHEN status = 'Inactive' THEN 1 ELSE 0 END) AS inactiveStudents,
        SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) AS recentlyRegisteredCount,
        SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS recentlyRegistered7d
      FROM students
    `),
    pool.query('SELECT gender, COUNT(*) AS count FROM students GROUP BY gender'),
    pool.query(`
      SELECT
        department,
        COUNT(*) AS count,
        SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active
      FROM students
      GROUP BY department
      ORDER BY count DESC, department ASC
    `),
    pool.query(
      'SELECT course, COUNT(*) AS count FROM students GROUP BY course ORDER BY count DESC'
    ),
    pool.query(
      'SELECT year_of_study AS yearOfStudy, COUNT(*) AS count FROM students GROUP BY year_of_study ORDER BY year_of_study ASC'
    ),
    pool.query('SELECT * FROM students ORDER BY created_at DESC, id DESC LIMIT 6'),
    pool.query('SELECT * FROM students ORDER BY updated_at DESC, id DESC LIMIT 8'),
    pool.query('SELECT created_at, admission_date FROM students'),
  ]);

  const s = summaryRows[0] || {};
  const genderStats = { Male: 0, Female: 0, Other: 0 };
  genderRows.forEach((row) => {
    if (row.gender && Object.prototype.hasOwnProperty.call(genderStats, row.gender)) {
      genderStats[row.gender] = Number(row.count);
    }
  });

  const now = new Date();
  const monthBuckets = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    monthBuckets.push({ key, label, registrations: 0, admissions: 0 });
  }
  const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));

  dateRows.forEach((row) => {
    if (row.created_at) {
      const d = new Date(row.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (bucketMap.has(key)) bucketMap.get(key).registrations += 1;
    }
    if (row.admission_date) {
      const d = new Date(row.admission_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (bucketMap.has(key)) bucketMap.get(key).admissions += 1;
    }
  });

  return {
    summary: {
      totalStudents: Number(s.totalStudents || 0),
      activeStudents: Number(s.activeStudents || 0),
      inactiveStudents: Number(s.inactiveStudents || 0),
      recentlyRegisteredCount: Number(s.recentlyRegisteredCount || 0),
      recentlyRegistered7d: Number(s.recentlyRegistered7d || 0),
    },
    genderStats,
    departmentStats: deptRows.map((r) => ({
      department: r.department,
      count: Number(r.count),
      active: Number(r.active || 0),
    })),
    courseStats: courseRows.map((r) => ({
      course: r.course,
      count: Number(r.count),
    })),
    yearStats: yearRows.map((r) => ({
      yearOfStudy: r.yearOfStudy,
      count: Number(r.count),
    })),
    registrationTrend: monthBuckets,
    recentStudents: recentRows.map(mapStudentRow),
    activityTimeline: timelineRows.map((r) => ({
      id: r.id,
      student_id: r.student_id,
      full_name: r.full_name,
      department: r.department,
      status: r.status,
      profile_photo: r.profile_photo || '',
      action:
        Math.abs(new Date(r.updated_at) - new Date(r.created_at)) < 3000
          ? 'Registered'
          : 'Updated',
      timestamp: r.updated_at || r.created_at,
    })),
  };
}

module.exports = {
  mapStudentRow,
  peekNextStudentId,
  generateNextStudentId,
  findDuplicateFields,
  createStudent,
  findStudents,
  searchStudents,
  findStudentById,
  updateStudent,
  updateStudentStatus,
  deleteStudent,
  getDashboardStats,
};
