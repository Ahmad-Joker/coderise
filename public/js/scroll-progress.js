// public/js/scroll-progress.js
// =====================================================================
// A thin holographic bar at the top of the page that fills as the user
// scrolls. Uses transform: scaleX so it stays perfectly smooth.
// =====================================================================

(function () {
  const bar = document.createElement('div');
  bar.id = 'scroll-progress-bar';
  bar.style.cssText = `
    position: fixed; left: 0; top: 0; right: 0;
    height: 3px;
    background: linear-gradient(90deg, #ff2d92, #c4f53b, #5af2ff);
    box-shadow: 0 0 20px rgba(196,245,59,.6);
    transform-origin: left center;
    transform: scaleX(0);
    z-index: 9997;
    pointer-events: none;
    will-change: transform;
  `;
  document.body.appendChild(bar);

  let target = 0, current = 0;

  function update() {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    target = h > 0 ? window.scrollY / h : 0;
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();

  function tick() {
    current += (target - current) * 0.15;
    bar.style.transform = `scaleX(${current})`;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
