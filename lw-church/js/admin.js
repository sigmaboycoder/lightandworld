/* Light & World Church — Admin dashboard (client-side demo; NOT real security) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { esc } = LW;
  const fmtDate = (d) => new Date(d).toLocaleDateString('en-PH', { dateStyle: 'medium' });
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('DOMContentLoaded', () => {
    const me = LW.session();
    const gate = $('#gate'), app = $('#adminApp');
    if (!me || me.role !== 'admin') {
      gate.hidden = false; app.hidden = true;
      $('#gateMsg').textContent = me ? 'Your account does not have administrator access.' : 'Please log in with an administrator account.';
      return;
    }
    gate.hidden = true; app.hidden = false;
    $('#adminName').textContent = me.name;

    /* ----- Tabs ----- */
    const show = (name) => {
      $$('.admin-nav button').forEach(b => { const on = b.dataset.tab === name; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
      $$('.admin-tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
      if (name === 'dashboard') renderDashboard();
      history.replaceState(null, '', '#' + name);
    };
    $$('.admin-nav button').forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));

    /* ----- Dashboard ----- */
    function renderDashboard() {
      const stats = { users: LW.users().length, services: LW.services().length, rsvps: LW.rsvps().length, prayers: LW.prayers().filter(p => p.status === 'open').length };
      Object.entries(stats).forEach(([k, v]) => { const el = $('#kpi-' + k); el.dataset.count = v; countUp(el); });
      drawChart();
      const recent = [...LW.rsvps().map(r => ({ t: r.createdAt, text: `${r.name} RSVP’d to ${r.serviceTitle}` })),
        ...LW.prayers().map(p => ({ t: p.createdAt, text: `${p.name} sent a prayer request` })),
        ...LW.users().map(u => ({ t: u.createdAt, text: `${u.name} joined` }))]
        .sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 6);
      $('#activity').innerHTML = recent.map(r => `<div class="plan-item"><span>${esc(r.text)}</span><small class="muted">${fmtDate(r.t)}</small></div>`).join('') || '<small class="muted">No activity yet.</small>';
    }

    // animated bar chart on <canvas>
    let chartRaf;
    function drawChart() {
      const cv = $('#chart'), ctx = cv.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = cv.clientWidth, H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const svcs = LW.services(), rs = LW.rsvps();
      const data = svcs.map(s => ({ label: s.title, n: rs.filter(r => r.serviceId === s.id).length }));
      const max = Math.max(1, ...data.map(d => d.n));
      const pad = { l: 30, r: 10, t: 16, b: 52 };
      const bw = (W - pad.l - pad.r) / Math.max(1, data.length);
      let t0 = performance.now();
      cancelAnimationFrame(chartRaf);
      const frame = (now) => {
        const p = reduce ? 1 : Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - p, 3);
        ctx.clearRect(0, 0, W, H);
        ctx.strokeStyle = '#d8cba9'; ctx.fillStyle = '#5d6b8a'; ctx.font = '11px system-ui'; ctx.textAlign = 'right';
        for (let i = 0; i <= 4; i++) {
          const y = pad.t + (H - pad.t - pad.b) * (1 - i / 4);
          ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
          ctx.fillText(Math.round(max * i / 4), pad.l - 5, y + 4);
        }
        data.forEach((d, i) => {
          const bh = (H - pad.t - pad.b) * (d.n / max) * e;
          const x = pad.l + i * bw + bw * .18, w = bw * .64, y = H - pad.b - bh;
          const g = ctx.createLinearGradient(0, y, 0, H - pad.b); g.addColorStop(0, '#c9892e'); g.addColorStop(1, '#12295a');
          ctx.fillStyle = g; ctx.fillRect(x, y, w, bh);
          ctx.fillStyle = '#0f1f4d'; ctx.textAlign = 'center';
          if (d.n) ctx.fillText(d.n, x + w / 2, y - 4);
          const label = d.label.length > 11 ? d.label.slice(0, 10) + '…' : d.label;
          ctx.save(); ctx.translate(x + w / 2, H - pad.b + 14); ctx.rotate(-.35); ctx.textAlign = 'right'; ctx.fillStyle = '#5d6b8a'; ctx.fillText(label, 8, 0); ctx.restore();
        });
        if (p < 1) chartRaf = requestAnimationFrame(frame);
      };
      chartRaf = requestAnimationFrame(frame);
    }
    window.addEventListener('resize', () => { if ($('#tab-dashboard').classList.contains('active')) drawChart(); });

    /* ----- Users ----- */
    const renderUsers = () => {
      const q = $('#userSearch').value.trim().toLowerCase();
      const list = LW.users().filter(u => (u.name + u.email + u.username).toLowerCase().includes(q));
      $('#usersBody').innerHTML = list.map(u => `<tr>
        <td>${esc(u.name)}</td><td>${esc(u.username)}</td><td>${esc(u.email)}</td>
        <td><span class="badge ${u.role === 'admin' ? 'gold' : ''}">${esc(u.role)}</span></td>
        <td>${fmtDate(u.createdAt)}</td>
        <td class="row">${u.id === me.id ? '<small class="muted">You</small>' : `
          <button class="btn-ghost sm" data-role="${esc(u.id)}">${u.role === 'admin' ? 'Make member' : 'Make admin'}</button>
          <button class="btn-danger sm" data-deluser="${esc(u.id)}">Delete</button>`}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No users found.</td></tr>';
    };
    $('#userSearch').addEventListener('input', renderUsers);
    $('#usersBody').addEventListener('click', (e) => {
      const r = e.target.closest('[data-role]'), d = e.target.closest('[data-deluser]');
      const users = LW.users();
      if (r) {
        const u = users.find(x => x.id === r.dataset.role); if (!u || u.id === me.id) return;
        if (!confirm(`Change ${u.name} to ${u.role === 'admin' ? 'member' : 'admin'}?`)) return;
        u.role = u.role === 'admin' ? 'member' : 'admin'; LW.saveUsers(users); renderUsers(); toast('Role updated');
      }
      if (d) {
        const u = users.find(x => x.id === d.dataset.deluser); if (!u || u.id === me.id) return;
        if (!confirm(`Delete account for ${u.name}? This also removes their RSVPs.`)) return;
        LW.saveUsers(users.filter(x => x.id !== u.id)); LW.saveRsvps(LW.rsvps().filter(x => x.email !== u.email));
        renderUsers(); toast('User deleted');
      }
    });

    /* ----- Services CRUD ----- */
    const sf = $('#svcForm');
    const svcCats = ['worship', 'study', 'prayer', 'youth', 'family', 'outreach'];
    $('#sCat').innerHTML = svcCats.map(c => `<option value="${c}">${c[0].toUpperCase() + c.slice(1)}</option>`).join('');
    const renderServices = () => {
      $('#svcBody').innerHTML = LW.services().map(s => `<tr><td><b>${esc(s.title)}</b><br><small class="muted">${esc(s.desc.slice(0, 60))}…</small></td>
        <td><span class="badge">${esc(s.category)}</span></td><td>${esc(s.schedule)}</td><td>${s.price > 0 ? '₱' + Number(s.price).toFixed(2) : 'Free'}</td>
        <td class="row"><button class="btn-ghost sm" data-editsvc="${esc(s.id)}">Edit</button><button class="btn-danger sm" data-delsvc="${esc(s.id)}">Delete</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">No services yet.</td></tr>';
    };
    const resetSvc = () => { sf.reset(); $('#sId').value = ''; $('#svcFormTitle').textContent = 'Add a service'; $('#sCancel').hidden = true; $$('.error-text', sf).forEach(e => e.textContent = ''); };
    $('#sCancel').addEventListener('click', resetSvc);
    sf.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = $('#sTitle').value.trim(), desc = $('#sDesc').value.trim(), price = parseFloat($('#sPrice').value);
      const errs = {
        sTitle: title.length < 3 ? 'Title must be at least 3 characters.' : '',
        sSchedule: !$('#sSchedule').value.trim() ? 'Schedule is required.' : '',
        sLocation: !$('#sLocation').value.trim() ? 'Location is required.' : '',
        sPrice: isNaN(price) || price < 0 ? 'Enter a price of 0 or more.' : '',
        sDesc: desc.length < 10 ? 'Describe the service (10+ characters).' : ''
      };
      Object.entries(errs).forEach(([id, m]) => { const el = $('#' + id); el.classList.toggle('invalid', !!m); el.parentElement.querySelector('.error-text').textContent = m; });
      if (Object.values(errs).some(Boolean)) return;
      const list = LW.services(), id = $('#sId').value;
      const rec = { title, category: $('#sCat').value, img: $('#sCat').value, schedule: $('#sSchedule').value.trim(), location: $('#sLocation').value.trim(), price, desc, more: desc };
      if (id) { const i = list.findIndex(x => x.id === id); if (i >= 0) list[i] = { ...list[i], ...rec }; toast('Service updated'); }
      else { list.push({ id: 's-' + LW.uid(), ...rec }); toast('Service added'); }
      LW.saveServices(list); resetSvc(); renderServices();
    });
    $('#svcBody').addEventListener('click', (e) => {
      const ed = e.target.closest('[data-editsvc]'), del = e.target.closest('[data-delsvc]');
      if (ed) {
        const s = LW.services().find(x => x.id === ed.dataset.editsvc); if (!s) return;
        $('#sId').value = s.id; $('#sTitle').value = s.title; $('#sCat').value = s.category; $('#sSchedule').value = s.schedule;
        $('#sLocation').value = s.location; $('#sPrice').value = s.price; $('#sDesc').value = s.desc;
        $('#svcFormTitle').textContent = 'Edit service'; $('#sCancel').hidden = false; sf.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (del) {
        const s = LW.services().find(x => x.id === del.dataset.delsvc); if (!s) return;
        if (!confirm(`Delete "${s.title}"?`)) return;
        LW.saveServices(LW.services().filter(x => x.id !== s.id)); LW.saveRsvps(LW.rsvps().filter(r => r.serviceId !== s.id));
        renderServices(); toast('Service deleted');
      }
    });

    /* ----- RSVPs ----- */
    const renderRsvps = () => {
      const q = $('#rsvpSearch').value.trim().toLowerCase();
      const list = LW.rsvps().filter(r => (r.name + r.email + r.serviceTitle).toLowerCase().includes(q));
      $('#rsvpBody').innerHTML = list.map(r => `<tr><td>${esc(r.name)}</td><td>${esc(r.email)}</td><td>${esc(r.serviceTitle)}</td><td>${fmtDate(r.createdAt)}</td>
        <td><button class="btn-danger sm" data-delrsvp="${esc(r.id)}">Remove</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">No RSVPs found.</td></tr>';
    };
    $('#rsvpSearch').addEventListener('input', renderRsvps);
    $('#rsvpBody').addEventListener('click', (e) => {
      const b = e.target.closest('[data-delrsvp]'); if (!b || !confirm('Remove this RSVP?')) return;
      LW.saveRsvps(LW.rsvps().filter(r => r.id !== b.dataset.delrsvp)); renderRsvps(); toast('RSVP removed');
    });
    const csvCell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    $('#exportCsv').addEventListener('click', () => {
      const rows = [['Name', 'Email', 'Service', 'Date'], ...LW.rsvps().map(r => [r.name, r.email, r.serviceTitle, r.createdAt])];
      const blob = new Blob([rows.map(r => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'rsvps.csv'; a.click(); URL.revokeObjectURL(a.href);
      toast('CSV downloaded');
    });

    /* ----- Prayer requests ----- */
    const renderPrayers = () => {
      const list = LW.prayers().slice().reverse();
      $('#prayerBody').innerHTML = list.map(p => `<tr><td>${esc(p.name)}<br><small class="muted">${esc(p.email)}</small></td><td>${esc(p.topic)}</td><td>${esc(p.message)}</td>
        <td><span class="badge ${p.status === 'answered' ? 'gold' : ''}">${esc(p.status)}</span></td>
        <td class="row"><button class="btn-ghost sm" data-toggleprayer="${esc(p.id)}">${p.status === 'open' ? 'Mark answered' : 'Reopen'}</button><button class="btn-danger sm" data-delprayer="${esc(p.id)}">Delete</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">No prayer requests yet.</td></tr>';
    };
    $('#prayerBody').addEventListener('click', (e) => {
      const t = e.target.closest('[data-toggleprayer]'), d = e.target.closest('[data-delprayer]');
      const list = LW.prayers();
      if (t) { const p = list.find(x => x.id === t.dataset.toggleprayer); if (p) { p.status = p.status === 'open' ? 'answered' : 'open'; LW.savePrayers(list); renderPrayers(); } }
      if (d && confirm('Delete this prayer request?')) { LW.savePrayers(list.filter(x => x.id !== d.dataset.delprayer)); renderPrayers(); toast('Deleted'); }
    });

    /* ----- Announcements ----- */
    const renderNews = () => {
      $('#newsBody').innerHTML = LW.news().slice().reverse().map(n => `<div class="plan-item"><span><b>${esc(n.title)}</b><br><small class="muted">${esc(n.body)}</small></span><button class="btn-danger sm" data-delnews="${esc(n.id)}">Delete</button></div>`).join('') || '<small class="muted">No announcements.</small>';
    };
    $('#newsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const t = $('#nTitle').value.trim(), b = $('#nBody').value.trim();
      const out = $('#newsOut');
      if (t.length < 3 || b.length < 5) { out.className = 'alert err'; out.textContent = 'Add a title (3+ chars) and message (5+ chars).'; out.hidden = false; return; }
      const list = LW.news(); list.push({ id: LW.uid(), title: t, body: b, createdAt: new Date().toISOString() }); LW.saveNews(list);
      out.hidden = true; e.target.reset(); renderNews(); toast('Announcement posted');
    });
    $('#newsBody').addEventListener('click', (e) => {
      const b = e.target.closest('[data-delnews]'); if (!b || !confirm('Delete this announcement?')) return;
      LW.saveNews(LW.news().filter(n => n.id !== b.dataset.delnews)); renderNews();
    });

    $('#resetDemo').addEventListener('click', () => {
      if (!confirm('Reset ALL demo data (users, services, RSVPs, requests)? You will be logged out.')) return;
      Object.values(LW.K).forEach(k => localStorage.removeItem(k)); location.href = 'index.html';
    });

    renderUsers(); renderServices(); renderRsvps(); renderPrayers(); renderNews();
    const start = location.hash.slice(1);
    show($(`.admin-nav button[data-tab="${start}"]`) ? start : 'dashboard');
  });
})();
