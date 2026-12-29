// public/js/courses.js — z-stack scroll scene + regular grid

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
  const stage = document.getElementById('zstack-stage');
  const grid = document.getElementById('courses-grid');
  if (!stage && !grid) return;

  let courses;
  try {
    ({ courses } = await api.get('/api/courses'));
  } catch (err) {
    if (grid) grid.innerHTML = `<div class="error-banner">Could not load courses: ${escapeHtml(err.message)}</div>`;
    return;
  }

  if (stage) renderStack(stage, courses);
  if (grid) grid.innerHTML = courses.map(courseCardHTML).join('');
})();

/* ============================================================
   Z-STACK scene
   ============================================================ */
function renderStack(stage, courses) {
  // Build N cards, all stacked in the centre of the stage.
  // CSS controls baseline; JS only sets transforms based on scroll.
  stage.innerHTML = courses.map((c, i) => {
    const preview = CARD_PREVIEWS[c.slug] || {};
    const accent = preview.accent || { glow: 'rgba(124,58,237,.25)', from: '#7c3aed', to: '#5af2ff' };
    return `
      <article class="zstack-card" data-index="${i}"
               style="--card-glow: ${accent.glow}; --card-icon-from: ${accent.from}; --card-icon-to: ${accent.to};">
        <div class="zstack-card-icon">${escapeHtml(c.icon)}</div>
        <div class="zstack-card-meta">
          <span class="mono" style="font-size: 10px; letter-spacing: .2em; color: var(--lime); text-transform: uppercase;">course / 0${c.position}</span>
          <span class="mono" style="font-size: 10px; letter-spacing: .2em; color: var(--ghost); text-transform: uppercase;">${c.lessonCount} lessons</span>
        </div>
        <h2 class="zstack-card-title">${escapeHtml(c.title)}</h2>
        <p class="zstack-card-sub">${escapeHtml(c.subtitle)}</p>
        ${preview.code ? `
          <div class="zstack-card-preview">
            <div class="zstack-card-preview-head">
              <span class="course-card-dot r"></span>
              <span class="course-card-dot y"></span>
              <span class="course-card-dot g"></span>
              <span class="course-card-filename">${escapeHtml(preview.filename || '')}</span>
            </div>
            <pre class="course-card-code">${preview.code}</pre>
          </div>
        ` : ''}
        <a href="/course?slug=${encodeURIComponent(c.slug)}" class="btn btn-lime btn-arrow zstack-card-cta">
          <span>start course</span><span class="arrow-slide">→</span>
        </a>
      </article>
    `;
  }).join('');

  document.getElementById('zstack-total').textContent = String(courses.length).padStart(2, '0');

  // Scroll-driven layout. The container is N+1 viewports tall:
  //   first viewport: ramp from "stacked" to "first card front-and-center"
  //   each subsequent viewport: card N exits, card N+1 takes its place
  const cards = stage.querySelectorAll('.zstack-card');
  const fill = document.getElementById('zstack-fill');
  const currentLabel = document.getElementById('zstack-current');
  const section = document.getElementById('zstack');

  // Make section height = (cards.length + 1) viewports
  section.style.height = `${(courses.length + 1) * 100}vh`;

  function update() {
    const r = section.getBoundingClientRect();
    const total = section.offsetHeight - window.innerHeight;
    const scrolled = -r.top;
    const p = Math.max(0, Math.min(1, scrolled / total));

    // Total span across all cards (0..N)
    const t = p * courses.length;
    fill.style.transform = `scaleX(${p})`;
    const visibleIndex = Math.min(courses.length - 1, Math.floor(t + 0.3));
    currentLabel.textContent = String(visibleIndex + 1).padStart(2, '0');

    cards.forEach((card, i) => {
      // localT: 0 = card hasn't entered, 1 = card is centered, 2 = card has left
      const localT = t - i;

      let translateZ, rotateX, translateY, opacity;

      if (localT < -1) {
        // Far behind in stack
        translateZ = -300 - i * 80;
        rotateX = 0;
        translateY = -i * 12; // slight stagger up
        opacity = Math.max(0, 1 + (localT + 1) * 1.5);
      } else if (localT < 0) {
        // Coming forward — interpolate from stack to centre
        const k = localT + 1; // 0..1
        const eased = easeOut(k);
        translateZ = (-300 - i * 80) * (1 - eased);
        rotateX = 0;
        translateY = -i * 12 * (1 - eased);
        opacity = 1;
      } else if (localT < 1) {
        // Front position drifting away
        const k = localT; // 0..1
        const eased = easeIn(k);
        translateZ = 0 + eased * 100;
        rotateX = -eased * 25;       // tilts back as it leaves
        translateY = -eased * 200;    // floats up off the screen
        opacity = 1 - k;
      } else {
        // Already gone
        translateZ = 200;
        translateY = -300;
        rotateX = -25;
        opacity = 0;
      }

      card.style.transform = `translate3d(-50%, calc(-50% + ${translateY}px), ${translateZ}px) rotateX(${rotateX}deg)`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = 100 - i;
    });
  }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeIn(t) { return t * t; }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

/* ============================================================
   Regular grid (unchanged from before)
   ============================================================ */
function courseCardHTML(c) {
  const preview = CARD_PREVIEWS[c.slug] || {};
  const accent = preview.accent || { glow: 'rgba(124,58,237,.25)', from: '#7c3aed', to: '#5af2ff' };
  const done = c.completedCount || 0;
  const pct = Math.round((done / c.lessonCount) * 100);

  return `
    <a href="/course?slug=${encodeURIComponent(c.slug)}" class="course-card"
       style="--card-glow: ${accent.glow}; --card-icon-from: ${accent.from}; --card-icon-to: ${accent.to};">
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
    </a>
  `;
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
