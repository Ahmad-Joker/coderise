# CodeRise

A beginner-friendly coding playground with **two real courses** (Python + HTML/CSS), **real Python execution in the browser**, and a **Claude-powered AI tutor**. Built for a course final project.

## Stack

| Layer | Tech |
|---|---|
| Frontend | Vanilla **HTML, CSS, JavaScript** (no frameworks) |
| Backend | **Node.js + Express** |
| Database | **MySQL** (5 tables, foreign keys, sessions) |
| AI tutor | Anthropic Claude API (optional) |
| Code execution | Pyodide (real CPython 3 in the browser) |

Every requirement from the project brief is met:
- ✅ Frontend in HTML, CSS, JavaScript
- ✅ Backend in Node.js (Express)
- ✅ Multiple webpages (8 pages: home, signup, login, courses, course, lesson, dashboard, admin)
- ✅ MySQL database (5 tables with foreign keys + seeded data)
- ✅ Clean, presentable UI
- ✅ **Bonus:** admin dashboard for managing courses + AI integration

## Project structure

```
coderise/
├── server.js                 ← Express entry point
├── package.json
├── .env.example              ← copy to .env and fill in
├── db/
│   ├── pool.js               ← shared MySQL connection
│   ├── init.js               ← run once: creates DB + tables + seeds
│   └── schema.sql            ← all CREATE TABLE statements + seed data
├── middleware/
│   └── auth.js               ← requireAuth + requireAdmin
├── routes/
│   ├── auth.js               ← /api/signup, /api/login, /api/logout, /api/me
│   ├── courses.js            ← /api/courses, /api/lessons, /api/me/progress
│   ├── admin.js              ← /api/admin/*  (admin-only)
│   └── feedback.js           ← /api/feedback (Claude AI tutor)
└── public/                   ← everything served as-is to the browser
    ├── index.html            ← landing page
    ├── signup.html
    ├── login.html
    ├── courses.html          ← all courses
    ├── course.html           ← one course (?id=...)
    ├── lesson.html           ← lesson player (?course=...&lesson=...)
    ├── dashboard.html        ← student progress
    ├── admin.html            ← admin panel
    ├── 404.html
    ├── css/
    │   └── style.css         ← all styles
    └── js/
        ├── api.js            ← shared fetch wrappers
        ├── auth-state.js     ← updates nav based on login
        ├── home.js
        ├── signup.js
        ├── login.js
        ├── courses.js
        ├── course.js
        ├── lesson.js
        ├── dashboard.js
        └── admin.js
```

## Setup — first time

### 1. Install MySQL

The easiest way on Windows is **XAMPP** (free, includes MySQL + a visual admin tool):
1. Download XAMPP from https://www.apachefriends.org/
2. Install it (default options are fine)
3. Open the **XAMPP Control Panel** and click **Start** next to **MySQL**

The default XAMPP MySQL has user `root` with **no password** — that matches the `.env.example` defaults.

(If you have MySQL installed another way, use those credentials instead.)

### 2. Install Node.js dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Then open `.env` and:
- Leave `DB_*` as defaults if using XAMPP
- Optionally paste your Anthropic API key for `ANTHROPIC_API_KEY` (the site works without it; only the "Get Claude's feedback" button needs it)

Get an Anthropic key at https://console.anthropic.com/settings/keys.

### 4. Initialize the database

```bash
npm run init-db
```

This creates the `coderise` database, all five tables, seeds the two courses with six lessons, and creates a default admin user:

- **Admin email:** `admin@coderise.local`
- **Admin password:** `admin123`

You can verify in **phpMyAdmin** (http://localhost/phpmyadmin) that the database was created correctly.

### 5. Run the server

```bash
npm start
```

Open **http://localhost:3000**.

## Database schema

Five tables with foreign keys:

```
users (id, name, email, password_hash, role, xp, created_at)
  ↓
user_progress (id, user_id → users.id, lesson_id → lessons.id, completed_at)
                                ↑
courses (id, slug, title, subtitle, language, icon, position)
  ↓
lessons (id, course_id → courses.id, slug, title, concept, challenge, ...)
  ↑
feedback_log (id, user_id, lesson_id, student_code, claude_response)
```

See `db/schema.sql` for full DDL.

## API reference

### Auth
- `POST /api/signup` — `{name, email, password}` → creates account + logs in
- `POST /api/login` — `{email, password}`
- `POST /api/logout`
- `GET /api/me` — current user or `null`

### Courses (public)
- `GET /api/courses` — list all
- `GET /api/courses/:slug` — single course + lesson list
- `GET /api/courses/:courseSlug/lessons/:lessonSlug` — full lesson content

### Progress (logged in)
- `POST /api/lessons/:id/complete` — mark complete, awards +40 XP
- `GET /api/me/progress` — full progress for dashboard

### AI tutor
- `POST /api/feedback` — sends code to Claude, returns warm beginner-friendly feedback

### Admin (admin role only)
- `GET /api/admin/stats` — totals
- `GET /api/admin/users`
- `GET/POST/PUT/DELETE /api/admin/courses[/:id]`
- `GET/POST/PUT/DELETE /api/admin/lessons[/:id]`

## What every line does

This project was built to be **fully understandable line-by-line**. Comments explain non-obvious logic. The structure mirrors the typical full-stack shape taught in intro courses:

- **Static HTML pages** — semantic markup, one `<main>` per page
- **One CSS file** — design tokens at top, components below
- **Page-specific JS** — one file per page, plus a shared `api.js` for fetches
- **Express routes** — one file per resource (auth, courses, admin, feedback)
- **MySQL** — parameterized queries everywhere (no string concatenation, no SQL injection)
- **Sessions** — `express-session` cookies; passwords hashed with `bcryptjs`

## Default credentials

After `npm run init-db`:
- **Admin:** `admin@coderise.local` / `admin123`

Sign up as a student via the website signup form.

## Notes

- The Pyodide download (~6MB) happens only on the first Python lesson and caches forever after
- `localStorage` is no longer used — all progress is stored server-side in MySQL
- Sessions are cookie-based and last 1 week
- The `feedback_log` table stores every Claude response so the admin can review what the AI is telling students

## Submission notes

Both project brief requirements are exceeded:
- **Multiple webpages:** 8 distinct pages
- **MySQL:** 5 tables with foreign-key relationships, seeded data, parameterized queries, and a working admin CRUD interface
- **Bonus:** AI integration, real Python execution, role-based access (student vs admin)
