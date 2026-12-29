// public/js/admin.js — admin dashboard
//
// Tabs: Stats / Courses / Lessons / Users
// Courses + Lessons support full create / edit / delete via modal forms.

(async function () {
  const root = document.getElementById('admin-content');

  // Wait for auth state to load
  await new Promise((resolve) => {
    if (window.currentUser !== undefined) return resolve();
    window.addEventListener('user-loaded', resolve, { once: true });
  });

  // Gate access to admins only
  if (!window.currentUser) {
    root.innerHTML = `
      <div class="auth-card">
        <span class="eyebrow">/ admin only</span>
        <h1 style="margin-top: 16px;">Log in <em class="holo-text" style="font-style:italic; font-weight:200;">first.</em></h1>
        <p class="subtitle">This area is restricted to administrators.</p>
        <a href="/login" class="btn btn-lime btn-block btn-lg">Log in →</a>
      </div>
    `;
    return;
  }
  if (window.currentUser.role !== 'admin') {
    root.innerHTML = `
      <div class="error-banner">
        Your account doesn't have admin access. Default admin login: admin@coderise.local / admin123
      </div>
    `;
    return;
  }

  // Render the shell
  root.innerHTML = `
    <span class="eyebrow">/ admin</span>
    <h1 class="section-title" style="margin-top: 24px; font-size: clamp(48px, 8vw, 96px); margin-bottom: 40px;">
      manage <em class="holo-text">CodeRise.</em>
    </h1>

    <div class="admin-tabs">
      <button data-tab="stats" class="active">Stats</button>
      <button data-tab="courses">Courses</button>
      <button data-tab="lessons">Lessons</button>
      <button data-tab="users">Users</button>
    </div>

    <section class="admin-section active" id="tab-stats">
      <div id="stats-content">Loading stats…</div>
    </section>

    <section class="admin-section" id="tab-courses">
      <div class="admin-toolbar">
        <h2>Courses</h2>
        <button class="btn btn-lime" id="new-course-btn">+ New course</button>
      </div>
      <div id="courses-table"></div>
    </section>

    <section class="admin-section" id="tab-lessons">
      <div class="admin-toolbar">
        <h2>Lessons</h2>
        <div style="display: flex; gap: 12px; align-items: center;">
          <select id="lesson-course-select" class="mono" style="background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12); border-radius: 999px; color: var(--pearl); padding: 10px 16px; font-family: var(--mono); font-size: 12px;">
            <option value="">— select course —</option>
          </select>
          <button class="btn btn-lime" id="new-lesson-btn">+ New lesson</button>
        </div>
      </div>
      <div id="lessons-table"></div>
    </section>

    <section class="admin-section" id="tab-users">
      <div class="admin-toolbar">
        <h2>Users</h2>
      </div>
      <div id="users-table"></div>
    </section>
  `;

  // Tab switching
  document.querySelectorAll('.admin-tabs button').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-tabs button').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.admin-section').forEach((s) => s.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      // Load that tab's data
      if (btn.dataset.tab === 'stats') loadStats();
      if (btn.dataset.tab === 'courses') loadCourses();
      if (btn.dataset.tab === 'lessons') loadLessonsTab();
      if (btn.dataset.tab === 'users') loadUsers();
    });
  });

  // New buttons
  document.getElementById('new-course-btn').addEventListener('click', () => openCourseModal());
  document.getElementById('new-lesson-btn').addEventListener('click', () => openLessonModal());
  document.getElementById('lesson-course-select').addEventListener('change', loadLessonsTab);

  // Initial load
  loadStats();
})();

/* ===== Stats ===== */
async function loadStats() {
  const wrap = document.getElementById('stats-content');
  try {
    const { stats } = await api.get('/api/admin/stats');
    wrap.innerHTML = `
      <div class="dash-stats">
        <div class="stat-card highlight">
          <div class="label">students</div>
          <div class="value">${stats.students}</div>
        </div>
        <div class="stat-card">
          <div class="label">courses</div>
          <div class="value">${stats.courses}</div>
        </div>
        <div class="stat-card">
          <div class="label">lessons</div>
          <div class="value">${stats.lessons}</div>
        </div>
        <div class="stat-card">
          <div class="label">completions</div>
          <div class="value">${stats.completions}</div>
        </div>
      </div>
      <p class="mono" style="margin-top: 32px; color: var(--ghost); font-size: 13px;">
        Claude feedback calls logged: <strong style="color: var(--pearl);">${stats.feedback_calls}</strong>
      </p>
    `;
  } catch (err) {
    wrap.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
  }
}

