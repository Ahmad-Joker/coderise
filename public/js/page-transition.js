// public/js/page-transition.js
// =====================================================================
// On internal link clicks, we slide a holographic gradient panel
// across the screen (left→right), then trigger the actual navigation.
// On the new page's load, the panel slides off (right→left), revealing
// the new content. Creates a "page-as-app" feel without being a SPA.
// =====================================================================

(function () {
  function init() {
    // Build the sweep panel once and keep it in the DOM
    const panel = document.createElement('div');
    panel.id = 'page-sweep';
    panel.style.cssText = `
      position: fixed; inset: 0; z-index: 9996;
      background: linear-gradient(135deg, #ff2d92 0%, #7c3aed 35%, #5af2ff 70%, #c4f53b 100%);
      transform: translateX(-100%);
      transition: transform .5s cubic-bezier(.7, 0, .3, 1);
      pointer-events: none;
      will-change: transform;
    `;
    document.body.appendChild(panel);

    // ----- INCOMING animation: as soon as page loads, slide the panel off -----
    // We start it ON-screen (covering everything) only if we navigated *into*
    // this page from another internal link. Otherwise just leave it hidden.
    if (sessionStorage.getItem('coderise-incoming') === '1') {
      sessionStorage.removeItem('coderise-incoming');
      panel.style.transition = 'none';
      panel.style.transform = 'translateX(0)';
      // force a reflow so the next assignment animates
      // (browsers batch style changes — this read forces them out)
      panel.offsetWidth;
      panel.style.transition = 'transform .5s cubic-bezier(.7, 0, .3, 1)';
      panel.style.transform = 'translateX(100%)';
    }

    // ----- OUTGOING animation: intercept clicks on internal links -----
    document.addEventListener('click', (e) => {
      // Look up the chain in case the click hit a child element of the link
      const link = e.target.closest('a');
      if (!link) return;

      const href = link.getAttribute('href');
      if (!href) return;

      // Only trigger on internal navigations
      if (
        href.startsWith('http')                // external
        || href.startsWith('#')                // in-page anchor
        || href.startsWith('mailto:')
        || href.startsWith('tel:')
        || link.target === '_blank'
        || e.metaKey || e.ctrlKey || e.shiftKey  // user wants to open in a new tab
      ) return;

      // Sweep across, then navigate
      e.preventDefault();
      panel.style.transform = 'translateX(0)';
      sessionStorage.setItem('coderise-incoming', '1');

      setTimeout(() => {
        window.location.href = href;
      }, 450);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
