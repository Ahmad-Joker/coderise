// public/js/api.js
// Tiny wrapper around fetch() that:
//  - sends/receives JSON
//  - includes session cookies automatically
//  - throws a useful error on non-2xx so caller can `try/catch`
//
// Usage:
//   const data = await api.get('/api/courses');
//   const result = await api.post('/api/login', { email, password });

(function () {
  async function request(method, url, body) {
    const opts = {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
    };
    if (body !== undefined) opts.body = JSON.stringify(body);

    const res = await fetch(url, opts);
    let data = {};
    try { data = await res.json(); } catch (_) { /* not all responses have JSON bodies */ }

    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  window.api = {
    get:    (url) => request('GET', url),
    post:   (url, body) => request('POST', url, body || {}),
    put:    (url, body) => request('PUT', url, body || {}),
    delete: (url) => request('DELETE', url),
  };
})();
