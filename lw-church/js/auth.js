/* Light & World Church — Login, Sign Up, Forgot Password (client-side demo only) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const USER_RE = /^[a-zA-Z0-9_]{3,20}$/;

  const setErr = (input, msg) => {
    input.classList.toggle('invalid', !!msg);
    input.classList.toggle('valid', !msg && !!input.value);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    const e = input.closest('.field').querySelector('.error-text');
    if (e) e.textContent = msg || '';
  };
  const banner = (el, type, msg) => { el.className = 'alert ' + type; el.textContent = msg; el.hidden = false; };

  // Show / hide password
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.pw-toggle'); if (!b) return;
    const inp = $(b.dataset.target);
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.textContent = show ? 'Hide' : 'Show';
    b.setAttribute('aria-pressed', show);
  });

  const nextUrl = () => {
    const n = new URLSearchParams(location.search).get('next');
    return n && /^[a-z0-9\-]+\.html(\?[\w=&%.\-]*)?$/i.test(n) ? n : null;
  };

  /* ---------- Login ---------- */
  function login() {
    const f = $('#loginForm'), out = $('#loginOut');
    if (LW.session()) { location.replace('account.html'); return; }
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('#loginId'), pw = $('#loginPw');
      let ok = true;
      if (!id.value.trim()) { setErr(id, 'Enter your email or username.'); ok = false; } else setErr(id, '');
      if (!pw.value) { setErr(pw, 'Enter your password.'); ok = false; } else setErr(pw, '');
      if (!ok) return banner(out, 'err', 'Please complete all fields.');
      const key = id.value.trim().toLowerCase();
      const user = LW.users().find(u => (u.email.toLowerCase() === key || u.username.toLowerCase() === key) && u.password === pw.value);
      if (!user) { setErr(pw, ''); return banner(out, 'err', 'Incorrect email/username or password. Please try again or sign up.'); }
      LW.setSession(user.email);
      banner(out, 'ok', `Login successful. Welcome back, ${user.name}!`);
      f.querySelector('button[type=submit]').disabled = true;
      setTimeout(() => { location.href = nextUrl() || (user.role === 'admin' ? 'admin.html' : 'account.html'); }, 900);
    });
    $$('.demo-fill').forEach(b => b.addEventListener('click', () => { $('#loginId').value = b.dataset.id; $('#loginPw').value = b.dataset.pw; }));
  }

  /* ---------- Sign up ---------- */
  function strength(pw) {
    let s = 0;
    if (pw.length >= 8) s++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
    if (/\d/.test(pw)) s++;
    if (/[^\w\s]/.test(pw) || pw.length >= 12) s++;
    return s;
  }

  function signup() {
    const f = $('#signupForm'), out = $('#signupOut');
    const F = { name: $('#suName'), user: $('#suUser'), email: $('#suEmail'), pw: $('#suPw'), cpw: $('#suCpw') };
    const checks = {
      name: () => F.name.value.trim().length < 2 ? 'Enter your full name (at least 2 characters).' : '',
      user: () => !USER_RE.test(F.user.value.trim()) ? 'Use 3–20 letters, numbers or underscores.'
        : LW.users().some(u => u.username.toLowerCase() === F.user.value.trim().toLowerCase()) ? 'That username is taken.' : '',
      email: () => !EMAIL_RE.test(F.email.value.trim()) ? 'Enter a valid email address.'
        : LW.users().some(u => u.email.toLowerCase() === F.email.value.trim().toLowerCase()) ? 'That email is already registered.' : '',
      pw: () => F.pw.value.length < 8 ? 'Password must be at least 8 characters.' : !/[A-Za-z]/.test(F.pw.value) || !/\d/.test(F.pw.value) ? 'Include at least one letter and one number.' : '',
      cpw: () => !F.cpw.value ? 'Please confirm your password.' : F.cpw.value !== F.pw.value ? 'Passwords do not match.' : ''
    };
    Object.keys(F).forEach(k => F[k].addEventListener('blur', () => setErr(F[k], checks[k]())));
    F.pw.addEventListener('input', () => {
      const s = strength(F.pw.value), bar = $('#meterBar');
      bar.style.width = (F.pw.value ? s * 25 : 0) + '%';
      bar.style.background = ['#b42318', '#b42318', '#c9892e', '#7aa33a', '#1a7f4b'][s];
      $('#meterText').textContent = F.pw.value ? ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'][s] : '';
      if (F.cpw.value) setErr(F.cpw, checks.cpw());
    });
    F.cpw.addEventListener('input', () => setErr(F.cpw, checks.cpw()));
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      Object.keys(F).forEach(k => { const m = checks[k](); setErr(F[k], m); if (m) ok = false; });
      if (!ok) return banner(out, 'err', 'Please fix the highlighted fields.');
      const users = LW.users();
      const u = { id: LW.uid(), name: F.name.value.trim(), username: F.user.value.trim(), email: F.email.value.trim().toLowerCase(), password: F.pw.value, role: 'member', createdAt: new Date().toISOString() };
      users.push(u); LW.saveUsers(users); LW.setSession(u.email);
      banner(out, 'ok', 'Account created successfully! Redirecting…');
      setTimeout(() => { location.href = nextUrl() || 'account.html'; }, 1000);
    });
  }

  /* ---------- Forgot password (simulated) ---------- */
  function forgot() {
    const f = $('#forgotForm'), out = $('#forgotOut'), email = $('#fpEmail');
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = email.value.trim().toLowerCase();
      if (!v) { setErr(email, 'Enter your registered email.'); return banner(out, 'err', 'Email is required.'); }
      if (!EMAIL_RE.test(v)) { setErr(email, 'Enter a valid email address.'); return banner(out, 'err', 'That does not look like an email address.'); }
      setErr(email, '');
      const user = LW.users().find(u => u.email.toLowerCase() === v);
      if (!user) return banner(out, 'err', 'No account was found with that email address.');
      if (!confirm(`Send a password reset link to ${v}?`)) return;
      banner(out, 'ok', `A password reset link has been sent to ${v}. (Simulation — no real email is sent.)`);
      $('#resetBox').hidden = false;
      $('#resetBox').dataset.email = user.email;
    });
    // simulated reset step
    const rf = $('#resetForm');
    rf.addEventListener('submit', (e) => {
      e.preventDefault();
      const p1 = $('#rpNew'), p2 = $('#rpConfirm'), ro = $('#resetOut');
      const email = $('#resetBox').dataset.email;
      let ok = true;
      const m1 = p1.value.length < 8 || !/[A-Za-z]/.test(p1.value) || !/\d/.test(p1.value) ? 'At least 8 characters with a letter and a number.' : '';
      const m2 = p1.value !== p2.value ? 'Passwords do not match.' : '';
      setErr(p1, m1); setErr(p2, m2);
      if (m1 || m2) return banner(ro, 'err', 'Please fix the errors above.');
      const users = LW.users(); const u = users.find(x => x.email === email);
      if (u) { u.password = p1.value; LW.saveUsers(users); }
      banner(ro, 'ok', 'Password updated. You can now log in.');
      setTimeout(() => location.href = 'login.html', 1400);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const p = document.body.dataset.page;
    ({ login, signup, forgot }[p] || (() => { }))();
  });
})();
