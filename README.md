# CampusBridge — Placement Drive Registration System

A full-stack, production-ready **Placement Drive Registration System** enabling college students to discover recruitment opportunities, verify CGPA eligibility, register for campus drives, and track application statuses — while empowering placement officers with drive management, real-time analytics, applicant filtering, streamed CSV exports, and relational activity audit logs.

---

## 1. Problem Statement

University campus placements frequently rely on fragmented spreadsheets, email announcements, and manual Google Forms. This leads to:
- Ineligible students accidentally registering for drives below minimum CGPA cutoffs.
- Missed or unclear registration deadlines and duplicate submissions.
- Time-consuming manual filtering, sorting, and status communication for placement cells.
- Lack of centralized recruitment analytics and auditable activity logs.

## 2. Objectives

1. Provide a clean public portal to showcase campus placement opportunities.
2. Enforce strict server-side business rules (CGPA eligibility, deadline checks, duplicate prevention, and role-based access control).
3. Deliver separate, purpose-built dashboards for **Students** and **Placement Officers**.
4. Implement backend engineering following **Backend Development Fundamentals (Modules 1–10)**: Node.js HTTP & Express modular routing, SQLite relational schema & JOIN queries, RESTful validation, JWT authentication & bcrypt hashing, custom middleware & RBAC, async `fs`/Buffer file logging, Node.js Readable/Transform CSV streams, and MongoDB/Mongoose CRUD & aggregations.

---

## 3. Features

### Public Website
- **Landing Page (`/`)**: Hero showcase, live drive metrics from the backend, workflow steps, student & placement cell benefits, about section, and accessible FAQ accordion.
- **Explore Placement Drives (`/drives`)**: Search by company, role, or location; filter by job role, CGPA cutoff, and Open/Closed status; pagination; and drive detail pages (`/drives/:id`).

### Authentication & Security
- **Student Registration (`/register`)**: Full name, email, CGPA (`0–10`), password, and confirm password. Public registration strictly assigns the `student` role (`403` on privilege-escalation attempts).
- **Secure Officer Provisioning**: Placement officer accounts are created via `npm run seed`, the CLI script (`scripts/createOfficer.js`), or the authenticated `POST /api/auth/officers` endpoint.
- **Login (`/login`)**: Password visibility toggle, inline validation after interaction, JWT session persistence, role-based redirects, and automatic expired-token handling.
- **Hardening**: `helmet`, strict `CORS_ORIGIN` whitelist, custom sliding-window rate limiting on auth/API routes, custom recursive NoSQL `$`/`.` injection sanitizer, `bcryptjs` (12 salt rounds), and sanitized error responses.

### Student Dashboard (`/student/*`)
- **Overview**: Welcome banner, current CGPA, total available drives, eligible drives, registered count, and upcoming drives.
- **Available Drives**: Real-time `Eligible` / `Not Eligible` indicators plus server-verified registration (`POST /api/drives/:id/register`) surfacing exact backend validation responses.
- **My Applications**: Searchable, status-filterable history (`Registered`, `Shortlisted`, `Selected`, `Rejected`).
- **Profile**: Verified account metadata and creation timestamp.

### Placement Cell Dashboard (`/officer/*`)
- **Overview**: Live KPI cards and Recharts analytics (`Registrations per Company`, `Drive Distribution`, `Registration Trends`) backed by MongoDB aggregations.
- **Manage Drives**: Create, view, edit, search, filter, paginate, and safely delete placement drives (with native `<dialog>` confirmation and cascade registration cleanup).
- **Registered Students**: Inspect applicants per drive, search by name/email, filter by minimum CGPA or status, sort by CGPA/date/name, update application statuses, and **Export CSV** via Node.js streams (`Readable` + `Transform` + CSV formula-injection neutralization).
- **Provision Officer**: Administer additional placement officer accounts.
- **Audit Logs**: Query relational SQLite audit trails (`LEFT JOIN` between `audit_events` and `audit_actors`).

---

## 4. Technology Stack

### Frontend
- **React 18** + **Vite**
- **Tailwind CSS**
- **React Router DOM**
- **Axios** (centralized client with auth & 401 expiry interceptors)
- **Lucide React**
- **Recharts**

### Backend (Aligned with Backend Development Fundamentals Syllabus)
- **Node.js (`v22.13+` / `v24.14`)** & **`node:http`** server (`Module 1`)
- **Express.js** modular routers & MVC architecture (`Modules 1, 3, 5`)
- **Node SQLite (`node:sqlite`)** relational audit tables, foreign keys, constraints, parameterized queries, and JOINs (`Module 2`)
- **Express Validator** request validation & standardized JSON responses (`Module 3`)
- **JSON Web Tokens (`jsonwebtoken`)** & **`bcryptjs`** (`Module 4`)
- **Custom Middleware**: Auth, RBAC, sliding-window rate limiting, NoSQL sanitization, centralized error handling (`Module 5`)
- **`node:fs/promises` & `node:buffer`**: Async access/error file logging with rotation (`Module 6`)
- **`node:stream` (`Readable`, `Transform`, `pipeline`)**: Streamed CSV applicant export (`Module 7`)
- **MongoDB Atlas & Mongoose**: Schema design, compound unique indexes, CRUD, regex search, sorting, pagination, aggregations (`Modules 8, 9, 10`)
- **Helmet & CORS**

