// public/js/home.js — fetches courses, renders cards with glass-shatter entrance

const CARD_PREVIEWS = {
  'python-basics': {
    code: `<span class="cmt"># lesson 01 — variables</span>
<span class="kw">city</span> = <span class="str">"Alexandria"</span>
<span class="fn">print</span>(city)`,
    filename: 'first.py',
    accent: { glow: 'rgba(247,215,116,.25)', from: '#f7d774', to: '#ff2d92' },
  },
  'html-css-basics': {
    code: `<span class="kw">&lt;style&gt;</span>
  <span class="fn">h1</span> { <span class="cmt">color: #ff2d92;</span> }
<span class="kw">&lt;/style&gt;</span>`,
    filename: 'index.html',
    accent: { glow: 'rgba(255,45,146,.25)', from: '#ff2d92', to: '#7c3aed' },
  },
};

(async function () {
  const grid = document.getElementById('home-courses-grid');
  if (!grid) return;

  try {
    const { courses } = await api.get('/api/courses');
    grid.innerHTML = courses.map(courseCardHTML).join('');
    armShatter(grid);
  } catch (err) {
    grid.innerHTML = `<div class="error-banner">Could not load courses: ${escapeHtml(err.message)}</div>`;
  }
})();

/**
 * Glass-shatter entrance.
 * Each card is wrapped in .shatter-wrap with 9 .shard divs (3x3 grid).
 * On enter, the shards fly into place from random offsets and the
 * inner card fades in.
 */
function armShatter(grid) {
  const cards = grid.querySelectorAll('.course-card');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('shatter-in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.25 });
  cards.forEach((card) => io.observe(card));
}

function courseCardHTML(c) {
  const preview = CARD_PREVIEWS[c.slug] || {};
  const accent = preview.accent || { glow: 'rgba(124,58,237,.25)', from: '#7c3aed', to: '#5af2ff' };
  const done = c.completedCount || 0;
  const pct = Math.round((done / c.lessonCount) * 100);

  // 9 shards at random starting offsets — each one flies in and assembles.
  // Their final positions are computed in CSS via background-position +
  // clip-path so they tile the card surface perfectly when assembled.
  const shards = Array.from({ length: 9 }).map((_, i) => {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const dx = (Math.random() - 0.5) * 200;
    const dy = (Math.random() - 0.5) * 200;
    const rot = (Math.random() - 0.5) * 60;
    const delay = (i * 30) + Math.random() * 80;
    return `<span class="shard" data-r="${row}" data-c="${col}"
              style="--dx:${dx}px;--dy:${dy}px;--rot:${rot}deg;--delay:${delay}ms;"></span>`;
  }).join('');

  return `
    <a href="/course?slug=${encodeURIComponent(c.slug)}" class="course-card pre-shatter"
       style="--card-glow: ${accent.glow}; --card-icon-from: ${accent.from}; --card-icon-to: ${accent.to};">
      <div class="shatter-shards" aria-hidden="true">${shards}</div>
      <div class="course-card-inner">
        <div class="course-card-top">
          <div class="course-card-icon">${escapeHtml(c.icon)}</div>
          <div class="course-card-arrow">→</div>
        </div>
        <div class="label">course / ${String(c.position).padStart(2, '0')}</div>
        <h3>${escapeHtml(c.title)}</h3>
        <p class="description">${escapeHtml(c.subtitle)}</p>
        ${preview.code ? `
          <div class="course-card-preview">
            <div class="course-card-preview-head">
              <span class="course-card-dot r"></span>
              <span class="course-card-dot y"></span>
              <span class="course-card-dot g"></span>
              <span class="course-card-filename">${escapeHtml(preview.filename)}</span>
            </div>
            <pre class="course-card-code">${preview.code}</pre>
          </div>
        ` : ''}
        <div class="course-card-foot">
          <div class="course-card-progress">
            <small>progress</small>
            ${done} <span style="color: var(--lime);">/</span> ${c.lessonCount}
          </div>
          <span class="course-card-cta">start →</span>
        </div>
        <div class="progress-bar"><div class="progress-bar-fill" style="width: ${pct}%;"></div></div>
      </div>
    </a>
  `;
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
