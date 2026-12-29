// public/js/section-rail.js
// =====================================================================
// A fixed vertical rail on the left edge of the screen showing each
// major section's number (01, 02, 03...). The active section's number
// is highlighted in lime as it enters the viewport.
//
// Targets any <section> with a data-rail attribute, e.g.
//   <section data-rail="courses">  →  shows "01 — courses"
//
// Hidden on small screens to avoid clutter.
// =====================================================================

(function () {
  function init() {
    if (window.innerWidth < 1100) return;

    // Collect all rail-tagged sections in document order
    const sections = Array.from(document.querySelectorAll('[data-rail]'));
    if (sections.length === 0) return;

    // Build the rail
    const rail = document.createElement('nav');
    rail.id = 'section-rail';
    rail.setAttribute('aria-label', 'Page sections');
    rail.innerHTML = sections.map((s, i) => {
      const label = s.dataset.rail;
      const num = String(i + 1).padStart(2, '0');
      return `
        <a class="rail-item" href="#${s.id}" data-rail-index="${i}">
          <span class="rail-num">${num}</span>
          <span class="rail-line"></span>
          <span class="rail-label">${label}</span>
        </a>
      `;
    }).join('');
    document.body.appendChild(rail);

    const items = rail.querySelectorAll('.rail-item');

    // IntersectionObserver tells us which section is closest to centre
    let activeIndex = 0;
    const io = new IntersectionObserver((entries) => {
      // Find the entry with the highest intersection ratio that's visible
      const visible = entries.filter((e) => e.isIntersecting);
      if (visible.length === 0) return;
      visible.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      const idx = sections.indexOf(visible[0].target);
      if (idx !== -1 && idx !== activeIndex) {
        activeIndex = idx;
        items.forEach((el, i) => el.classList.toggle('active', i === idx));
      }
    }, {
      // Active when section's top reaches the upper third of the viewport
      rootMargin: '-30% 0px -50% 0px',
      threshold: [0, 0.25, 0.5, 0.75, 1],
    });
    sections.forEach((s) => io.observe(s));

    // Default-active first one until intersection kicks in
    items[0].classList.add('active');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
