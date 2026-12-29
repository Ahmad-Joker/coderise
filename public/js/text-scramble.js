// public/js/text-scramble.js
// =====================================================================
// On hover of any element with [data-scramble], temporarily replace its
// text with random characters that "decode" back to the original — like
// a matrix/decryption effect. Resolves in ~600ms.
//
// Usage:
//   <a data-scramble>Browse courses</a>
//
// Auto-applied to: section eyebrows, primary nav links.
// =====================================================================

(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const CHARS = '!<>-_\\/[]{}—=+*^?#';

  function init() {
    // Auto-tag eyebrows + nav links so we don't have to mark up each one
    document.querySelectorAll('.eyebrow, .nav-links a').forEach((el) => {
      if (!el.hasAttribute('data-scramble')) el.setAttribute('data-scramble', '');
    });

    document.querySelectorAll('[data-scramble]').forEach(setup);
  }

  function setup(el) {
    let raf = 0;
    let original = el.textContent;
    let busy = false;

    el.addEventListener('mouseenter', () => {
      if (busy) return;
      busy = true;
      original = el.textContent; // re-capture in case content changed
      scramble(el, original, () => { busy = false; });
    });
  }

  function scramble(el, finalText, done) {
    const length = finalText.length;
    const queue = [];
    for (let i = 0; i < length; i++) {
      const from = el.textContent[i] || '';
      const to = finalText[i];
      const start = Math.floor(Math.random() * 20);          // when this char starts cycling
      const end = start + Math.floor(Math.random() * 20);     // when it locks in
      queue.push({ from, to, start, end, char: '' });
    }

    let frame = 0;
    function update() {
      let output = '';
      let complete = 0;
      for (const item of queue) {
        if (frame >= item.end) {
          complete++;
          output += item.to;
        } else if (frame >= item.start) {
          if (!item.char || Math.random() < 0.3) {
            item.char = CHARS[Math.floor(Math.random() * CHARS.length)];
          }
          output += `<span style="color: var(--lime);">${item.char}</span>`;
        } else {
          output += item.from;
        }
      }
      el.innerHTML = output;
      if (complete === queue.length) {
        // Restore original (so we don't accumulate spans)
        el.textContent = finalText;
        done && done();
      } else {
        frame++;
        requestAnimationFrame(update);
      }
    }
    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
