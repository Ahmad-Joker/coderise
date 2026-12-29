// public/js/login.js

(function () {
  const form = document.getElementById('login-form');
  const errBox = document.getElementById('error');
  const btn = document.getElementById('submit-btn');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.style.display = 'none';

    const email = form.email.value.trim();
    const password = form.password.value;

    if (!email || !password) {
      return showError('Please fill in both fields.');
    }

    btn.disabled = true;
    btn.textContent = 'Logging in…';

    try {
      const data = await api.post('/api/login', { email, password });
      // Admins go to admin panel, students to dashboard
      if (data.user && data.user.role === 'admin') {
        window.location.href = '/admin';
      } else {
        window.location.href = '/dashboard';
      }
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
      btn.textContent = 'Log in →';
    }
  });

  function showError(msg) {
    errBox.textContent = msg;
    errBox.style.display = 'block';
  }
})();
