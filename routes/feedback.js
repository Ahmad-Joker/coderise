// routes/feedback.js — sends student code to Claude for feedback

const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');
const db = require('../db/pool');
require('dotenv').config();

const router = express.Router();

router.post('/feedback', async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'The site owner has not configured an Anthropic API key. Add ANTHROPIC_API_KEY to your .env file to enable Claude feedback.',
    });
  }

  const {
    lessonId, lessonTitle, language, challenge,
    studentCode, testResults, executionError,
  } = req.body || {};

  if (!studentCode || typeof studentCode !== 'string' || !studentCode.trim()) {
    return res.status(400).json({ error: 'No code submitted.' });
  }

  // Fetch the real reference solution from the DB using lessonId.
  // This keeps the backend as the source of truth and prevents clients
  // from supplying (or omitting) the reference solution themselves.
  let dbReferenceSolution = null;
  let dbChallenge = challenge || '';
  let dbLanguage = language || 'python';

  if (lessonId && !isNaN(Number(lessonId))) {
    try {
      const [rows] = await db.query(
        `SELECT l.reference_solution, l.challenge, c.language
         FROM lessons l
         JOIN courses c ON c.id = l.course_id
         WHERE l.id = ?`,
        [Number(lessonId)]
      );
      if (rows.length > 0) {
        dbReferenceSolution = rows[0].reference_solution || null;
        dbChallenge = rows[0].challenge || dbChallenge;
        dbLanguage = rows[0].language || dbLanguage;
      }
    } catch (dbErr) {
      // Non-fatal: continue without reference solution
      console.warn('Could not fetch lesson data for feedback:', dbErr.message);
    }
  }

  const testsSummary = Array.isArray(testResults)
    ? testResults.map((t) => `${t.passed ? '✓' : '✗'} ${t.name}`).join('\n')
    : 'No automated tests.';

  const systemPrompt = `You are a warm, encouraging coding tutor for complete beginners on CodeRise. You talk like a patient friend, not a textbook.

When a student submits code:
1. Open with one genuine, specific sentence of encouragement (not generic praise).
2. If their code works, tell them WHY what they did is good — reinforce the concept.
3. If it doesn't work, point to the first real issue in plain English. Never dump the full solution. Give a nudge that lets them fix it themselves.
4. Keep it short. 3–5 sentences total. No markdown headers. No lists unless genuinely necessary.
5. End with one small forward-looking line.

Never be condescending. Treat the learner as intelligent and capable.`;

  const userMessage = `Lesson: ${lessonTitle || '(unknown)'}
Language: ${dbLanguage}

Challenge:
${dbChallenge}

Student's code:
\`\`\`${dbLanguage === 'python' ? 'python' : 'html'}
${studentCode}
\`\`\`

${executionError ? `Error when running:\n${executionError}\n` : ''}
${dbLanguage === 'python' ? `Test results:\n${testsSummary}\n` : ''}
${dbReferenceSolution ? `For your reference only (do NOT paste to student):\n\`\`\`\n${dbReferenceSolution}\n\`\`\`` : ''}

Write your feedback now.`;

  try {
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 400,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }],
    });

    const feedback = response.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();

    // Log to feedback_log (best-effort, don't block response)
    if (req.session && req.session.user) {
      db.query(
        'INSERT INTO feedback_log (user_id, lesson_id, student_code, claude_response) VALUES (?, ?, ?, ?)',
        [req.session.user.id, lessonId ? Number(lessonId) : null, studentCode, feedback]
      ).catch((err) => console.error('Could not log feedback:', err.message));
    }

    res.json({ feedback });
  } catch (err) {
    console.error('Claude feedback error:', err);
    res.status(500).json({ error: 'Claude feedback is unavailable right now. Please try again.' });
  }
});

module.exports = router;
