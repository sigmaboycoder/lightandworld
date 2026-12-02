/* Light & World Church — shared UI + page logic */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { esc } = LW;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Toast ---------- */
  window.toast = (msg) => {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(window.__tt);
    window.__tt = setTimeout(() => t.classList.remove('show'), 2800);
  };

  /* ---------- Header: nav, auth state ---------- */
  function initNav() {
    const page = document.body.dataset.page;
    $$('.menu a[data-page]').forEach(a => a.classList.toggle('active', a.dataset.page === page));
    const ham = $('.hamburger'), menu = $('#menu');
    if (ham && menu) {
      ham.addEventListener('click', () => {
        const open = menu.classList.toggle('open');
        ham.setAttribute('aria-expanded', open);
      });
    }
    const s = LW.session();
    const authLink = $('#authLink');
    if (authLink) {
      authLink.textContent = s ? 'My Account' : 'Login';
      authLink.href = s ? 'account.html' : 'login.html';
      if (page === 'account' || page === 'login') authLink.classList.add('active');
    }
    const adminLink = $('#adminLink');
    if (adminLink) adminLink.hidden = !LW.isAdmin();
    const logoutLink = $('#logoutLink');
    if (logoutLink) {
      logoutLink.hidden = !s;
      logoutLink.addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Do you want to log out?')) { LW.clearSession(); location.href = 'index.html'; }
      });
    }
    const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
  }

  /* ---------- Animations ---------- */
  function initRipple() {
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.btn, .btn-ghost, .btn-danger');
      if (!b || reduceMotion) return;
      const r = b.getBoundingClientRect(), size = Math.max(r.width, r.height);
      const span = document.createElement('span');
      span.className = 'ripple';
      span.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
      b.appendChild(span);
      setTimeout(() => span.remove(), 650);
    });
  }

  let io;
  function observeReveal(root = document) {
    const els = $$('.reveal:not(.in)', root);
    if (!('IntersectionObserver' in window) || reduceMotion) { els.forEach(e => e.classList.add('in')); return; }
    io = io || new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: .15 });
    els.forEach(e => io.observe(e));
  }
  window.observeReveal = observeReveal;

  function countUp(el) {
    const target = +el.dataset.count || 0;
    if (reduceMotion) { el.textContent = target; return; }
    const start = performance.now(), dur = 1200;
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  window.countUp = countUp;

  function initTilt() {
    if (reduceMotion || !window.matchMedia('(hover:hover)').matches) return;
    document.addEventListener('mousemove', (e) => {
      const c = e.target.closest('[data-tilt]');
      $$('[data-tilt]').forEach(x => { if (x !== c) x.style.transform = ''; });
      if (!c) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transform = `perspective(700px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
    });
    document.addEventListener('mouseleave', () => $$('[data-tilt]').forEach(x => x.style.transform = ''));
  }

  /* HTML5 canvas: drifting rays of light + floating glowing particles */
  function heroCanvas() {
    const cv = $('#heroCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    let w, h, parts = [], t = 0, raf;
    const resize = () => {
      const r = cv.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = Array.from({ length: Math.round(Math.min(70, w / 14)) }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.6,
        s: .15 + Math.random() * .5, a: Math.random() * Math.PI * 2
      }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      // light rays from top-right "sun"
      const ox = w * .85, oy = -20;
      for (let i = 0; i < 9; i++) {
        const ang = Math.PI * .55 + i * .11 + Math.sin(t * .6 + i) * .04;
        const g = ctx.createLinearGradient(ox, oy, ox + Math.cos(ang) * h * 1.6, oy + Math.sin(ang) * h * 1.6);
        g.addColorStop(0, 'rgba(246,196,83,.28)'); g.addColorStop(1, 'rgba(246,196,83,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(ang - .035) * h * 1.8, oy + Math.sin(ang - .035) * h * 1.8);
        ctx.lineTo(ox + Math.cos(ang + .035) * h * 1.8, oy + Math.sin(ang + .035) * h * 1.8);
        ctx.fill();
      }
      // particles
      parts.forEach(p => {
        p.y -= p.s; p.x += Math.sin(t + p.a) * .3;
        if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
        const tw = .4 + .6 * Math.abs(Math.sin(t * 1.5 + p.a));
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7);
        ctx.fillStyle = `rgba(255,236,170,${tw * .8})`;
        ctx.shadowColor = '#f6c453'; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0;
      });
      t += .016;
      raf = requestAnimationFrame(draw);
    };
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(raf); else if (!reduceMotion) raf = requestAnimationFrame(draw);
    });
    if (reduceMotion) { draw(); cancelAnimationFrame(raf); } else raf = requestAnimationFrame(draw);
  }

  function typeText(el, text, speed = 55) {
    if (reduceMotion) { el.textContent = text; el.classList.remove('typed'); return; }
    let i = 0; el.textContent = '';
    const tick = () => { el.textContent = text.slice(0, ++i); if (i < text.length) setTimeout(tick, speed); else setTimeout(() => el.classList.remove('typed'), 1800); };
    tick();
  }

  /* ---------- Shared data: Bible (KJV, public domain) ---------- */
  const VERSES = [
    { ref: 'Psalm 23:1', tags: 'peace trust shepherd', text: 'The LORD is my shepherd; I shall not want.' },
    { ref: 'John 3:16', tags: 'love faith salvation', text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
    { ref: 'Romans 8:28', tags: 'hope purpose trust', text: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.' },
    { ref: 'Philippians 4:6', tags: 'prayer anxiety peace', text: 'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.' },
    { ref: 'Psalm 119:105', tags: 'word light guidance', text: 'Thy word is a lamp unto my feet, and a light unto my path.' },
    { ref: 'Matthew 5:14', tags: 'light world witness', text: 'Ye are the light of the world. A city that is set on an hill cannot be hid.' },
    { ref: 'Proverbs 3:5', tags: 'trust wisdom', text: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.' },
    { ref: 'Isaiah 41:10', tags: 'fear courage strength', text: 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.' },
    { ref: 'Hebrews 11:1', tags: 'faith', text: 'Now faith is the substance of things hoped for, the evidence of things not seen.' },
    { ref: 'Joshua 1:9', tags: 'courage strength fear', text: 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.' },
    { ref: '1 Corinthians 13:13', tags: 'love faith hope', text: 'And now abideth faith, hope, charity, these three; but the greatest of these is charity.' },
    { ref: 'Matthew 11:28', tags: 'rest peace burden', text: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.' },
    { ref: 'Jeremiah 29:11', tags: 'hope future plans', text: 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.' }
  ];

  const STUDIES = [
    { id: 's1', title: 'Foundations of Faith', cat: 'faith', lessons: 6, desc: 'The basics of Christian belief: who God is, grace, and salvation.' },
    { id: 's2', title: 'Prayer That Moves', cat: 'prayer', lessons: 5, desc: 'Learn patterns of prayer from the Psalms and the life of Jesus.' },
    { id: 's3', title: 'Youth Identity', cat: 'youth', lessons: 4, desc: 'Who you are in Christ, for teens and young adults.' },
    { id: 's4', title: 'Faith at Home', cat: 'family', lessons: 4, desc: 'Building a household of love, forgiveness, and shared devotion.' },
    { id: 's5', title: 'Walking by Faith', cat: 'faith', lessons: 5, desc: 'Trusting God through uncertainty using stories from Hebrews 11.' },
    { id: 's6', title: 'Praying with the Psalms', cat: 'prayer', lessons: 3, desc: 'Using Psalms to express joy, lament, and thanks.' }
  ];

  const dayOfYear = () => Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
  const todayVerse = () => VERSES[dayOfYear() % VERSES.length];

  /* ---------- Services helpers ---------- */
  const peso = (n) => n > 0 ? '₱' + Number(n).toFixed(2) : 'Free';

  function serviceCard(s, i = 0) {
    return `<article class="card lift reveal d${i % 3 + 1}" data-tilt>
      <img class="card-img" src="images/${esc(s.img)}.svg" alt="${esc(s.title)} illustration" loading="lazy">
      <span class="badge">${esc(s.category)}</span>
      <h3 style="margin-top:8px">${esc(s.title)}</h3>
      <p>${esc(s.desc)}</p>
      <p class="muted" style="font-size:13px;margin:6px 0 10px">🕒 ${esc(s.schedule)}<br>📍 ${esc(s.location)}<br>💰 ${peso(s.price)}</p>
      <div class="row">
        <a class="btn" href="details.html?id=${encodeURIComponent(s.id)}">Details</a>
        <button class="btn-ghost" data-rsvp="${esc(s.id)}">RSVP</button>
      </div></article>`;
  }

  function rsvp(serviceId) {
    const me = LW.session();
    if (!me) { toast('Please log in to RSVP.'); setTimeout(() => location.href = 'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search), 900); return; }
    const svc = LW.services().find(s => s.id === serviceId);
    if (!svc) return toast('Service not found.');
    const list = LW.rsvps();
    if (list.some(r => r.serviceId === serviceId && r.email === me.email)) return toast('You have already RSVP’d to this service.');
    if (!confirm(`Confirm RSVP for "${svc.title}"?`)) return;
    list.push({ id: LW.uid(), serviceId, serviceTitle: svc.title, name: me.name, email: me.email, createdAt: new Date().toISOString() });
    LW.saveRsvps(list);
    toast('RSVP saved. See you there!');
  }

  function bindRsvp(root = document) {
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rsvp]');
      if (b) rsvp(b.dataset.rsvp);
    });
  }

  /* ---------- Study plan ---------- */
  const getPlan = () => LW.read(LW.K.plan, []);
  const getDone = () => LW.read(LW.K.done, []);
  function addPlan(title) {
    const p = getPlan();
    if (p.includes(title)) return toast('Already in your plan.');
    p.push(title); LW.write(LW.K.plan, p); toast(`"${title}" added to your plan`); renderPlan();
  }
  function removePlan(i) {
    const p = getPlan(); const [r] = p.splice(i, 1); LW.write(LW.K.plan, p);
    LW.write(LW.K.done, getDone().filter(d => d !== r)); renderPlan();
  }
  function toggleDone(title) {
    const d = getDone(); const i = d.indexOf(title);
    if (i >= 0) d.splice(i, 1); else d.push(title);
    LW.write(LW.K.done, d); renderPlan();
  }
  function renderPlan() {
    const box = $('#planList'); if (!box) return;
    const p = getPlan(), d = getDone();
    const pct = p.length ? Math.round(d.filter(x => p.includes(x)).length / p.length * 100) : 0;
    box.innerHTML = p.length ? p.map((t, i) => `<div class="plan-item">
        <label><input type="checkbox" data-done="${esc(t)}" ${d.includes(t) ? 'checked' : ''}> ${esc(t)}</label>
        <button class="btn-danger sm" data-rmplan="${i}" aria-label="Remove ${esc(t)}">×</button></div>`).join('')
      : '<small class="muted">Nothing saved yet. Add a study or verse.</small>';
    const pc = $('#planCount'); if (pc) pc.textContent = p.length;
    const pr = $('#planProgress'); if (pr) pr.textContent = `Completed: ${pct}%`;
    const bar = $('#planBar'); if (bar) bar.style.width = pct + '%';
  }
  function bindPlan() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-addplan]'); if (a) addPlan(a.dataset.addplan);
      const r = e.target.closest('[data-rmplan]'); if (r) removePlan(+r.dataset.rmplan);
    });
    document.addEventListener('change', (e) => { if (e.target.dataset.done) toggleDone(e.target.dataset.done); });
  }

  /* ---------- Pages ---------- */
  const pages = {
    index() {
      const now = new Date(), h = now.getHours();
      $('#welcomeMsg').textContent = `${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}${LW.session() ? ', ' + LW.session().name.split(' ')[0] : ''}! Welcome to Light & World.`;
      const tick = () => { $('#datetime').textContent = new Date().toLocaleString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
      tick(); setInterval(tick, 1000);
      typeText($('#typed'), 'Word for your soul.');
      const v = todayVerse();
      $('#verseDay').innerHTML = `“${esc(v.text)}” <small>— ${esc(v.ref)} (KJV)</small>`;
      $('#yrs').dataset.count = now.getFullYear() - 1998;
      $('#featured').innerHTML = LW.services().slice(0, 3).map(serviceCard).join('');
      const n = LW.news().slice().reverse().slice(0, 3);
      $('#news').innerHTML = n.length ? n.map(a => `<div class="card reveal"><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p><small class="muted">${new Date(a.createdAt).toLocaleDateString('en-PH', { dateStyle: 'medium' })}</small></div>`).join('') : '<p class="muted">No announcements right now.</p>';
      renderPlan(); heroCanvas(); bindRsvp();
    },

    about() {
      $('#mini').dataset.count = new Date().getFullYear() - 1998;
      const acc = $('#faq');
      acc.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const open = b.classList.contains('open');
        $$('button', acc).forEach(x => { x.classList.remove('open'); x.setAttribute('aria-expanded', 'false'); });
        if (!open) { b.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
      });
      $('#copyMission').addEventListener('click', () => {
        const text = $('#missionText').textContent.trim();
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('Mission copied!'), () => toast('Copy not available.'));
        else toast('Copy not available.');
      });
      heroCanvas();
    },

    services() {
      const grid = $('#svcGrid'), q = $('#svcSearch'), sort = $('#svcSort');
      let cat = 'all';
      const cats = ['all', ...new Set(LW.services().map(s => s.category))];
      $('#svcChips').innerHTML = cats.map(c => `<button class="chip ${c === 'all' ? 'active' : ''}" data-cat="${esc(c)}">${esc(c[0].toUpperCase() + c.slice(1))}</button>`).join('');
      const render = () => {
        const term = q.value.trim().toLowerCase();
        let list = LW.services().filter(s => (cat === 'all' || s.category === cat) && (s.title + ' ' + s.desc + ' ' + s.location).toLowerCase().includes(term));
        if (sort.value === 'name') list.sort((a, b) => a.title.localeCompare(b.title));
        if (sort.value === 'price') list.sort((a, b) => a.price - b.price);
        grid.innerHTML = list.length ? list.map(serviceCard).join('') : '<p class="muted">No services match your search.</p>';
        $('#svcCount').textContent = `${list.length} service${list.length === 1 ? '' : 's'} found`;
        observeReveal(grid);
      };
      $('#svcChips').addEventListener('click', (e) => {
        const b = e.target.closest('.chip'); if (!b) return;
        $$('.chip', $('#svcChips')).forEach(c => c.classList.remove('active')); b.classList.add('active');
        cat = b.dataset.cat; render();
      });
      q.addEventListener('input', render); sort.addEventListener('change', render);
      render(); bindRsvp(); heroCanvas();
      // RSVP cost calculator (computation)
      const calc = () => {
        const s = LW.services().find(x => x.id === $('#calcSvc').value);
        const n = Math.max(0, Math.min(50, parseInt($('#calcPeople').value, 10) || 0));
        $('#calcOut').textContent = s ? `${n} attendee(s) × ${peso(s.price)} = ${peso(n * s.price) === 'Free' ? '₱0.00 (Free)' : peso(n * s.price)}` : '';
      };
      $('#calcSvc').innerHTML = LW.services().map(s => `<option value="${esc(s.id)}">${esc(s.title)}</option>`).join('');
      $('#calcSvc').addEventListener('change', calc); $('#calcPeople').addEventListener('input', calc); calc();
    },

    details() {
      const id = new URLSearchParams(location.search).get('id');
      const all = LW.services();
      const s = all.find(x => x.id === id);
      const out = $('#detail');
      if (!s) {
        out.innerHTML = `<div class="card"><h2>Choose a service</h2><p class="muted">Select one to see full details.</p></div>`;
      } else {
        document.title = `${s.title} — Light & World Church`;
        out.innerHTML = `<div class="detail-hero reveal">
          <img src="images/${esc(s.img)}.svg" alt="${esc(s.title)} illustration">
          <div><span class="badge gold">${esc(s.category)}</span>
            <h1 style="margin:8px 0;font-size:34px">${esc(s.title)}</h1>
            <p>${esc(s.desc)}</p>
            <ul class="info-list"><li><b>When</b> ${esc(s.schedule)}</li><li><b>Where</b> ${esc(s.location)}</li><li><b>Cost</b> ${peso(s.price)}</li></ul>
            <div class="row"><button class="btn" data-rsvp="${esc(s.id)}">RSVP now</button>
              <button class="btn-ghost" data-addplan="${esc(s.title)}">Add to my plan</button>
              <button class="btn-ghost" id="shareBtn">Copy link</button></div></div></div>
          <div class="card reveal" style="margin-top:16px"><h2>What to expect</h2><p>${esc(s.more || s.desc)}</p></div>`;
        $('#shareBtn').addEventListener('click', () => navigator.clipboard ? navigator.clipboard.writeText(location.href).then(() => toast('Link copied!'), () => toast('Copy not available.')) : toast('Copy not available.'));
      }
      const others = all.filter(x => !s || x.id !== s.id).slice(0, 3);
      $('#others').innerHTML = others.map(o => `<a class="card lift reveal" href="details.html?id=${encodeURIComponent(o.id)}"><span class="badge">${esc(o.category)}</span><h3 style="margin-top:6px">${esc(o.title)}</h3><p class="muted">${esc(o.schedule)}</p></a>`).join('');
      observeReveal(); bindRsvp(); renderPlan();
    },

    bible() {
      const v = todayVerse();
      $('#todayVerse').innerHTML = `<p class="verse" style="font-size:20px">“${esc(v.text)}”</p><p><b>${esc(v.ref)}</b> (KJV)</p>`;
      const list = $('#verseList'), q = $('#bibleSearch');
      const renderVerses = () => {
        const t = q.value.trim().toLowerCase();
        const res = VERSES.filter(x => (x.ref + ' ' + x.text + ' ' + x.tags).toLowerCase().includes(t));
        list.innerHTML = res.length ? res.map((x, i) => `<div class="card reveal in"><h4>${esc(x.ref)}</h4><p class="verse" style="font-size:15px;margin:6px 0">${esc(x.text)}</p>
          <div class="row"><button class="btn sm" data-copy="${i}" data-ref="${esc(x.ref)}">Copy</button>
          <button class="btn-ghost sm" data-speak="${esc(x.ref)}">🔊 Listen</button>
          <button class="btn-ghost sm" data-addplan="${esc(x.ref)}">Save</button></div></div>`).join('') : '<p class="muted">No matching verses found. Try “faith”, “love” or “peace”.</p>';
      };
      q.addEventListener('input', renderVerses); renderVerses();
      list.addEventListener('click', (e) => {
        const c = e.target.closest('[data-copy]');
        if (c) { const x = VERSES.find(v => v.ref === c.dataset.ref); const txt = `${x.text} — ${x.ref} (KJV)`; navigator.clipboard ? navigator.clipboard.writeText(txt).then(() => toast('Verse copied'), () => toast('Copy not available.')) : toast('Copy not available.'); }
        const s = e.target.closest('[data-speak]');
        if (s) speak(VERSES.find(v => v.ref === s.dataset.speak).text);
      });
      $('#listenToday').addEventListener('click', () => speak(v.text));
      // Study library
      let cat = 'all';
      const sg = $('#studyGrid'), sq = $('#studySearch');
      const renderStudies = () => {
        const t = sq.value.trim().toLowerCase();
        const res = STUDIES.filter(s => (cat === 'all' || s.cat === cat) && (s.title + ' ' + s.desc + ' ' + s.cat).toLowerCase().includes(t));
        sg.innerHTML = res.length ? res.map(s => `<div class="card lift"><span class="badge">${esc(s.cat)}</span><h3 style="margin-top:6px">${esc(s.title)}</h3><p>${esc(s.desc)}</p><p class="muted" style="margin:6px 0">${s.lessons} lessons</p><button class="btn sm" data-addplan="${esc(s.title)}">Add to plan</button></div>`).join('') : '<p class="muted">No studies found.</p>';
      };
      $('#studyChips').addEventListener('click', (e) => {
        const b = e.target.closest('.chip'); if (!b) return;
        $$('.chip', $('#studyChips')).forEach(c => c.classList.remove('active')); b.classList.add('active'); cat = b.dataset.cat; renderStudies();
      });
      sq.addEventListener('input', renderStudies); renderStudies(); renderPlan();
    },

    contact() {
      const f = $('#prayerForm');
      const set = (el, msg) => { el.classList.toggle('invalid', !!msg); el.classList.toggle('valid', !msg && el.value); const e = el.parentElement.querySelector('.error-text'); if (e) e.textContent = msg || ''; };
      const rules = {
        pName: (v) => v.trim().length < 2 ? 'Please enter your full name.' : '',
        pEmail: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email address.',
        pMsg: (v) => v.trim().length < 10 ? 'Please write at least 10 characters.' : v.length > 500 ? 'Maximum 500 characters.' : ''
      };
      Object.keys(rules).forEach(id => $('#' + id).addEventListener('blur', () => set($('#' + id), rules[id]($('#' + id).value))));
      $('#pMsg').addEventListener('input', () => { $('#msgCount').textContent = `${$('#pMsg').value.length}/500`; });
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        let ok = true;
        Object.keys(rules).forEach(id => { const m = rules[id]($('#' + id).value); set($('#' + id), m); if (m) ok = false; });
        const out = $('#prayerOut');
        if (!ok) { out.className = 'alert err'; out.textContent = 'Please fix the highlighted fields.'; return; }
        if (!confirm('Submit your request to the prayer team?')) return;
        const list = LW.prayers();
        list.push({ id: LW.uid(), name: $('#pName').value.trim(), email: $('#pEmail').value.trim(), topic: $('#pTopic').value, message: $('#pMsg').value.trim(), status: 'open', createdAt: new Date().toISOString() });
        LW.savePrayers(list);
        out.className = 'alert ok'; out.textContent = 'Thank you. Your prayer request was received.';
        f.reset(); $$('.input', f).forEach(i => i.classList.remove('valid')); $('#msgCount').textContent = '0/500';
        toast('Prayer request sent');
      });
      const me = LW.session();
      if (me) { $('#pName').value = me.name; $('#pEmail').value = me.email; }
      // Donation calculator
      const calc = () => {
        const amt = Math.max(0, parseFloat($('#donateInput').value) || 0);
        const freq = $('#donateFreq').value;
        const per = { weekly: 52, monthly: 12, yearly: 1 }[freq];
        const fmt = (n) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        $('#donateOut').innerHTML = amt ? `Per ${freq.replace('ly', '')}: <b>${fmt(amt)}</b><br>Per year: <b>${fmt(amt * per)}</b><br>Per month (avg): <b>${fmt(amt * per / 12)}</b>` : '<span class="muted">Enter an amount to see totals.</span>';
      };
      $('#donateInput').addEventListener('input', calc); $('#donateFreq').addEventListener('change', calc); calc();
    },

    account() {
      const me = LW.session();
      if (!me) { location.replace('login.html?next=account.html'); return; }
      $('#accName').textContent = me.name;
      $('#accInfo').innerHTML = `<li><b>Username</b> ${esc(me.username)}</li><li><b>Email</b> ${esc(me.email)}</li><li><b>Role</b> ${esc(me.role)}</li>`;
      if (me.role === 'admin') $('#accAdmin').hidden = false;
      const render = () => {
        const mine = LW.rsvps().filter(r => r.email === me.email);
        $('#myRsvps').innerHTML = mine.length ? mine.map(r => `<div class="plan-item"><span><b>${esc(r.serviceTitle)}</b><br><small class="muted">${new Date(r.createdAt).toLocaleDateString('en-PH', { dateStyle: 'medium' })}</small></span><button class="btn-danger sm" data-cancel="${esc(r.id)}">Cancel</button></div>`).join('') : '<small class="muted">No RSVPs yet.</small>';
        const pr = LW.prayers().filter(p => p.email === me.email);
        $('#myPrayers').innerHTML = pr.length ? pr.map(p => `<div class="plan-item"><span>${esc(p.message.slice(0, 80))}${p.message.length > 80 ? '…' : ''}</span><span class="badge ${p.status === 'answered' ? 'gold' : ''}">${esc(p.status)}</span></div>`).join('') : '<small class="muted">No prayer requests yet.</small>';
      };
      $('#myRsvps').addEventListener('click', (e) => {
        const b = e.target.closest('[data-cancel]'); if (!b) return;
        if (!confirm('Cancel this RSVP?')) return;
        LW.saveRsvps(LW.rsvps().filter(r => r.id !== b.dataset.cancel)); render(); toast('RSVP cancelled.');
      });
      render(); renderPlan();
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    initNav(); initRipple(); initTilt(); bindPlan();
    const p = document.body.dataset.page;
    if (pages[p]) pages[p]();
    observeReveal();
    // count-up elements that are not .reveal
    $$('[data-count]').forEach(el => {
      if ('IntersectionObserver' in window && !reduceMotion) {
        const o = new IntersectionObserver((en) => { if (en[0].isIntersecting) { countUp(el); o.disconnect(); } }, { threshold: .4 });
        o.observe(el);
      } else el.textContent = el.dataset.count;
    });
    if (document.body.dataset.page === 'login' || document.body.dataset.page === 'signup' || document.body.dataset.page === 'forgot') heroCanvas();
  });

  function speak(text) {
    if (!('speechSynthesis' in window)) return toast('Text-to-speech is not supported in this browser.');
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.rate = .9; speechSynthesis.speak(u); toast('Playing…');
  }
})();
