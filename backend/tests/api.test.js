const test = require('node:test');
const assert = require('node:assert/strict');
const { setPool } = require('../config/db');
const { createInMemoryMysqlPool } = require('../config/inMemoryMysqlFallback');
const { createApp } = require('../server');

let server;
let baseUrl;

const sampleStudent = {
  full_name: 'Aarav Sharma',
  date_of_birth: '2004-05-14',
  gender: 'Male',
  email: 'aarav.sharma@courseflow.edu',
  mobile_number: '+91 9876543210',
  department: 'Computer Science',
  course: 'B.Tech Computer Science',
  year_of_study: '2nd Year',
  semester: 'Semester 4',
  register_number: 'REG2026CS001',
  address: '42 Innovation Park, Tech Avenue',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
  guardian_name: 'Rajesh Sharma',
  guardian_contact: '+91 9876501234',
  admission_date: '2025-08-01',
  status: 'Active',
};

test.before(async () => {
  setPool(createInMemoryMysqlPool());
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://localhost:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('MySQL Student REST API: CRUD, validation, duplicate prevention, search, and stats', async () => {
  // 1. Health endpoint
  const healthRes = await fetch(`${baseUrl}/health`);
  assert.equal(healthRes.status, 200);
  const healthBody = await healthRes.json();
  assert.equal(healthBody.database.engine, 'mysql');

  // 2. Invalid payload returns 400 with field errors
  const badRes = await fetch(`${baseUrl}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ full_name: 'A', email: 'bad-email' }),
  });
  assert.equal(badRes.status, 400);
  const badBody = await badRes.json();
  assert.ok(badBody.errors.email);

  // 3. Create student (201)
  const createRes = await fetch(`${baseUrl}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sampleStudent),
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.match(created.data.student_id, /^STU-\d{4}-0001$/);
  const id = created.data.id;

  // 4. Duplicate email, register_number & student_id return 409
  const dupRes = await fetch(`${baseUrl}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sampleStudent),
  });
  assert.equal(dupRes.status, 409);

  const dupSidRes = await fetch(`${baseUrl}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...sampleStudent,
      student_id: created.data.student_id,
      email: 'unique.student@courseflow.edu',
      register_number: 'REG2026CS999',
    }),
  });
  assert.equal(dupSidRes.status, 409);
  assert.ok((await dupSidRes.json()).errors.student_id);

  // 5. Retrieve all & search
  const listRes = await fetch(`${baseUrl}/students?page=1&limit=10`);
  assert.equal(listRes.status, 200);
  assert.equal((await listRes.json()).data.length, 1);

  const searchRes = await fetch(`${baseUrl}/students/search?query=REG2026CS001`);
  assert.equal(searchRes.status, 200);
  assert.equal((await searchRes.json()).data.length, 1);

  // 6. Get by ID & 404 check
  const oneRes = await fetch(`${baseUrl}/students/${id}`);
  assert.equal(oneRes.status, 200);
  assert.equal((await oneRes.json()).data.full_name, 'Aarav Sharma');

  const notFoundRes = await fetch(`${baseUrl}/students/99999`);
  assert.equal(notFoundRes.status, 404);

  // 7. Update & status toggle
  const putRes = await fetch(`${baseUrl}/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...sampleStudent, city: 'Mysuru', year_of_study: '3rd Year' }),
  });
  assert.equal(putRes.status, 200);
  assert.equal((await putRes.json()).data.city, 'Mysuru');

  const statusRes = await fetch(`${baseUrl}/students/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'Inactive' }),
  });
  assert.equal(statusRes.status, 200);
  assert.equal((await statusRes.json()).data.status, 'Inactive');

  // 8. Analytics & Stats reflect records
  const statsRes = await fetch(`${baseUrl}/analytics`);
  assert.equal(statsRes.status, 200);
  const statsBody = await statsRes.json();
  assert.equal(statsBody.data.summary.totalStudents, 1);
  assert.equal(statsBody.data.summary.inactiveStudents, 1);

  const legacyStatsRes = await fetch(`${baseUrl}/students/stats`);
  assert.equal(legacyStatsRes.status, 200);

  // 8b. System settings GET & PUT persistence
  const settingsGet = await fetch(`${baseUrl}/settings`);
  assert.equal(settingsGet.status, 200);
  const initialSettings = (await settingsGet.json()).data;
  assert.equal(initialSettings.theme, 'dark');

  const settingsPut = await fetch(`${baseUrl}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      institutionName: 'CourseFlow Demo University',
      academicYear: '2027-2028',
      defaultPageSize: 20,
      theme: 'light',
    }),
  });
  assert.equal(settingsPut.status, 200);
  const updatedSettings = (await settingsPut.json()).data;
  assert.equal(updatedSettings.institutionName, 'CourseFlow Demo University');
  assert.equal(updatedSettings.defaultPageSize, 20);
  assert.equal(updatedSettings.theme, 'light');

  // 9. Delete student permanently
  const delRes = await fetch(`${baseUrl}/students/${id}`, { method: 'DELETE' });
  assert.equal(delRes.status, 200);
  const afterDel = await fetch(`${baseUrl}/students/${id}`);
  assert.equal(afterDel.status, 404);
});

test('Multipart photo upload & Auth (bcrypt + JWT) Create Account without mobile number', async () => {
  const form = new FormData();
  Object.entries({
    ...sampleStudent,
    full_name: 'Diya Menon',
    email: 'diya.menon@courseflow.edu',
    register_number: 'REG2026DS002',
    gender: 'Female',
  }).forEach(([k, v]) => form.append(k, v));

  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );
  form.append('profilePhoto', new Blob([pngBytes], { type: 'image/png' }), 'avatar.png');

  const upRes = await fetch(`${baseUrl}/students`, { method: 'POST', body: form });
  assert.equal(upRes.status, 201);
  const upBody = await upRes.json();
  assert.ok(upBody.data.profile_photo.startsWith('/uploads/student-'));

  await fetch(`${baseUrl}/students/${upBody.data.id}`, { method: 'DELETE' });

  // Auth Register without mobile number + Login + /me
  const regRes = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Meera Nair',
      email: 'meera.nair@courseflow.edu',
      password: 'Password123!',
      dateOfBirth: '2005-03-21',
      gender: 'Female',
      department: 'Computer Science',
      course: 'B.Tech Computer Science',
      yearOfStudy: '1st Year',
      academicSemester: 'Semester 2',
      registerNumber: 'REG2026CS777',
      address: '12 Palm Grove',
      city: 'Kochi',
      state: 'Kerala',
      pincode: '682001',
      parentName: 'Suresh Nair',
      admissionDate: '2026-08-01',
    }),
  });
  assert.equal(regRes.status, 201);
  const regBody = await regRes.json();
  assert.ok(regBody.data.token);
  assert.equal(regBody.data.user.student.mobile_number, '');

  const loginRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'meera.nair@courseflow.edu', password: 'Password123!' }),
  });
  assert.equal(loginRes.status, 200);
  const loginBody = await loginRes.json();

  const meRes = await fetch(`${baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${loginBody.data.token}` },
  });
  assert.equal(meRes.status, 200);
  assert.equal((await meRes.json()).data.email, 'meera.nair@courseflow.edu');
});
