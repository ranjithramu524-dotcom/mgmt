# CourseFlow SIS — Student Registration & Management System (React + Express + MySQL)

A full-stack Student Registration and Management System built with **React.js**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MySQL (`mysql2/promise`)**.

---

## Project Structure

```text
management/
├── backend/
│   ├── config/
│   │   └── db.js                   # mysql2/promise connection pool & schema bootstrap
│   ├── controllers/
│   │   ├── authController.js       # JWT + bcrypt login & account creation
│   │   ├── settingsController.js   # Persisted UI & institution preferences
│   │   └── studentController.js    # Student CRUD, search, and SQL dashboard stats
│   ├── database/
│   │   └── schema.sql              # Complete MySQL database & tables script
│   ├── middleware/
│   │   ├── errorHandler.js         # Centralized Express & MySQL error handler
│   │   ├── upload.js               # Multer profile photo upload middleware
│   │   └── validation.js           # express-validator rules & input normalizer
│   ├── models/
│   │   ├── settingsModel.js        # Persisted MySQL system_settings queries
│   │   ├── studentModel.js         # Parameterized SQL queries & aggregations
│   │   └── userModel.js            # Parameterized SQL user queries
│   ├── postman/
│   │   └── Student_Management_REST_API.postman_collection.json
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── settingsRoutes.js
│   │   └── studentRoutes.js
│   ├── tests/
│   │   └── api.test.js
│   ├── uploads/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/api.js         # Axios REST client & MySQL snake_case adapter
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── .env.example
├── package.json
└── README.md
```

---

## 1. MySQL Database Configuration

1. Ensure **MySQL Server** (8.0+ / MariaDB 10.6+) is installed and running on `127.0.0.1:3306`.
2. Run the SQL script at `backend/database/schema.sql` in MySQL Workbench or CLI:
   ```bash
   mysql -u root -p < backend/database/schema.sql
   ```
   *(The backend also verifies connectivity on startup and runs `CREATE DATABASE IF NOT EXISTS` / `CREATE TABLE IF NOT EXISTS` automatically when the configured MySQL user has schema privileges.)*

3. Configure `backend/.env` (copy from `backend/.env.example`):
   ```env
   PORT=5000
   NODE_ENV=development

   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=student_management_db

   FRONTEND_URL=http://localhost:5173
   JWT_SECRET=replace_with_a_strong_random_secret
   JWT_EXPIRES_IN=7d
   MAX_FILE_SIZE_MB=5
   ```

---

## 2. Installation & Running Commands

### Install Dependencies
```bash
npm run install:all
```

### Start Backend API (`http://localhost:5000`)
```bash
npm run dev:backend
# or production:
npm run start:backend
```

### Start React Frontend (`http://localhost:5173`)
```bash
npm run dev:frontend
```

### Build & Serve Combined Single-Origin App (`http://localhost:5000`)
```bash
npm start
```

---

## 3. REST API Documentation

| Method | Endpoint | Description | Status Codes |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Express & MySQL pool health check | `200`, `503` |
| `POST` | `/api/students` | Register student (auto `STU-YYYY-XXXX`, Multer photo) | `201`, `400`, `409` |
| `GET` | `/api/students` | Paginated, filtered, sorted students | `200` |
| `GET` | `/api/students/search?query=` | Search by name, `student_id`, `register_number`, or `email` | `200` |
| `GET` | `/api/analytics` | Real-time MySQL dashboard & enrollment analytics | `200` |
| `GET` | `/api/students/stats` | Alias for dashboard & enrollment analytics | `200` |
| `GET` | `/api/settings` | Fetch persisted institution & theme settings | `200` |
| `PUT` | `/api/settings` | Save institution, academic year, page size & theme | `200` |
| `GET` | `/api/students/next-id` | Preview next auto-generated Student ID | `200` |
| `GET` | `/api/students/:id` | Retrieve single student by `id` or `student_id` | `200`, `404` |
| `PUT` | `/api/students/:id` | Update student & `updated_at` timestamp | `200`, `400`, `404`, `409` |
| `PATCH` | `/api/students/:id/status` | Toggle or set `Active` / `Inactive` | `200`, `400`, `404` |
| `DELETE` | `/api/students/:id` | Permanently delete student from MySQL | `200`, `404` |
| `POST` | `/api/auth/register` | Create login account + student record (no mobile required) | `201`, `400`, `409` |
| `POST` | `/api/auth/login` | Authenticate with `bcrypt` and issue JWT | `200`, `400`, `401` |
| `GET` | `/api/auth/me` | Verify Bearer JWT and return profile | `200`, `401` |

---

## 4. Postman API Testing Instructions

1. Open **Postman** → **Import** → select `backend/postman/Student_Management_REST_API.postman_collection.json`.
2. Ensure the collection variable `baseUrl` is set to `http://localhost:5000`.
3. Run requests in order (or use **Collection Runner**):
   1. **Register Student** (`POST /api/students`) — automatically saves the returned `id` into `{{createdStudentId}}` and verifies `201 Created`.
   2. **Get All Students** (`GET /api/students`) — verifies `200 OK` and `pagination`.
   3. **Get Student by ID** (`GET /api/students/{{createdStudentId}}`) — verifies `200 OK`.
   4. **Search Students** (`GET /api/students/search?query=REG2026CS001`) — verifies `200 OK`.
   5. **Update Student** (`PUT /api/students/{{createdStudentId}}`) — verifies `200 OK` and updated fields.
   6. **Delete Student** (`DELETE /api/students/{{createdStudentId}}`) — verifies `200 OK`.

---

## 5. Tests & Production Build

```bash
# Backend API integration tests
npm run test:backend

# Frontend production build
npm run build:frontend
```