/* ===== Courses ===== */
async function loadCourses() {
  const wrap = document.getElementById('courses-table');
  try {
    const { courses } = await api.get('/api/admin/courses');
    // Also stash in a select for the lessons tab
    const select = document.getElementById('lesson-course-select');
    select.innerHTML = '<option value="">— select course —</option>' +
      courses.map((c) => `<option value="${c.id}">${escapeHtml(c.title)}</option>`).join('');

    if (courses.length === 0) {
      wrap.innerHTML = '<p class="mono" style="color: var(--ghost);">No courses yet. Create one!</p>';
      return;
    }

    wrap.innerHTML = `
      <table class="admin-table">
        <thead><tr>
          <th>ID</th><th>Slug</th><th>Title</th><th>Lang</th><th>Lessons</th><th>Position</th><th></th>
        </tr></thead>
        <tbody>
          ${courses.map((c) => `
            <tr>
              <td>${c.id}</td>
              <td>${escapeHtml(c.slug)}</td>
              <td><strong>${escapeHtml(c.title)}</strong></td>
              <td>${escapeHtml(c.language)}</td>
              <td>${c.lesson_count}</td>
              <td>${c.position}</td>
              <td class="actions">
                <button class="edit" data-edit-course="${c.id}">Edit</button>
                <button class="delete" data-delete-course="${c.id}">Delete</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    wrap.querySelectorAll('[data-edit-course]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = Number(b.dataset.editCourse);
        const course = courses.find((c) => c.id === id);
        openCourseModal(course);
      });
    });
    wrap.querySelectorAll('[data-delete-course]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Delete this course AND all its lessons? This cannot be undone.')) return;
        try {
          await api.delete('/api/admin/courses/' + b.dataset.deleteCourse);
          loadCourses();
        } catch (err) { alert(err.message); }
      });
    });
  } catch (err) {
    wrap.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
  }
}

function openCourseModal(course) {
  const isEdit = !!course;
  const c = course || { slug: '', title: '', subtitle: '', language: 'python', icon: '', position: 0 };
  setModal(`
    <h2>${isEdit ? 'Edit course' : 'New course'}</h2>
    <p class="mono" style="color: var(--ghost); font-size: 12px; margin-bottom: 24px;">
      Slugs are URL-safe identifiers like "python-basics".
    </p>
    <form id="course-form">
      <div class="field"><label>Slug</label><input name="slug" value="${escapeAttr(c.slug)}" required /></div>
      <div class="field"><label>Title</label><input name="title" value="${escapeAttr(c.title)}" required /></div>
      <div class="field"><label>Subtitle</label><textarea name="subtitle" rows="2" required>${escapeHtml(c.subtitle)}</textarea></div>
      <div class="field"><label>Language</label>
        <select name="language">
          <option value="python" ${c.language === 'python' ? 'selected' : ''}>Python</option>
          <option value="web" ${c.language === 'web' ? 'selected' : ''}>HTML/CSS</option>
        </select>
      </div>
      <div class="field"><label>Icon (short text, e.g. "Py" or "&lt;/&gt;")</label><input name="icon" value="${escapeAttr(c.icon)}" required /></div>
      <div class="field"><label>Position (lower = first)</label><input name="position" type="number" value="${c.position || 0}" /></div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" id="modal-close">Cancel</button>
        <button type="submit" class="btn btn-lime">${isEdit ? 'Save changes' : 'Create course'}</button>
      </div>
    </form>
  `);
  bindModalClose();
  document.getElementById('course-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd.entries());
    body.position = Number(body.position) || 0;
    try {
      if (isEdit) await api.put('/api/admin/courses/' + course.id, body);
      else        await api.post('/api/admin/courses', body);
      closeModal();
      loadCourses();
    } catch (err) { alert(err.message); }
  });
}

/* ===== Lessons ===== */
async function loadLessonsTab() {
  const wrap = document.getElementById('lessons-table');
  const courseId = document.getElementById('lesson-course-select').value;
  if (!courseId) {
    wrap.innerHTML = '<p class="mono" style="color: var(--ghost);">Pick a course above to see its lessons.</p>';
    return;
  }
  try {
    const { lessons } = await api.get('/api/admin/courses/' + courseId + '/lessons');
    if (lessons.length === 0) {
      wrap.innerHTML = '<p class="mono" style="color: var(--ghost);">No lessons in this course yet.</p>';
      return;
    }
    wrap.innerHTML = `
      <table class="admin-table">
        <thead><tr><th>#</th><th>Slug</th><th>Title</th><th>Duration</th><th></th></tr></thead>
        <tbody>
          ${lessons.map((l) => `
            <tr>
              <td>${l.position}</td>
              <td>${escapeHtml(l.slug)}</td>
              <td><strong>${escapeHtml(l.title)}</strong></td>
              <td>${escapeHtml(l.duration || '')}</td>
              <td class="actions">
                <button class="edit" data-edit-lesson="${l.id}">Edit</button>
                <button class="delete" data-delete-lesson="${l.id}">Delete</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    wrap.querySelectorAll('[data-edit-lesson]').forEach((b) => {
      b.addEventListener('click', async () => {
        const { lesson } = await api.get('/api/admin/lessons/' + b.dataset.editLesson);
        openLessonModal(lesson);
      });
    });
    wrap.querySelectorAll('[data-delete-lesson]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Delete this lesson?')) return;
        try {
          await api.delete('/api/admin/lessons/' + b.dataset.deleteLesson);
          loadLessonsTab();
        } catch (err) { alert(err.message); }
      });
    });
  } catch (err) {
    wrap.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
  }
}

