// public/js/signup.js — handles signup form submission

(function () {
  const form = document.getElementById('signup-form');
  const errBox = document.getElementById('error');
  const btn = document.getElementById('submit-btn');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.style.display = 'none';

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const password = form.password.value;

    if (!name || !email || !password) {
      return showError('Please fill in every field.');
    }
    if (password.length < 6) {
      return showError('Password must be at least 6 characters.');
    }

    btn.disabled = true;
    btn.textContent = 'Creating account…';

    try {
      await api.post('/api/signup', { name, email, password });
      window.location.href = '/dashboard';
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
      btn.textContent = 'Create account →';
    }
  });

  function showError(msg) {
    errBox.textContent = msg;
    errBox.style.display = 'block';
  }
})();
