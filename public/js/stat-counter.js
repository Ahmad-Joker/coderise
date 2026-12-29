// public/js/stat-counter.js
// =====================================================================
// Animates any element with [data-count="<number>"] from 0 up to that
// number when it scrolls into view. Eases out so the animation feels
// expensive — not linear.
// =====================================================================

(function () {
  function init() {
    const targets = document.querySelectorAll('[data-count]');
    if (!targets.length) return;

    // Don't animate twice — once an element is done, we unobserve it.
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animate(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.4 });

    targets.forEach((el) => {
      el.textContent = '0';            // start at 0 so the user sees the run-up
      io.observe(el);
    });
  }

  function animate(el) {
    const target = parseFloat(el.dataset.count) || 0;
    const duration = 1200;             // milliseconds
    const start = performance.now();

    function step(now) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      // ease-out cubic — fast at first, gentle at the end
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(target * eased);

      // For numbers ≥1000, format with commas (e.g. 12,400)
      el.textContent = target >= 1000 ? value.toLocaleString() : String(value);

      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
