// routes/admin.js — admin-only CRUD on courses and lessons

const express = require('express');
const db = require('../db/pool');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes here require admin
router.use(requireAdmin);

// ===== List all users (for admin overview) =====
router.get('/users', async (req, res) => {
  try {
    const [users] = await db.query(
      `SELECT u.id, u.name, u.email, u.role, u.xp, u.created_at,
              (SELECT COUNT(*) FROM user_progress WHERE user_id = u.id) AS lessons_done
       FROM users u ORDER BY u.created_at DESC`
    );
    res.json({ users });
  } catch (err) {
    console.error('Admin /users error:', err);
    res.status(500).json({ error: 'Could not load users.' });
  }
});

// ===== Stats summary =====
router.get('/stats', async (req, res) => {
  try {
    const [[stats]] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
        (SELECT COUNT(*) FROM courses) AS courses,
        (SELECT COUNT(*) FROM lessons) AS lessons,
        (SELECT COUNT(*) FROM user_progress) AS completions,
        (SELECT COUNT(*) FROM feedback_log) AS feedback_calls
    `);
    res.json({ stats });
  } catch (err) {
    console.error('Admin /stats error:', err);
    res.status(500).json({ error: 'Could not load stats.' });
  }
});

// ===== Courses CRUD =====
router.get('/courses', async (req, res) => {
  const [courses] = await db.query(
    `SELECT c.*, (SELECT COUNT(*) FROM lessons WHERE course_id = c.id) AS lesson_count
     FROM courses c ORDER BY c.position`
  );
  res.json({ courses });
});

router.post('/courses', async (req, res) => {
  try {
    const { slug, title, subtitle, language, icon, position } = req.body;
    if (!slug || !title || !subtitle || !language || !icon) {
      return res.status(400).json({ error: 'All fields are required.' });
    }
    const [result] = await db.query(
      'INSERT INTO courses (slug, title, subtitle, language, icon, position) VALUES (?, ?, ?, ?, ?, ?)',
      [slug, title, subtitle, language, icon, position || 0]
    );
    res.json({ ok: true, id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A course with that slug already exists.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Could not create course.' });
  }
});

router.put('/courses/:id', async (req, res) => {
  try {
    const { slug, title, subtitle, language, icon, position } = req.body;
    await db.query(
      'UPDATE courses SET slug = ?, title = ?, subtitle = ?, language = ?, icon = ?, position = ? WHERE id = ?',
      [slug, title, subtitle, language, icon, position || 0, req.params.id]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update course.' });
  }
});

router.delete('/courses/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM courses WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete course.' });
  }
});

// ===== Lessons CRUD =====
router.get('/courses/:courseId/lessons', async (req, res) => {
  const [lessons] = await db.query(
    'SELECT * FROM lessons WHERE course_id = ? ORDER BY position',
    [req.params.courseId]
  );
  res.json({ lessons });
});

router.get('/lessons/:id', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM lessons WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: 'Lesson not found.' });
  res.json({ lesson: rows[0] });
});

router.post('/lessons', async (req, res) => {
  try {
    const {
      course_id, slug, title, subtitle, duration,
      concept_heading, concept_body, example_code,
      challenge, starter_code, reference_solution, tests, position,
    } = req.body;
    if (!course_id || !slug || !title || !challenge) {
      return res.status(400).json({ error: 'course_id, slug, title, and challenge are required.' });
    }
    const [result] = await db.query(
      `INSERT INTO lessons
       (course_id, slug, title, subtitle, duration, concept_heading, concept_body,
        example_code, challenge, starter_code, reference_solution, tests, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        course_id, slug, title, subtitle || '', duration || '',
        concept_heading || '', concept_body || '[]',
        example_code || null, challenge, starter_code || '',
        reference_solution || '', tests || null, position || 0,
      ]
    );
    res.json({ ok: true, id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A lesson with that slug already exists in this course.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Could not create lesson.' });
  }
});

router.put('/lessons/:id', async (req, res) => {
  try {
    const {
      slug, title, subtitle, duration,
      concept_heading, concept_body, example_code,
      challenge, starter_code, reference_solution, tests, position,
    } = req.body;
    await db.query(
      `UPDATE lessons SET
       slug = ?, title = ?, subtitle = ?, duration = ?,
       concept_heading = ?, concept_body = ?, example_code = ?,
       challenge = ?, starter_code = ?, reference_solution = ?, tests = ?, position = ?
       WHERE id = ?`,
      [
        slug, title, subtitle || '', duration || '',
        concept_heading || '', concept_body || '[]',
        example_code || null, challenge, starter_code || '',
        reference_solution || '', tests || null, position || 0,
        req.params.id,
      ]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update lesson.' });
  }
});

router.delete('/lessons/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM lessons WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete lesson.' });
  }
});

module.exports = router;
