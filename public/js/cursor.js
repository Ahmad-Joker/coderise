// public/js/cursor.js
// =====================================================================
// Custom cursor that follows the mouse with two parts:
//   - a small bright "dot" that moves instantly (the precise pointer)
//   - a larger ring that lerps behind it (the trailing visual)
// On hover targets (a, button, [data-cursor]), the ring grows and snaps.
// Disabled on touch devices and small screens.
// =====================================================================

(function () {
  // Touch / small screen → don't render at all
  if (window.matchMedia('(hover: none)').matches) return;
  if (window.innerWidth < 768) return;

  // ---------- DOM ----------
  const dot = document.createElement('div');
  dot.id = 'cursor-dot';
  dot.style.cssText = `
    position: fixed; top: 0; left: 0;
    width: 8px; height: 8px;
    background: #c4f53b;
    border-radius: 50%;
    box-shadow: 0 0 12px #c4f53b, 0 0 24px #c4f53b;
    pointer-events: none;
    z-index: 9999;
    mix-blend-mode: screen;
    transform: translate3d(-50%, -50%, 0);
    will-change: transform;
  `;

  const ring = document.createElement('div');
  ring.id = 'cursor-ring';
  ring.style.cssText = `
    position: fixed; top: 0; left: 0;
    width: 36px; height: 36px;
    border: 1.5px solid rgba(196,245,59,.6);
    background: rgba(196,245,59,.05);
    backdrop-filter: blur(2px);
    border-radius: 50%;
    pointer-events: none;
    z-index: 9998;
    mix-blend-mode: screen;
    transform: translate3d(-50%, -50%, 0) scale(1);
    transition: border-color .3s, background .3s;
    will-change: transform;
  `;

  document.body.appendChild(dot);
  document.body.appendChild(ring);

  // ---------- State ----------
  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let rx = mx, ry = my;
  let scale = 1;
  let targetScale = 1;

  document.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
  });

  // Listen to mouse-over on interactive things and adjust scale
  document.addEventListener('mouseover', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const interactive = target.closest('a, button, [data-cursor], input, textarea, select');
    const big = target.closest('[data-cursor="big"]');
    targetScale = big ? 2.4 : interactive ? 1.6 : 1;
  });
  document.addEventListener('mouseleave', () => { targetScale = 1; });

  // ---------- Animation loop ----------
  function tick() {
    rx += (mx - rx) * 0.22;
    ry += (my - ry) * 0.22;
    scale += (targetScale - scale) * 0.18;

    dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale})`;

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Hide system cursor only after our cursor is visible
  document.documentElement.style.cursor = 'none';
  // …but keep cursors on inputs so people know they can type
  const fix = document.createElement('style');
  fix.textContent = `
    a, button { cursor: none !important; }
    input, textarea, select { cursor: text; }
    @media (prefers-reduced-motion: reduce) {
      html { cursor: auto !important; }
      a, button { cursor: pointer !important; }
      #cursor-dot, #cursor-ring { display: none !important; }
    }
  `;
  document.head.appendChild(fix);
})();
