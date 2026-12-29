// routes/courses.js — read courses/lessons + track progress

const express = require('express');
const db = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Helper: parse JSON columns safely (DB returns them as strings)
function parseJSON(text, fallback) {
  if (!text) return fallback;
  try { return JSON.parse(text); } catch { return fallback; }
}

// ===== List all courses =====
router.get('/courses', async (req, res) => {
  try {
    const [courses] = await db.query(
      'SELECT id, slug, title, subtitle, language, icon, position FROM courses ORDER BY position'
    );

    // For each course, count its lessons
    for (const c of courses) {
      const [[{ count }]] = await db.query(
        'SELECT COUNT(*) AS count FROM lessons WHERE course_id = ?', [c.id]
      );
      c.lessonCount = count;
    }

    // If logged in, attach the user's completion count per course
    if (req.session && req.session.user) {
      const userId = req.session.user.id;
      for (const c of courses) {
        const [[{ done }]] = await db.query(
          `SELECT COUNT(*) AS done FROM user_progress up
           JOIN lessons l ON l.id = up.lesson_id
           WHERE l.course_id = ? AND up.user_id = ?`,
          [c.id, userId]
        );
        c.completedCount = done;
      }
    }

    res.json({ courses });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load courses.' });
  }
});

// ===== Single course (with lessons list) =====
router.get('/courses/:slug', async (req, res) => {
  try {
    const [courseRows] = await db.query(
      'SELECT id, slug, title, subtitle, language, icon FROM courses WHERE slug = ?',
      [req.params.slug]
    );
    if (courseRows.length === 0) {
      return res.status(404).json({ error: 'Course not found.' });
    }
    const course = courseRows[0];

    const [lessons] = await db.query(
      `SELECT id, slug, title, subtitle, duration, position
       FROM lessons WHERE course_id = ? ORDER BY position`,
      [course.id]
    );

    // Attach completion if logged in
    if (req.session && req.session.user) {
      const [completed] = await db.query(
        `SELECT lesson_id FROM user_progress WHERE user_id = ?`,
        [req.session.user.id]
      );
      const doneSet = new Set(completed.map((r) => r.lesson_id));
      lessons.forEach((l) => { l.completed = doneSet.has(l.id); });
    }

    res.json({ course, lessons });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load course.' });
  }
});

// ===== Single lesson (full content for the player) =====
router.get('/courses/:courseSlug/lessons/:lessonSlug', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT l.*, c.slug AS course_slug, c.title AS course_title, c.language AS course_language
       FROM lessons l
       JOIN courses c ON c.id = l.course_id
       WHERE c.slug = ? AND l.slug = ?`,
      [req.params.courseSlug, req.params.lessonSlug]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Lesson not found.' });
    }
    const r = rows[0];

    // Find prev/next inside the same course
    const [siblings] = await db.query(
      `SELECT slug, title, position FROM lessons WHERE course_id = ? ORDER BY position`,
      [r.course_id]
    );
    const idx = siblings.findIndex((s) => s.slug === r.slug);

    res.json({
      lesson: {
        id: r.id,
        slug: r.slug,
        title: r.title,
        subtitle: r.subtitle,
        duration: r.duration,
        concept: {
          heading: r.concept_heading,
          body: parseJSON(r.concept_body, []),
          example: r.example_code ? { code: r.example_code } : null,
        },
        challenge: r.challenge,
        starterCode: r.starter_code,
        tests: parseJSON(r.tests, []),
        position: r.position,
      },
      course: {
        slug: r.course_slug,
        title: r.course_title,
        language: r.course_language,
      },
      prev: idx > 0 ? siblings[idx - 1] : null,
      next: idx < siblings.length - 1 ? siblings[idx + 1] : null,
      lessonNumber: idx + 1,
      totalLessons: siblings.length,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load lesson.' });
  }
});

// ===== Mark lesson complete (requires login) =====
router.post('/lessons/:lessonId/complete', requireAuth, async (req, res) => {
  try {
    const lessonId = Number(req.params.lessonId);
    const userId = req.session.user.id;
    const code = (req.body && req.body.code) || '';

    // Insert (or do nothing if already completed)
    await db.query(
      `INSERT INTO user_progress (user_id, lesson_id, code_submitted) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE code_submitted = VALUES(code_submitted)`,
      [userId, lessonId, code]
    );

    // Award XP — only if this is a NEW completion
    const [[row]] = await db.query(
      `SELECT COUNT(*) AS count FROM user_progress WHERE user_id = ? AND lesson_id = ?`,
      [userId, lessonId]
    );
    // The above is always 1 after the upsert. Use a marker column instead:
    // We award +40 XP and let it stack each time the user completes a NEW lesson.
    // Simple approach: count distinct completed lessons and recompute XP.
    const [[{ totalXp }]] = await db.query(
      `SELECT COUNT(*) * 40 AS totalXp FROM user_progress WHERE user_id = ?`,
      [userId]
    );
    await db.query(`UPDATE users SET xp = ? WHERE id = ?`, [totalXp, userId]);

    res.json({ ok: true, xp: totalXp });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save progress.' });
  }
});

// ===== My progress (for dashboard) =====
router.get('/me/progress', requireAuth, async (req, res) => {
  try {
    const userId = req.session.user.id;

    const [[user]] = await db.query(`SELECT xp FROM users WHERE id = ?`, [userId]);

    const [completed] = await db.query(
      `SELECT up.lesson_id, up.completed_at, l.title AS lesson_title, l.slug AS lesson_slug,
              c.title AS course_title, c.slug AS course_slug
       FROM user_progress up
       JOIN lessons l ON l.id = up.lesson_id
       JOIN courses c ON c.id = l.course_id
       WHERE up.user_id = ?
       ORDER BY up.completed_at DESC`,
      [userId]
    );

    const [courses] = await db.query(
      `SELECT c.id, c.slug, c.title, c.icon,
              (SELECT COUNT(*) FROM lessons WHERE course_id = c.id) AS total,
              (SELECT COUNT(*) FROM user_progress up
                 JOIN lessons l ON l.id = up.lesson_id
                 WHERE l.course_id = c.id AND up.user_id = ?) AS done
       FROM courses c ORDER BY c.position`,
      [userId]
    );

    res.json({ xp: user.xp, completed, courses });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load your progress.' });
  }
});

module.exports = router;
