// server.js — CodeRise main server
// Run with `npm start` after `npm run init-db`.

const express = require('express');
const path = require('path');
const session = require('express-session');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const adminRoutes = require('./routes/admin');
const feedbackRoutes = require('./routes/feedback');

const app = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

// ===== Session secret safety =====
if (isProd && !process.env.SESSION_SECRET) {
  console.error('FATAL: SESSION_SECRET environment variable is required in production. Exiting.');
  process.exit(1);
}
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET === 'dev-secret-change-me') {
  console.warn('⚠  SESSION_SECRET not set or using default value. Set a strong secret in your .env before going to production.');
}

// ===== Middleware =====
app.use(express.json({ limit: '500kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
      sameSite: 'lax',
      secure: isProd, // HTTPS-only in production
    },
  })
);

// ===== Static files =====
// Serve everything in /public at the root URL
app.use(express.static(path.join(__dirname, 'public')));

// ===== API routes =====
app.use('/api', authRoutes);
app.use('/api', courseRoutes);
app.use('/api', feedbackRoutes);
app.use('/api/admin', adminRoutes);

// ===== Pretty URL fallbacks =====
// Make /signup serve /public/signup.html, etc.
const PAGE_ROUTES = ['signup', 'login', 'courses', 'course', 'lesson', 'dashboard', 'admin'];
PAGE_ROUTES.forEach((page) => {
  app.get(`/${page}`, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', `${page}.html`));
  });
});

// ===== 404 fallback =====
app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Not found.' });
  }
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

app.listen(PORT, () => {
  console.log(`✓ CodeRise running at http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log('  (Claude feedback disabled — add ANTHROPIC_API_KEY to .env to enable)');
  }
});
