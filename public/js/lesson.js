// public/js/lesson.js — full lesson player
//
// Loads the lesson via the API, renders concept + challenge, then sets up
// either a Python editor (with Pyodide + tests) or a web editor (live iframe).
// Both have a "Get Claude's feedback" button.

(async function () {
  const root = document.getElementById('lesson-content');
  const params = new URLSearchParams(window.location.search);
  const courseSlug = params.get('course');
  const lessonSlug = params.get('lesson');

  if (!courseSlug || !lessonSlug) {
    root.innerHTML = '<div class="error-banner">Missing lesson parameters.</div>';
    return;
  }

  let data;
  try {
    data = await api.get(`/api/courses/${encodeURIComponent(courseSlug)}/lessons/${encodeURIComponent(lessonSlug)}`);
  } catch (err) {
    root.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
    return;
  }

  const { course, lesson, prev, next, lessonNumber, totalLessons } = data;
  document.title = `${lesson.title} — ${course.title} — CodeRise`;

  // Render the page shell
  root.innerHTML = `
    <div class="breadcrumb">
      <a href="/courses">all courses</a><span class="sep">/</span>
      <a href="/course?slug=${encodeURIComponent(course.slug)}">${escapeHtml(course.title.toLowerCase())}</a>
      <span class="sep">/</span><span class="current">lesson ${lessonNumber}</span>
    </div>

    <div class="lesson-header">
      <div class="lesson-meta">
        <span class="eyebrow">lesson ${lessonNumber} of ${totalLessons}</span>
        <span class="mono" style="font-size: 10px; text-transform: uppercase; letter-spacing: .2em; color: var(--ghost);">· ${escapeHtml(lesson.duration)}</span>
        <span class="lesson-pill" id="complete-pill" style="display: none;">✓ complete</span>
      </div>
      <h1 class="section-title" style="font-size: clamp(40px, 6vw, 80px);">${escapeHtml(lesson.title)}</h1>
      <p class="mono" style="margin-top: 24px; max-width: 600px; color: var(--ghost); font-size: 14px; line-height: 1.7;">
        ${escapeHtml(lesson.subtitle)}
      </p>
    </div>

    <div class="concept-card">
      <div class="label">/ the idea</div>
      <h2>${escapeHtml(lesson.concept.heading)}</h2>
      <div class="body" id="concept-body"></div>
      ${lesson.concept.example ? `
        <div class="example-block">
          <div class="head">/ example</div>
          <pre>${escapeHtml(lesson.concept.example.code)}</pre>
        </div>
      ` : ''}
    </div>

    <div class="challenge-card">
      <div class="label">/ your turn</div>
      <p id="challenge-text"></p>
    </div>

    <div id="editor-mount"></div>

    <div class="lesson-nav">
      ${prev ? `
        <a href="/lesson?course=${encodeURIComponent(course.slug)}&lesson=${encodeURIComponent(prev.slug)}">
          <div class="arrow">←</div>
          <div>
            <div class="label">previous</div>
            <div class="title">${escapeHtml(prev.title)}</div>
          </div>
        </a>
      ` : '<span></span>'}
      ${next ? `
        <a href="/lesson?course=${encodeURIComponent(course.slug)}&lesson=${encodeURIComponent(next.slug)}" class="next" style="text-align: right;">
          <div>
            <div class="label">next</div>
            <div class="title">${escapeHtml(next.title)}</div>
          </div>
          <div class="arrow">→</div>
        </a>
      ` : `
        <a href="/course?slug=${encodeURIComponent(course.slug)}" class="next" style="text-align: right;">
          <div>
            <div class="label">finish</div>
            <div class="title">Course overview</div>
          </div>
          <div class="arrow">★</div>
        </a>
      `}
    </div>
  `;

  // Render concept body paragraphs (with inline code highlighting)
  const conceptBody = document.getElementById('concept-body');
  conceptBody.innerHTML = lesson.concept.body
    .map((p) => `<p>${renderInlineCode(p)}</p>`)
    .join('');

  // Render challenge with inline code
  document.getElementById('challenge-text').innerHTML = renderInlineCode(lesson.challenge);

  // Mount the right editor for the language
  const mount = document.getElementById('editor-mount');
  if (course.language === 'python') {
    mountPythonEditor(mount, lesson, course);
  } else {
    mountWebEditor(mount, lesson, course);
  }

  // Check if already completed
  if (window.currentUser) {
    try {
      const { completed } = await api.get('/api/me/progress');
      if (completed.some((c) => c.lesson_id === lesson.id)) {
        document.getElementById('complete-pill').style.display = 'inline-flex';
      }
    } catch (_) { /* ignore */ }
  }
})();

