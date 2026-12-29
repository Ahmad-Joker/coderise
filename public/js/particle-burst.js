// public/js/particle-burst.js
// =====================================================================
// On click of any .btn or [data-burst], spawn 14 tiny coloured particles
// from the click point that fly outward and fade. Pure DOM elements,
// not canvas, so they layer correctly on top of everything.
//
// One global event listener — minimal cost. Each particle removes itself
// from the DOM when its animation ends.
// =====================================================================

(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const COLORS = ['#c4f53b', '#ff2d92', '#5af2ff', '#a855f7', '#fef9ff'];
  const COUNT = 14;

  function init() {
    document.addEventListener('click', (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const trigger = target.closest('.btn, [data-burst]');
      if (!trigger) return;
      burst(e.clientX, e.clientY);
    });
  }

  function burst(x, y) {
    for (let i = 0; i < COUNT; i++) {
      const angle = (Math.PI * 2 * i) / COUNT + Math.random() * 0.5;
      const distance = 40 + Math.random() * 60;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;

      const p = document.createElement('span');
      const size = 4 + Math.random() * 5;
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      p.style.cssText = `
        position: fixed;
        left: ${x}px; top: ${y}px;
        width: ${size}px; height: ${size}px;
        background: ${color};
        border-radius: 50%;
        pointer-events: none;
        z-index: 9999;
        box-shadow: 0 0 12px ${color};
        transform: translate(-50%, -50%);
        will-change: transform, opacity;
      `;
      document.body.appendChild(p);

      // Use the Web Animations API — cleaner than CSS keyframes
      // and removes the element automatically when done.
      const anim = p.animate([
        { transform: `translate(-50%, -50%) translate(0, 0) scale(1)`, opacity: 1 },
        { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(0.2)`, opacity: 0 },
      ], {
        duration: 600 + Math.random() * 200,
        easing: 'cubic-bezier(.16, 1, .3, 1)',
        fill: 'forwards',
      });
      anim.onfinish = () => p.remove();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