function openLessonModal(lesson) {
  const isEdit = !!lesson;
  const courseId = document.getElementById('lesson-course-select').value;
  if (!isEdit && !courseId) {
    alert('Select a course first from the dropdown.');
    return;
  }
  const l = lesson || {
    course_id: Number(courseId),
    slug: '', title: '', subtitle: '', duration: '',
    concept_heading: '', concept_body: '[]', example_code: '',
    challenge: '', starter_code: '', reference_solution: '', tests: '[]', position: 0,
  };
  setModal(`
    <h2>${isEdit ? 'Edit lesson' : 'New lesson'}</h2>
    <p class="mono" style="color: var(--ghost); font-size: 12px; margin-bottom: 24px;">
      Concept body and tests must be valid JSON. Example body: ["Paragraph one.", "Paragraph two."]
    </p>
    <form id="lesson-form">
      <div class="field"><label>Slug</label><input name="slug" value="${escapeAttr(l.slug)}" required /></div>
      <div class="field"><label>Title</label><input name="title" value="${escapeAttr(l.title)}" required /></div>
      <div class="field"><label>Subtitle</label><input name="subtitle" value="${escapeAttr(l.subtitle)}" /></div>
      <div class="field"><label>Duration (e.g. "10 min")</label><input name="duration" value="${escapeAttr(l.duration)}" /></div>
      <div class="field"><label>Position</label><input name="position" type="number" value="${l.position || 0}" /></div>
      <div class="field"><label>Concept heading</label><input name="concept_heading" value="${escapeAttr(l.concept_heading)}" /></div>
      <div class="field"><label>Concept body (JSON array of paragraphs)</label><textarea name="concept_body" rows="3">${escapeHtml(l.concept_body || '[]')}</textarea></div>
      <div class="field"><label>Example code</label><textarea name="example_code" rows="3">${escapeHtml(l.example_code || '')}</textarea></div>
      <div class="field"><label>Challenge</label><textarea name="challenge" rows="3" required>${escapeHtml(l.challenge)}</textarea></div>
      <div class="field"><label>Starter code</label><textarea name="starter_code" rows="4">${escapeHtml(l.starter_code)}</textarea></div>
      <div class="field"><label>Reference solution (for Claude only)</label><textarea name="reference_solution" rows="4">${escapeHtml(l.reference_solution)}</textarea></div>
      <div class="field"><label>Tests (JSON array — Python only)</label><textarea name="tests" rows="3">${escapeHtml(l.tests || '[]')}</textarea></div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" id="modal-close">Cancel</button>
        <button type="submit" class="btn btn-lime">${isEdit ? 'Save changes' : 'Create lesson'}</button>
      </div>
    </form>
  `);
  bindModalClose();
  document.getElementById('lesson-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd.entries());
    body.position = Number(body.position) || 0;
    body.course_id = isEdit ? lesson.course_id : Number(courseId);
    try {
      if (isEdit) await api.put('/api/admin/lessons/' + lesson.id, body);
      else        await api.post('/api/admin/lessons', body);
      closeModal();
      loadLessonsTab();
    } catch (err) { alert(err.message); }
  });
}

/* ===== Users ===== */
async function loadUsers() {
  const wrap = document.getElementById('users-table');
  try {
    const { users } = await api.get('/api/admin/users');
    wrap.innerHTML = `
      <table class="admin-table">
        <thead><tr>
          <th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>XP</th><th>Done</th><th>Joined</th>
        </tr></thead>
        <tbody>
          ${users.map((u) => `
            <tr>
              <td>${u.id}</td>
              <td><strong>${escapeHtml(u.name)}</strong></td>
              <td>${escapeHtml(u.email)}</td>
              <td>${u.role === 'admin' ? '<span style="color: var(--lime);">★ admin</span>' : 'student'}</td>
              <td>${u.xp}</td>
              <td>${u.lessons_done}</td>
              <td>${new Date(u.created_at).toLocaleDateString()}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (err) {
    wrap.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
  }
}

/* ===== Modal helpers ===== */
function setModal(html) {
  document.getElementById('modal').innerHTML = html;
  document.getElementById('modal-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}
function bindModalClose() {
  const close = document.getElementById('modal-close');
  if (close) close.addEventListener('click', closeModal);
}
document.getElementById('modal-overlay').addEventListener('click', (e) => {
  if (e.target.id === 'modal-overlay') closeModal();
});

/* ===== Helpers ===== */
function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
function escapeAttr(s) { return escapeHtml(s); }
