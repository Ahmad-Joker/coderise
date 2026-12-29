// public/js/course.js — single course view

(async function () {
  const root = document.getElementById('course-content');
  const slug = new URLSearchParams(window.location.search).get('slug');
  if (!slug) {
    root.innerHTML = '<div class="error-banner">No course specified.</div>';
    return;
  }

  try {
    const { course, lessons } = await api.get('/api/courses/' + encodeURIComponent(slug));
    document.title = `${course.title} — CodeRise`;

    const done = lessons.filter((l) => l.completed).length;
    const pct = Math.round((done / lessons.length) * 100);

    root.innerHTML = `
      <a href="/courses" class="mono" style="display:inline-block; font-size: 11px; text-transform: uppercase; letter-spacing: .2em; color: var(--ghost); margin-bottom: 32px;">
        ← all courses
      </a>

      <div style="display: grid; gap: 40px; align-items: end; grid-template-columns: 1fr; margin-bottom: 60px;" id="course-head">
        <div>
          <span class="eyebrow">/ course / ${String(course.id).padStart(2, '0')}</span>
          <h1 class="section-title" style="margin-top: 24px;">
            ${escapeHtml(splitFirst(course.title)[0])}<br/>
            <em class="holo-text">${escapeHtml(splitFirst(course.title)[1])}</em>
          </h1>
          <p class="mono" style="margin-top: 24px; max-width: 540px; color: var(--ghost); font-size: 14px; line-height: 1.7;">
            ${escapeHtml(course.subtitle)}
          </p>
        </div>
      </div>

      <div class="glass-strong" style="padding: 32px; margin-bottom: 60px; max-width: 360px;">
        <div class="mono" style="font-size: 10px; text-transform: uppercase; letter-spacing: .25em; color: var(--lime);">/ progress</div>
        <div class="serif" style="font-size: 64px; line-height: 1; margin-top: 8px;">
          ${pct}<span style="color: var(--lime); font-size: 40px;">%</span>
        </div>
        <div class="mono" style="font-size: 12px; color: var(--ghost); margin-top: 4px;">
          ${done} / ${lessons.length} lessons
        </div>
        <div class="progress-bar" style="margin-top: 16px;">
          <div class="progress-bar-fill" style="width: ${pct}%;"></div>
        </div>
      </div>

      <div class="mono" style="font-size: 10px; text-transform: uppercase; letter-spacing: .25em; color: var(--ghost); margin-bottom: 16px;">/ lessons</div>
      <div class="lesson-list">
        ${lessons.map((l, i) => `
          <a href="/lesson?course=${encodeURIComponent(course.slug)}&lesson=${encodeURIComponent(l.slug)}"
             class="lesson-item ${l.completed ? 'complete' : ''}">
            <div class="lesson-item-num">${l.completed ? '✓' : String(i + 1).padStart(2, '0')}</div>
            <div class="lesson-item-body">
              <div class="lesson-item-meta">lesson ${i + 1} · ${escapeHtml(l.duration)}</div>
              <h3>${escapeHtml(l.title)}</h3>
              <p>${escapeHtml(l.subtitle)}</p>
            </div>
            <div class="lesson-item-arrow">→</div>
          </a>
        `).join('')}
      </div>

      <div style="text-align: center; margin-top: 60px;">
        <a href="/lesson?course=${encodeURIComponent(course.slug)}&lesson=${encodeURIComponent(lessons[Math.min(done, lessons.length - 1)].slug)}"
           class="btn btn-lime btn-lg">
          ${done === 0
            ? 'Start lesson 1 →'
            : done === lessons.length
              ? '✦ Course complete'
              : `Continue: lesson ${Math.min(done + 1, lessons.length)} →`}
        </a>
      </div>
    `;
  } catch (err) {
    root.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
  }
})();

function splitFirst(s) {
  const parts = s.split(' ');
  if (parts.length === 1) return [s, ''];
  return [parts[0], parts.slice(1).join(' ')];
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