---

## 5. Architecture & Folder Structure

```text
bds_project/
├── backend/
│   ├── config/             # env validation, MongoDB Atlas & SQLite setup
│   ├── controllers/        # MVC route controllers (auth, drives, registrations, analytics, audit)
│   ├── middleware/         # auth, RBAC, validator, sanitizer, rateLimiter, logger, error handlers
│   ├── models/             # Mongoose schemas (User, Drive, Registration) + sqliteAuditModel
│   ├── postman/            # Postman v2.1 API collection
│   ├── routes/             # Modular Express routers
│   ├── scripts/            # idempotent seed.js & createOfficer.js CLI
│   ├── tests/              # node:test unit & supertest API integration suites
│   ├── utils/              # AppError, apiResponse, asyncHandler, jwt, fileLogger, csvStream, regex
│   ├── validators/         # express-validator chains
│   ├── app.js              # Express app & security middleware pipeline
│   ├── server.js           # http.createServer bootstrap & graceful shutdown
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/            # Centralized Axios instance & API services
│   │   ├── components/     # Modals, ConfirmDialog, layouts, skeletons, drive cards, pagination
│   │   ├── context/        # AuthContext & accessible ToastContext
│   │   ├── pages/          # Public, Auth, Student Dashboard, Placement Officer Dashboard
│   │   ├── utils/          # Date & CGPA formatters
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── vercel.json         # SPA routing rewrite for Vercel
│   └── package.json
├── render.yaml             # Render Web Service deployment blueprint
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 6. Database Design

### MongoDB Collections (Mongoose)
1. **`User`**: `name`, `email` (`unique`), `password` (`select: false`, bcrypt hashed), `cgpa` (`0..10` required for students), `role` (`student` | `placement_officer`), `timestamps`.
2. **`Drive`**: `companyName`, `jobRole`, `minimumCGPA` (`0..10`), `registrationDeadline`, `driveDate` (`>= registrationDeadline`), `location`, `description`, `createdBy` (ref `User`), `timestamps`, virtual `isOpen`.
3. **`Registration`**: `studentId` (ref `User`), `driveId` (ref `Drive`), `status` (`Registered` | `Shortlisted` | `Selected` | `Rejected`), `registeredAt`, `timestamps`. Enforces **compound unique index `{ studentId: 1, driveId: 1 }`**.

### SQLite Relational Tables (`backend/data/placement_audit.sqlite`)
1. **`audit_actors`**: `id` (`PRIMARY KEY`), `user_id` (`UNIQUE NOT NULL`), `name`, `email`, `role` (`CHECK` constraint), `updated_at`.
2. **`audit_events`**: `id` (`PRIMARY KEY`), `actor_user_id` (`FOREIGN KEY` referencing `audit_actors(user_id) ON DELETE SET NULL`), `action`, `entity_type`, `entity_id`, `details`, `ip_address`, `created_at`.

---

## 7. API Documentation

Base URL: `/api`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | API, MongoDB & SQLite health status |
| `POST` | `/auth/register` | Public (Rate-limited) | Register student (`role` forced to `student`) |
| `POST` | `/auth/login` | Public (Rate-limited) | Authenticate & receive JWT |
| `GET` | `/auth/me` | Authenticated | Fetch logged-in user profile |
| `POST` | `/auth/officers` | Placement Officer | Provision a new placement officer |
| `GET` | `/drives` | Public (Optional Auth) | List drives (`search`, `role`, `minCgpa`, `maxCgpa`, `status`, `eligibleOnly`, `sortBy`, `sortOrder`, `page`, `limit`) |
| `POST` | `/drives` | Placement Officer | Create a placement drive |
| `GET` | `/drives/:id` | Public (Optional Auth) | Get single drive details |
| `PUT` | `/drives/:id` | Placement Officer | Update placement drive |
| `PATCH` | `/drives/:id/status` | Placement Officer | Toggle drive Open / Closed status |
| `DELETE` | `/drives/:id` | Placement Officer | Delete drive & cascade registrations |
| `POST` | `/drives/:id/register` | Student | Register for drive with PDF resume upload (`multipart/form-data`, max 2 MB) |
| `GET` | `/registrations/my` | Student | Get logged-in student's applications |
| `GET` | `/registrations/:id/resume` | Owner Student / Officer | Stream attached PDF resume |
| `GET` | `/drives/:id/registrations` | Placement Officer | View drive applicants (`search`, `minCgpa`, `status`, `sortBy`, `sortOrder`, `page`, `limit`) |
| `PATCH` | `/registrations/:id/status` | Placement Officer | Update application status (`Registered`/`Shortlisted`/`Selected`/`Rejected`) |
| `GET` | `/drives/:id/registrations/export` | Placement Officer | Stream drive applicants as CSV |
| `GET` | `/analytics/overview` | Placement Officer | KPI totals & chart aggregations |
| `GET` | `/analytics/student` | Student | Student overview KPIs & upcoming drives |
| `GET` | `/audit/logs` | Placement Officer | Query SQLite relational audit logs |
| `GET` | `/audit/file-logs` | Placement Officer | Inspect recent async `fs` error/access log lines |

Import `backend/postman/Placement_Drive_System.postman_collection.json` in Postman to test all endpoints.

---

## 8. Local Setup & Environment Variables

### Prerequisites
- Node.js `>= 22.13.0` (tested on `v24.14.0`)
- MongoDB Atlas connection string (`MONGO_URI`)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Files
Copy `.env.example` in both `backend/` and `frontend/`:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

**Backend (`backend/.env`)**:
- `NODE_ENV=development`
- `PORT=5000`
- `MONGO_URI=<your-mongodb-atlas-uri>`
- `JWT_SECRET=<at-least-32-character-random-secret>`
- `JWT_EXPIRES_IN=7d`
- `CORS_ORIGIN=http://localhost:5173`
- `SEED_OFFICER_NAME=Placement Cell Admin`
- `SEED_OFFICER_EMAIL=placement@college.edu`
- `SEED_DEFAULT_PASSWORD=<strong-password-for-seeding>`