/* ===================================================================
   PYTHON EDITOR (with Pyodide + tests + Claude)
   =================================================================== */

function mountPythonEditor(root, lesson, course) {
  root.innerHTML = `
    <div class="editor-shell">
      <div class="editor-pane">
        <div class="editor">
          <div class="editor-head">
            <span class="editor-dot r"></span>
            <span class="editor-dot y"></span>
            <span class="editor-dot g"></span>
            <span class="editor-filename"><strong>${escapeHtml(lesson.slug)}.py</strong></span>
          </div>
          <textarea id="code" spellcheck="false">${escapeHtml(lesson.starterCode)}</textarea>
        </div>
        <div style="display: flex; gap: 12px;">
          <button class="btn btn-lime btn-lg" id="run-btn" style="flex: 1;" disabled>Loading Python…</button>
          <button class="btn btn-ghost" id="reset-btn">Reset</button>
        </div>
        <div id="output-block" class="output-block" style="display:none;"></div>
      </div>

      <div class="editor-pane">
        <div class="tests-block">
          <div class="head">
            <span class="label">/ tests</span>
            <span class="count" id="test-count">${lesson.tests.length} tests · run to check</span>
          </div>
          <div id="test-rows">
            ${lesson.tests.map((t) => `
              <div class="test-row">
                <span class="test-mark">·</span>
                ${escapeHtml(t.name)}
              </div>
            `).join('')}
          </div>
          <div id="complete-banner" style="display:none;" class="complete-banner">
            <div class="label">✦ lesson complete</div>
            <div class="text">All tests passing. +40 XP.</div>
          </div>
        </div>

        <div class="feedback-block">
          <div class="feedback-head">
            <span class="label">/ ask claude</span>
            <button class="btn btn-primary" id="feedback-btn" style="font-size: 11px; padding: 10px 16px;">Get feedback</button>
          </div>
          <div id="feedback-content" class="feedback-content" style="color: var(--ghost); opacity: .7;">
            Stuck? Run your code first, then click "Get feedback" for a plain-English explanation.
          </div>
        </div>
      </div>
    </div>
  `;

  // ----- State -----
  let pyodide = null;
  let lastOutput = '';
  let lastError = null;
  let lastTestResults = [];

  const codeArea = document.getElementById('code');
  const runBtn = document.getElementById('run-btn');
  const resetBtn = document.getElementById('reset-btn');
  const outputBlock = document.getElementById('output-block');
  const testRowsEl = document.getElementById('test-rows');
  const testCount = document.getElementById('test-count');
  const completeBanner = document.getElementById('complete-banner');
  const feedbackBtn = document.getElementById('feedback-btn');
  const feedbackContent = document.getElementById('feedback-content');

  resetBtn.addEventListener('click', () => {
    codeArea.value = lesson.starterCode;
  });

  // ----- Load Pyodide -----
  loadPyodide().then((py) => {
    pyodide = py;
    runBtn.disabled = false;
    runBtn.textContent = '▶ Run code';
  }).catch((err) => {
    runBtn.textContent = 'Python failed to load';
    console.error(err);
  });

  // ----- Run handler -----
  runBtn.addEventListener('click', async () => {
    if (!pyodide) return;
    runBtn.disabled = true;
    runBtn.textContent = 'Running…';
    feedbackContent.textContent = 'Stuck? Run your code first, then click "Get feedback".';

    let stdout = '';
    let stderr = '';
    let error = null;

    pyodide.setStdout({ batched: (s) => { stdout += s + '\n'; } });
    pyodide.setStderr({ batched: (s) => { stderr += s + '\n'; } });

    // Clear globals from previous run so old vars can't sneak past tests
    try {
      await pyodide.runPythonAsync(
        "__keep__ = {'__name__','__doc__','__package__','__loader__','__spec__','__annotations__','__builtins__','__file__'}\n" +
        "for __k in list(globals().keys()):\n" +
        "    if __k not in __keep__ and not __k.startswith('_pyodide'):\n" +
        "        del globals()[__k]\n"
      );
    } catch (_) {}

    // Run student code
    try {
      await pyodide.runPythonAsync(codeArea.value);
    } catch (e) {
      error = e.message || String(e);
    }

    lastOutput = stdout;
    lastError = error || stderr || null;

    // Show output
    outputBlock.style.display = 'block';
    outputBlock.innerHTML = `
      <div class="output-label">/ output</div>
      ${stdout ? `<pre>${escapeHtml(stdout)}</pre>` : ''}
      ${lastError ? `<pre class="error">${escapeHtml(lastError)}</pre>` : ''}
      ${!stdout && !lastError ? '<pre style="color: var(--ghost); opacity:.6;">(no output)</pre>' : ''}
    `;

    // Run tests
    const results = [];
    for (const t of lesson.tests) {
      if (!t.check) { results.push({ name: t.name, passed: false }); continue; }
      const escapedStdout = JSON.stringify(stdout);
      try {
        await pyodide.runPythonAsync(
          `__stdout__ = ${escapedStdout}\n__check_result__ = bool(${t.check})`
        );
        const passed = pyodide.globals.get('__check_result__');
        results.push({ name: t.name, passed: !!passed });
      } catch (e) {
        results.push({ name: t.name, passed: false });
      }
    }
    lastTestResults = results;

    // Render test results
    testRowsEl.innerHTML = results.map((r) => `
      <div class="test-row ${r.passed ? 'pass' : ''}">
        <span class="test-mark ${r.passed ? 'pass' : 'fail'}">${r.passed ? '✓' : '×'}</span>
        ${escapeHtml(r.name)}
      </div>
    `).join('');
    const passedCount = results.filter((r) => r.passed).length;
    testCount.textContent = `${passedCount} / ${results.length} passing`;

    const allPassed = passedCount === results.length && !lastError;
    if (allPassed) {
      completeBanner.style.display = 'block';
      // Save progress to MySQL (only if logged in)
      if (window.currentUser) {
        try {
          await api.post(`/api/lessons/${lesson.id}/complete`, { code: codeArea.value });
          document.getElementById('complete-pill').style.display = 'inline-flex';
        } catch (err) {
          console.warn('Could not save progress:', err.message);
        }
      }
    }

    runBtn.disabled = false;
    runBtn.textContent = '▶ Run code';
  });

  // ----- Claude feedback -----
  feedbackBtn.addEventListener('click', async () => {
    feedbackBtn.disabled = true;
    feedbackBtn.textContent = 'Thinking…';
    feedbackContent.style.opacity = '1';
    feedbackContent.textContent = 'Asking Claude…';
    try {
      const data = await api.post('/api/feedback', {
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        language: 'python',
        challenge: lesson.challenge,
        referenceSolution: '', // server already has it via referenceSolution column if needed
        studentCode: codeArea.value,
        testResults: lastTestResults,
        executionError: lastError,
      });
      feedbackContent.textContent = data.feedback;
    } catch (err) {
      feedbackContent.style.color = 'var(--pink-soft)';
      feedbackContent.textContent = err.message;
    } finally {
      feedbackBtn.disabled = false;
      feedbackBtn.textContent = 'Get feedback';
    }
  });
}

