// public/js/dashboard.js — student dashboard with hero block + 3D course carousel

(async function () {
  const root = document.getElementById('dash-content');

  // Wait for auth-state.js to populate currentUser
  await new Promise((resolve) => {
    if (window.currentUser !== undefined) return resolve();
    window.addEventListener('user-loaded', resolve, { once: true });
  });

  if (!window.currentUser) {
    root.innerHTML = `
      <div class="auth-card">
        <span class="eyebrow">/ sign in needed</span>
        <h1 style="margin-top: 16px;">Log in to <em class="holo-text" style="font-style:italic; font-weight:200;">see progress.</em></h1>
        <p class="subtitle">Your dashboard appears here once you're signed in.</p>
        <a href="/login" class="btn btn-lime btn-block btn-lg">Log in →</a>
        <div class="form-foot">
          New here? <a href="/signup">Sign up</a>
        </div>
      </div>
    `;
    return;
  }

  try {
    const data = await api.get('/api/me/progress');
    renderDashboard(root, data);
  } catch (err) {
    root.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
  }
})();

function renderDashboard(root, data) {
  const user = window.currentUser;
  const totalLessons = data.courses.reduce((sum, c) => sum + c.total, 0);
  const lessonsDone = data.courses.reduce((sum, c) => sum + c.done, 0);
  const coursesComplete = data.courses.filter((c) => c.done === c.total && c.total > 0).length;
  const firstName = user.name.toLowerCase().split(' ')[0];

  root.innerHTML = `
    <!-- Big hero block -->
    <div class="dash-hero">
      <div class="dash-hero-shape dash-shape-1"></div>
      <div class="dash-hero-shape dash-shape-2"></div>
      <div class="dash-hero-shape dash-shape-3"></div>

      <div class="dash-hero-content">
        <span class="eyebrow">/ welcome back</span>
        <h1 class="dash-hero-title">
          hey, <em class="holo-text">${escapeHtml(firstName)}.</em>
        </h1>
        <p class="dash-hero-sub">
          you've completed <strong style="color: var(--pearl);">${lessonsDone}</strong> ${lessonsDone === 1 ? 'lesson' : 'lessons'}
          and earned <strong style="color: var(--lime);">${data.xp} XP</strong>.
          ${lessonsDone === totalLessons ? "you've finished every lesson — incredible." :
            lessonsDone === 0 ? "ready to start?" :
            `${totalLessons - lessonsDone} ${(totalLessons - lessonsDone) === 1 ? 'lesson' : 'lessons'} left.`}
        </p>
        <div style="margin-top: 28px;">
          ${lessonsDone < totalLessons ? `
            <a href="/courses" class="btn btn-lime btn-arrow"><span>continue learning</span><span class="arrow-slide">→</span></a>
          ` : `
            <a href="/courses" class="btn btn-ghost btn-lg">browse courses</a>
          `}
        </div>
      </div>
    </div>

    <div class="dash-stats">
      <div class="stat-card highlight">
        <div class="label">total xp</div>
        <div class="value"><span data-count="${data.xp}">0</span><span style="color: rgba(254,249,255,.5); font-size: 24px;"> ✦</span></div>
      </div>
      <div class="stat-card">
        <div class="label">lessons done</div>
        <div class="value"><span data-count="${lessonsDone}">0</span><span style="font-size: 20px; color: var(--ghost);">/${totalLessons}</span></div>
      </div>
      <div class="stat-card">
        <div class="label">courses complete</div>
        <div class="value"><span data-count="${coursesComplete}">0</span></div>
      </div>
      <div class="stat-card">
        <div class="label">recent activity</div>
        <div class="value" style="font-size: 24px;">${data.completed.length ? formatRelative(data.completed[0].completed_at) : 'nothing yet'}</div>
      </div>
    </div>

    <!-- 3D rotating carousel of enrolled courses -->
    <h2 class="dash-section-title">your courses</h2>
    <p class="mono" style="color: var(--ghost); font-size: 13px; margin-bottom: 24px;">
      Drag left/right or use the arrows. The wheel spins as you scroll.
    </p>
    <div class="dash-carousel" id="dash-carousel">
      <button class="carousel-arrow carousel-prev" aria-label="Previous"><span>‹</span></button>
      <button class="carousel-arrow carousel-next" aria-label="Next"><span>›</span></button>
      <div class="carousel-stage" id="carousel-stage">
        ${data.courses.map((c) => carouselCard(c)).join('')}
      </div>
    </div>

    ${data.completed.length ? `
      <h2 class="dash-section-title">recently completed</h2>
      <div class="lesson-list">
        ${data.completed.slice(0, 5).map((c) => `
          <a href="/lesson?course=${encodeURIComponent(c.course_slug)}&lesson=${encodeURIComponent(c.lesson_slug)}"
             class="lesson-item complete">
            <div class="lesson-item-num">✓</div>
            <div class="lesson-item-body">
              <div class="lesson-item-meta">${escapeHtml(c.course_title)} · ${formatRelative(c.completed_at)}</div>
              <h3>${escapeHtml(c.lesson_title)}</h3>
            </div>
            <div class="lesson-item-arrow">→</div>
          </a>
        `).join('')}
      </div>
    ` : ''}
  `;

  // Animate the count-ups
  document.querySelectorAll('[data-count]').forEach((el) => {
    const target = parseFloat(el.dataset.count) || 0;
    el.textContent = '0';
    animateCount(el, target);
  });

  // Wire up the 3D carousel
  setupCarousel(data.courses);
}

