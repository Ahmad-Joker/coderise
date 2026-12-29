// public/js/auth-state.js
// Updates the nav based on whether the user is logged in.
// Also handles nav scroll state and the logout button.

(async function () {
  const nav = document.querySelector('.nav');

  // Add "scrolled" class when page scrolls
  if (nav) {
    const onScroll = () => {
      if (window.scrollY > 40) nav.classList.add('scrolled');
      else nav.classList.remove('scrolled');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Fetch current user
  let user = null;
  try {
    const data = await api.get('/api/me');
    user = data.user;
  } catch (_) { /* if /api/me itself errors, treat as logged out */ }

  // Expose user globally for pages that need it
  window.currentUser = user;
  window.dispatchEvent(new CustomEvent('user-loaded', { detail: user }));

  // Update nav CTA area
  const cta = document.querySelector('.nav-cta');
  if (!cta) return;

  if (user) {
    const isAdmin = user.role === 'admin';
    cta.innerHTML = `
      <span class="nav-user">${escapeHtml(user.name)}</span>
      <a href="/dashboard" class="btn btn-ghost">Dashboard</a>
      ${isAdmin ? '<a href="/admin" class="btn btn-ghost">Admin</a>' : ''}
      <button class="btn btn-lime" id="logout-btn">Log out</button>
    `;
    document.getElementById('logout-btn').addEventListener('click', async () => {
      try { await api.post('/api/logout'); } catch (_) {}
      window.location.href = '/';
    });
  } else {
    cta.innerHTML = `
      <a href="/login" class="btn btn-ghost">Log in</a>
      <a href="/signup" class="btn btn-lime btn-glow">Sign up free →</a>
    `;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }
})();
