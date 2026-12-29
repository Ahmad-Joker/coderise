// public/js/magnetic.js
// =====================================================================
// Buttons with class .btn-magnet pull toward the cursor when it's near.
// Uses a simple radius check: if pointer is within X px of the button's
// center, translate the button by a fraction of the offset.
//
// Cheap, GPU-accelerated, no Three.js dependency.
// =====================================================================

(function () {
  function init() {
    // Auto-magnetize the most important CTAs
    document.querySelectorAll('.btn-primary.btn-lg, .btn-lime.btn-lg, .btn-magnet').forEach(setup);
  }

  function setup(btn) {
    const RADIUS = 100;          // pixels of magnetic field
    const STRENGTH = 0.35;        // how much the button moves toward cursor (0..1)

    let rafId = null;
    let tx = 0, ty = 0;          // target translation
    let cx = 0, cy = 0;          // current translation

    function tick() {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      btn.style.transform = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px)`;
      if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    document.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const buttonX = r.left + r.width / 2;
      const buttonY = r.top + r.height / 2;
      const dx = e.clientX - buttonX;
      const dy = e.clientY - buttonY;
      const dist = Math.hypot(dx, dy);

      if (dist < RADIUS) {
        // Pull toward cursor proportional to how close we are
        const factor = 1 - dist / RADIUS;
        tx = dx * STRENGTH * factor;
        ty = dy * STRENGTH * factor;
      } else {
        tx = 0;
        ty = 0;
      }
      if (!rafId) rafId = requestAnimationFrame(tick);
    });

    btn.addEventListener('mouseleave', () => {
      tx = 0;
      ty = 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