/* ============================================================
   3D rotating carousel
   ============================================================ */
function carouselCard(c) {
  const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
  return `
    <a href="/course?slug=${encodeURIComponent(c.slug)}" class="carousel-card">
      <div class="carousel-card-inner">
        <div class="carousel-card-icon">${escapeHtml(c.icon)}</div>
        <div class="carousel-card-meta">
          <span class="mono" style="font-size: 10px; letter-spacing: .2em; color: var(--lime); text-transform: uppercase;">${c.done}/${c.total} lessons</span>
        </div>
        <h3 class="carousel-card-title">${escapeHtml(c.title)}</h3>
        <div class="progress-bar"><div class="progress-bar-fill" style="width: ${pct}%;"></div></div>
        <span class="mono" style="font-size: 10px; letter-spacing: .25em; color: var(--ghost); text-transform: uppercase; margin-top: 16px; display: block;">
          ${pct === 100 ? '✓ complete' : pct + '% done'}
        </span>
      </div>
    </a>
  `;
}

function setupCarousel(courses) {
  const stage = document.getElementById('carousel-stage');
  const wrap  = document.getElementById('dash-carousel');
  if (!stage || !wrap) return;

  const cards = stage.querySelectorAll('.carousel-card');
  const N = cards.length;
  if (N === 0) return;

  const radius = 360;            // distance from centre to each card on the wheel
  const angleStep = (Math.PI * 2) / N;
  let activeIndex = 0;

  function layout() {
    cards.forEach((card, i) => {
      // Card's angle on the wheel relative to the active one
      const offset = i - activeIndex;
      const angle = offset * angleStep;
      const x = Math.sin(angle) * radius;
      const z = -Math.cos(angle) * radius + radius; // bring forward so active is at z=0
      const rotateY = -angle * (180 / Math.PI) * 0.4;  // slight 3D rotation per card
      const opacity = Math.max(0.25, Math.cos(angle));
      card.style.transform = `translate(-50%, -50%) translate3d(${x}px, 0, ${z}px) rotateY(${rotateY}deg)`;
      card.style.opacity = opacity.toFixed(2);
      card.style.zIndex = Math.round(100 + Math.cos(angle) * 100);
    });
  }
  layout();

  // Arrows
  wrap.querySelector('.carousel-prev').addEventListener('click', (e) => {
    e.preventDefault();
    activeIndex = (activeIndex - 1 + N) % N;
    layout();
  });
  wrap.querySelector('.carousel-next').addEventListener('click', (e) => {
    e.preventDefault();
    activeIndex = (activeIndex + 1) % N;
    layout();
  });

  // Drag-to-rotate
  let dragging = false;
  let dragStartX = 0;
  let dragStartIndex = 0;
  stage.addEventListener('mousedown', (e) => {
    dragging = true;
    dragStartX = e.clientX;
    dragStartIndex = activeIndex;
    stage.style.cursor = 'grabbing';
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    const newIndex = dragStartIndex - dx / 120;
    activeIndex = ((Math.round(newIndex) % N) + N) % N;
    layout();
  });
  window.addEventListener('mouseup', () => {
    dragging = false;
    stage.style.cursor = 'grab';
  });

  // Scroll-driven rotation: as the carousel section scrolls past, the
  // wheel rotates a half-turn — adds passive cinema even if you don't drag.
  function onScroll() {
    if (dragging) return;
    const r = wrap.getBoundingClientRect();
    const visibleArea = 1 - Math.max(0, Math.min(1, r.top / window.innerHeight));
    // Map 0..1 to a fractional offset; floor it so we keep snap behavior on click
    const drift = (visibleArea - 0.5) * 0.6 * N;
    const desired = ((Math.round(drift) % N) + N) % N;
    if (desired !== activeIndex && !dragging) {
      activeIndex = desired;
      layout();
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
}

function animateCount(el, target) {
  const duration = 1200;
  const start = performance.now();
  function step(now) {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    const v = Math.round(target * eased);
    el.textContent = target >= 1000 ? v.toLocaleString() : String(v);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function formatRelative(timestamp) {
  if (!timestamp) return '';
  const then = new Date(timestamp);
  const diff = (Date.now() - then.getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return then.toLocaleDateString();
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