/* ===================================================================
   WEB EDITOR (live iframe + Claude)
   =================================================================== */

function mountWebEditor(root, lesson, course) {
  root.innerHTML = `
    <div class="editor-shell">
      <div class="editor-pane">
        <div class="editor">
          <div class="editor-head">
            <span class="editor-dot r"></span>
            <span class="editor-dot y"></span>
            <span class="editor-dot g"></span>
            <span class="editor-filename"><strong>${escapeHtml(lesson.slug)}.html</strong></span>
          </div>
          <textarea id="code" spellcheck="false">${escapeHtml(lesson.starterCode)}</textarea>
        </div>
        <div style="display: flex; gap: 12px;">
          <button class="btn btn-lime btn-lg" id="complete-btn" style="flex: 1;">Mark complete</button>
          <button class="btn btn-ghost" id="reset-btn">Reset</button>
        </div>
      </div>

      <div class="editor-pane">
        <div class="preview">
          <div class="preview-head">/ live preview</div>
          <iframe id="preview-frame" sandbox="" title="Preview"></iframe>
        </div>
        <div class="feedback-block">
          <div class="feedback-head">
            <span class="label">/ ask claude</span>
            <button class="btn btn-primary" id="feedback-btn" style="font-size: 11px; padding: 10px 16px;">Get feedback</button>
          </div>
          <div id="feedback-content" class="feedback-content" style="color: var(--ghost); opacity: .7;">
            Edit the code and watch the preview update live. Click "Get feedback" anytime to ask Claude.
          </div>
        </div>
      </div>
    </div>
  `;

  const codeArea = document.getElementById('code');
  const frame = document.getElementById('preview-frame');
  const completeBtn = document.getElementById('complete-btn');
  const resetBtn = document.getElementById('reset-btn');
  const feedbackBtn = document.getElementById('feedback-btn');
  const feedbackContent = document.getElementById('feedback-content');

  function refreshPreview() {
    frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;margin:24px;color:#14120f;background:#fff}</style></head><body>${codeArea.value}</body></html>`;
  }
  refreshPreview();
  codeArea.addEventListener('input', refreshPreview);

  resetBtn.addEventListener('click', () => {
    codeArea.value = lesson.starterCode;
    refreshPreview();
  });

  completeBtn.addEventListener('click', async () => {
    if (!window.currentUser) {
      // Not logged in — explain
      feedbackContent.style.opacity = '1';
      feedbackContent.style.color = 'var(--pink-soft)';
      feedbackContent.textContent = 'Log in or sign up to save your progress.';
      return;
    }
    completeBtn.disabled = true;
    completeBtn.textContent = 'Saving…';
    try {
      await api.post(`/api/lessons/${lesson.id}/complete`, { code: codeArea.value });
      completeBtn.textContent = '✓ Complete';
      document.getElementById('complete-pill').style.display = 'inline-flex';
    } catch (err) {
      completeBtn.disabled = false;
      completeBtn.textContent = 'Mark complete';
      alert(err.message);
    }
  });

  feedbackBtn.addEventListener('click', async () => {
    feedbackBtn.disabled = true;
    feedbackBtn.textContent = 'Thinking…';
    feedbackContent.style.opacity = '1';
    feedbackContent.style.color = 'var(--ghost)';
    feedbackContent.textContent = 'Asking Claude…';
    try {
      const data = await api.post('/api/feedback', {
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        language: 'web',
        challenge: lesson.challenge,
        referenceSolution: '',
        studentCode: codeArea.value,
      });
      feedbackContent.textContent = data.feedback;
    } catch (err) {
      feedbackContent.style.color = 'var(--pink-soft)';
      feedbackContent.textContent = err.message;
    } finally {
      feedbackBtn.disabled = false;
      feedbackBtn.textContent = 'Get feedback';
    }
  });
}

/* ===================================================================
   Pyodide loader — caches a single instance for the whole session
   =================================================================== */

let pyodidePromise = null;
function loadPyodide() {
  if (pyodidePromise) return pyodidePromise;
  pyodidePromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js';
    script.onload = async () => {
      try {
        const py = await window.loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/' });
        resolve(py);
      } catch (err) { reject(err); }
    };
    script.onerror = () => reject(new Error('Failed to load Pyodide'));
    document.head.appendChild(script);
  });
  return pyodidePromise;
}

/* ===================================================================
   Helpers
   =================================================================== */

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function renderInlineCode(text) {
  // Escape first, then wrap `code` spans
  const escaped = escapeHtml(text);
  return escaped.replace(/`([^`]+)`/g, '<code>$1</code>');
}