**Frontend (`frontend/.env`)**:
- `VITE_API_URL=http://localhost:5000/api`

### 3. Seed Initial Data (Optional, Recommended)
```bash
npm run seed
```
To provision an additional officer via CLI:
```bash
npm --prefix backend run create-officer -- --name "Officer Name" --email "officer@college.edu" --password "StrongPassword123"
```

### 4. Run Locally
```bash
# Terminal 1 — Backend API
npm run dev:backend

# Terminal 2 — Frontend Vite App
npm run dev:frontend
```

---

## 9. Testing

### Backend Unit & API Integration Tests
```bash
npm --prefix backend test
```
Runs `node --test tests/*.test.js` covering SQLite relational CRUD/JOINs, CSV Transform streaming, JWT expiration/tampering, NoSQL sanitization, rate limiting, bcrypt hashing, and full Express API route RBAC/eligibility/deadline/duplicate enforcement.

### Frontend Production Build Check
```bash
npm run build:frontend
```

---

## 10. Deployment Guide (MongoDB Atlas + Render + Vercel)

### Step 1: MongoDB Atlas
1. Create a free M0 cluster in MongoDB Atlas.
2. Create a database user with read/write privileges on `placement_drive_db`.
3. Configure Network Access (`0.0.0.0/0` or Render outbound IPs) and copy the `mongodb+srv://...` connection string.

### Step 2: Deploy Backend on Render
1. Push this repository to GitHub.
2. Create a new **Blueprint** or **Web Service** on [Render](https://render.com) pointing to this repository (`render.yaml` is included).
3. Settings:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Set environment variables on Render:
   - `NODE_ENV=production`
   - `MONGO_URI=<your-atlas-uri>`
   - `JWT_SECRET=<generated-64-char-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`
   - `SEED_DEFAULT_PASSWORD=<your-seed-password>`
5. Once deployed, verify `<RENDER_BACKEND_URL>/api/health` returns `200 OK` with `mongodb.state: "connected"`.
6. Optionally run `npm run seed` from Render's Shell tab (or locally pointing `MONGO_URI` at Atlas) to create your initial Placement Officer account.

### Step 3: Deploy Frontend on Vercel
1. Import the same GitHub repository in [Vercel](https://vercel.com).
2. Settings:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - (`frontend/vercel.json` handles React Router SPA rewrites automatically.)
3. Set environment variable in Vercel:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
4. Deploy and update Render's `CORS_ORIGIN` to match your exact Vercel production URL (`https://...vercel.app`).

---

## 11. Repository & Deployment URLs

- **GitHub Repository**: https://github.com/BussaThrishank/PLACEMENT-DRIVE-REGISTRATION-SYSTEM
- **Live Frontend URL (Vercel)**: https://placement-drive-registration-system.vercel.app
- **Live Backend URL (Render)**: https://placement-drive-api.onrender.com
- **Live API Health Check**: https://placement-drive-api.onrender.com/api/health
