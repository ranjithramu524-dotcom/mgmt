const fs = require('fs');
const path = require('path');

function createInMemoryMysqlPool({ persistFile = null } = {}) {
  let nextStudentPk = 1;
  let nextUserPk = 1;
  let students = [];
  let users = [];
  let counters = new Map();
  let systemSettings = {
    id: 1,
    institution_name: 'CourseFlow Institute of Technology',
    academic_year: '2026-2027',
    default_page_size: 10,
    theme: 'dark',
    updated_at: new Date().toISOString(),
  };

  if (persistFile && fs.existsSync(persistFile)) {
    try {
      const saved = JSON.parse(fs.readFileSync(persistFile, 'utf8'));
      students = Array.isArray(saved.students) ? saved.students : [];
      users = Array.isArray(saved.users) ? saved.users : [];
      counters = new Map(Array.isArray(saved.counters) ? saved.counters : []);
      if (saved.systemSettings) systemSettings = saved.systemSettings;
      nextStudentPk = Number(saved.nextStudentPk) || students.length + 1;
      nextUserPk = Number(saved.nextUserPk) || users.length + 1;
    } catch {
      // ignore corrupt fallback file
    }
  }

  function flushToDisk() {
    if (!persistFile) return;
    try {
      fs.writeFileSync(
        persistFile,
        JSON.stringify(
          {
            nextStudentPk,
            nextUserPk,
            students,
            users,
            counters: Array.from(counters.entries()),
            systemSettings,
          },
          null,
          2
        )
      );
    } catch {
      // ignore disk write errors
    }
  }

  function matchStudents(whereSql, params) {
    let idx = 0;
    let list = [...students];
    if (!whereSql) return list;

    const checks = [];
    if (whereSql.includes('department = ?')) checks.push(['department', params[idx++]]);
    if (whereSql.includes('course = ?')) checks.push(['course', params[idx++]]);
    if (whereSql.includes('year_of_study = ?')) checks.push(['year_of_study', params[idx++]]);
    if (whereSql.includes('gender = ?')) checks.push(['gender', params[idx++]]);
    if (whereSql.includes('status = ?')) checks.push(['status', params[idx++]]);

    for (const [field, val] of checks) {
      list = list.filter((s) => s[field] === val);
    }

    if (whereSql.includes('full_name LIKE ?')) {
      const term = String(params[idx]).replace(/%/g, '').toLowerCase();
      list = list.filter((s) =>
        [s.full_name, s.student_id, s.register_number, s.email, s.department, s.mobile_number]
          .join(' ')
          .toLowerCase()
          .includes(term)
      );
    }
    return list;
  }

  const executor = {
    async query(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();

      if (normalized.startsWith('SELECT seq_value FROM student_counters')) {
        const val = counters.get(params[0]);
        return [val !== undefined ? [{ seq_value: val }] : []];
      }
      if (normalized.startsWith('INSERT INTO student_counters')) {
        const key = params[0];
        const nextVal = (counters.get(key) || 0) + 1;
        counters.set(key, nextVal);
        flushToDisk();
        return [{ affectedRows: 1, insertId: nextVal }];
      }

      if (normalized.startsWith('SELECT id FROM students WHERE student_id = ? AND id <> ?')) {
        return [
          students
            .filter((s) => s.student_id === params[0] && s.id !== params[1])
            .map((s) => ({ id: s.id })),
        ];
      }
      if (normalized.startsWith('SELECT id FROM students WHERE student_id = ?')) {
        return [students.filter((s) => s.student_id === params[0]).map((s) => ({ id: s.id }))];
      }
      if (normalized.startsWith('SELECT id FROM students WHERE email = ? AND id <> ?')) {
        return [
          students
            .filter((s) => s.email === params[0] && s.id !== params[1])
            .map((s) => ({ id: s.id })),
        ];
      }
      if (normalized.startsWith('SELECT id FROM students WHERE email = ?')) {
        return [students.filter((s) => s.email === params[0]).map((s) => ({ id: s.id }))];
      }
      if (normalized.startsWith('SELECT id FROM students WHERE register_number = ? AND id <> ?')) {
        return [
          students
            .filter((s) => s.register_number === params[0] && s.id !== params[1])
            .map((s) => ({ id: s.id })),
        ];
      }
      if (normalized.startsWith('SELECT id FROM students WHERE register_number = ?')) {
        return [
          students.filter((s) => s.register_number === params[0]).map((s) => ({ id: s.id })),
        ];
      }

      if (normalized.startsWith('INSERT INTO students')) {
        const now = new Date().toISOString();
        const row = {
          id: nextStudentPk++,
          student_id: params[0],
          full_name: params[1],
          profile_photo: params[2],
          date_of_birth: params[3],
          gender: params[4],
          email: params[5],
          mobile_number: params[6],
          department: params[7],
          course: params[8],
          year_of_study: params[9],
          semester: params[10],
          register_number: params[11],
          address: params[12],
          city: params[13],
          state: params[14],
          pincode: params[15],
          guardian_name: params[16],
          guardian_contact: params[17],
          admission_date: params[18],
          status: params[19],
          created_at: now,
          updated_at: now,
        };
        students.push(row);
        flushToDisk();
        return [{ insertId: row.id }];
      }

      if (normalized.startsWith('SELECT * FROM students WHERE id = ? OR student_id = ?')) {
        return [students.filter((s) => s.id === params[0] || s.student_id === params[1])];
      }
      if (normalized.startsWith('SELECT * FROM students WHERE id = ?')) {
        return [students.filter((s) => s.id === params[0])];
      }
      if (normalized.startsWith('SELECT * FROM students WHERE student_id = ?')) {
        return [students.filter((s) => s.student_id === params[0])];
      }

      if (normalized.startsWith('SELECT COUNT(*) AS total FROM students')) {
        const wherePart = normalized.includes('WHERE ') ? normalized.split('WHERE ')[1] : '';
        return [[{ total: matchStudents(wherePart, params).length }]];
      }
      if (normalized.includes('FROM students') && normalized.includes('LIMIT ? OFFSET ?')) {
        const whereMatch = normalized.match(/WHERE (.*?) ORDER BY/);
        const wherePart = whereMatch ? whereMatch[1] : '';
        const filterParams = params.slice(0, params.length - 2);
        const limit = params[params.length - 2];
        const offset = params[params.length - 1];
        const matched = matchStudents(wherePart, filterParams);
        return [matched.slice(offset, offset + limit)];
      }

      if (normalized.includes('FROM students WHERE full_name LIKE ?')) {
        const term = String(params[0]).replace(/%/g, '').toLowerCase();
        const limit = params[params.length - 1];
        const matched = students.filter((s) =>
          [s.full_name, s.student_id, s.register_number, s.email, s.department]
            .join(' ')
            .toLowerCase()
            .includes(term)
        );
        return [matched.slice(0, limit)];
      }
      if (normalized.startsWith('SELECT * FROM students ORDER BY created_at DESC, id DESC LIMIT ?')) {
        const limit = params[0];
        return [[...students].reverse().slice(0, limit)];
      }

      if (normalized.startsWith('UPDATE students SET full_name = ?')) {
        const targetId = params[params.length - 1];
        const target = students.find((s) => s.id === targetId);
        if (target) {
          Object.assign(target, {
            full_name: params[0],
            profile_photo: params[1],
            date_of_birth: params[2],
            gender: params[3],
            email: params[4],
            mobile_number: params[5],
            department: params[6],
            course: params[7],
            year_of_study: params[8],
            semester: params[9],
            register_number: params[10],
            address: params[11],
            city: params[12],
            state: params[13],
            pincode: params[14],
            guardian_name: params[15],
            guardian_contact: params[16],
            admission_date: params[17],
            status: params[18],
            student_id: params[19] || target.student_id,
            updated_at: new Date().toISOString(),
          });
          flushToDisk();
        }
        return [{ affectedRows: target ? 1 : 0 }];
      }

      if (normalized.startsWith('UPDATE students SET status = ?')) {
        const target = students.find((s) => s.id === params[1]);
        if (target) {
          target.status = params[0];
          target.updated_at = new Date().toISOString();
          flushToDisk();
        }
        return [{ affectedRows: target ? 1 : 0 }];
      }

      if (normalized.startsWith('DELETE FROM students WHERE id = ?')) {
        const idx = students.findIndex((s) => s.id === params[0]);
        if (idx >= 0) {
          students.splice(idx, 1);
          flushToDisk();
        }
        return [{ affectedRows: idx >= 0 ? 1 : 0 }];
      }

      if (normalized.includes('AS totalStudents')) {
        return [[{
          totalStudents: students.length,
          activeStudents: students.filter((s) => s.status === 'Active').length,
          inactiveStudents: students.filter((s) => s.status === 'Inactive').length,
          recentlyRegisteredCount: students.length,
          recentlyRegistered7d: students.length,
        }]];
      }
      if (normalized.startsWith('SELECT gender, COUNT(*) AS count FROM students')) {
        const map = new Map();
        students.forEach((s) => map.set(s.gender, (map.get(s.gender) || 0) + 1));
        return [Array.from(map.entries()).map(([gender, count]) => ({ gender, count }))];
      }
      if (normalized.includes('FROM students GROUP BY department')) {
        const map = new Map();
        students.forEach((s) => {
          const entry = map.get(s.department) || { department: s.department, count: 0, active: 0 };
          entry.count += 1;
          if (s.status === 'Active') entry.active += 1;
          map.set(s.department, entry);
        });
        return [Array.from(map.values())];
      }
      if (normalized.startsWith('SELECT course, COUNT(*)')) {
        const map = new Map();
        students.forEach((s) => map.set(s.course, (map.get(s.course) || 0) + 1));
        return [Array.from(map.entries()).map(([course, count]) => ({ course, count }))];
      }
      if (normalized.includes('AS yearOfStudy, COUNT(*)')) {
        const map = new Map();
        students.forEach((s) => map.set(s.year_of_study, (map.get(s.year_of_study) || 0) + 1));
        return [Array.from(map.entries()).map(([yearOfStudy, count]) => ({ yearOfStudy, count }))];
      }
      if (normalized.startsWith('SELECT * FROM students ORDER BY updated_at DESC')) {
        return [[...students].reverse().slice(0, 8)];
      }
      if (normalized.startsWith('SELECT created_at, admission_date FROM students')) {
        return [students.map((s) => ({ created_at: s.created_at, admission_date: s.admission_date }))];
      }

      if (normalized.startsWith('SELECT * FROM users WHERE email = ?')) {
        return [users.filter((u) => u.email === params[0])];
      }
      if (normalized.startsWith('SELECT * FROM users WHERE id = ?')) {
        return [users.filter((u) => u.id === params[0])];
      }
      if (normalized.startsWith('INSERT INTO users')) {
        const u = {
          id: nextUserPk++,
          full_name: params[0],
          email: params[1],
          password_hash: params[2],
          role: params[3],
          student_ref_id: params[4],
        };
        users.push(u);
        flushToDisk();
        return [{ insertId: u.id }];
      }

      if (normalized.startsWith('SELECT * FROM system_settings WHERE id = 1')) {
        return [[systemSettings]];
      }
      if (normalized.startsWith('INSERT IGNORE INTO system_settings')) {
        return [{ affectedRows: 0 }];
      }
      if (normalized.startsWith('INSERT INTO system_settings')) {
        systemSettings = {
          id: 1,
          institution_name: params[0],
          academic_year: params[1],
          default_page_size: Number(params[2]) || 10,
          theme: params[3] === 'light' ? 'light' : 'dark',
          updated_at: new Date().toISOString(),
        };
        flushToDisk();
        return [{ affectedRows: 1 }];
      }

      return [[]];
    },
    async beginTransaction() {},
    async commit() {},
    async rollback() {},
    release() {},
  };

  return {
    query: executor.query.bind(executor),
    async getConnection() {
      return executor;
    },
  };
}

module.exports = { createInMemoryMysqlPool };
