/* Light & World Church — data layer (browser localStorage only, demo purposes).
   NOTE: credentials live in JavaScript/localStorage and are visible to users.
   This is for educational demonstration only — never use for real authentication. */
const LW = (() => {
  const K = {
    users: 'lw_users', session: 'lw_session', services: 'lw_services', rsvps: 'lw_rsvps',
    prayers: 'lw_prayers', news: 'lw_news', plan: 'lw_plan', done: 'lw_done', seeded: 'lw_seeded_v2'
  };

  const read = (key, fallback) => {
    try { const v = JSON.parse(localStorage.getItem(key)); return v === null || v === undefined ? fallback : v; }
    catch { return fallback; }
  };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SEED_SERVICES = [
    { id: 'sunday-worship', title: 'Sunday Worship', category: 'worship', img: 'worship', price: 0,
      schedule: 'Sundays, 9:00 AM (sample)', location: 'Main Sanctuary, Cebu City',
      desc: 'Gather together for worship, prayer, and a message from the Bible.',
      more: 'Expect congregational singing, a time of prayer, a message from the Scriptures, and fellowship afterwards. Visitors are always welcome.' },
    { id: 'bible-study', title: 'Midweek Bible Study', category: 'study', img: 'study', price: 0,
      schedule: 'Wednesdays, 7:00 PM (sample)', location: 'Fellowship Hall',
      desc: 'Walk through a book of the Bible together with guided questions and discussion.',
      more: 'Bring a Bible or use the study tools on this site. Each session includes a short teaching, small-group discussion, and prayer.' },
    { id: 'dawn-prayer', title: 'Dawn Prayer', category: 'prayer', img: 'prayer', price: 0,
      schedule: 'Daily, 5:30 AM (sample)', location: 'Prayer Room',
      desc: 'Begin the day with quiet reflection, prayer, and time with the church community.',
      more: 'A quiet, unhurried time of prayer and Scripture reading. Come for ten minutes or the whole hour.' },
    { id: 'youth-study', title: 'Youth Study', category: 'youth', img: 'youth', price: 0,
      schedule: 'Fridays, 6:00 PM (sample)', location: 'Youth Center',
      desc: 'A welcoming time for young people to learn, discuss, and grow in faith.',
      more: 'Games, worship, and honest conversation about faith, school, friendships, and identity.' },
    { id: 'family-night', title: 'Family Fellowship Night', category: 'family', img: 'family', price: 50,
      schedule: 'Last Saturday monthly, 5:00 PM (sample)', location: 'Church Grounds',
      desc: 'A monthly dinner, games, and testimonies for the whole family.',
      more: 'A small contribution per person covers the shared meal. Children are welcome and there is a kids corner.' },
    { id: 'community-outreach', title: 'Community Outreach', category: 'outreach', img: 'outreach', price: 0,
      schedule: 'First Sunday monthly, 1:00 PM (sample)', location: 'Meet at the church lobby',
      desc: 'Serve our neighbors through feeding programs, visits, and community clean-ups.',
      more: 'Volunteers join teams for feeding, visitation, and clean-up. No experience needed; bring a willing heart.' }
  ];

  const SEED_USERS = [
    { id: 'u-admin', name: 'Church Administrator', username: 'admin', email: 'admin@lightworld.org', password: 'Admin@123', role: 'admin', createdAt: new Date().toISOString() },
    { id: 'u-member', name: 'Maria Santos', username: 'maria', email: 'member@lightworld.org', password: 'Member@123', role: 'member', createdAt: new Date().toISOString() }
  ];

  const SEED_NEWS = [
    { id: 'n1', title: 'Welcome to our new website!', body: 'Browse services, read Scripture, RSVP, and send prayer requests online.', createdAt: new Date().toISOString() }
  ];

  function seed() {
    if (localStorage.getItem(K.seeded)) return;
    if (!read(K.users, []).length) write(K.users, SEED_USERS);
    if (!read(K.services, []).length) write(K.services, SEED_SERVICES);
    if (!read(K.news, []).length) write(K.news, SEED_NEWS);
    localStorage.setItem(K.seeded, '1');
  }

  const users = () => read(K.users, []);
  const saveUsers = (v) => write(K.users, v);
  const services = () => read(K.services, []);
  const saveServices = (v) => write(K.services, v);
  const rsvps = () => read(K.rsvps, []);
  const saveRsvps = (v) => write(K.rsvps, v);
  const prayers = () => read(K.prayers, []);
  const savePrayers = (v) => write(K.prayers, v);
  const news = () => read(K.news, []);
  const saveNews = (v) => write(K.news, v);

  function session() {
    const s = read(K.session, null);
    if (!s || !s.email) return null;
    const u = users().find(x => x.email === s.email);
    return u ? { id: u.id, name: u.name, username: u.username, email: u.email, role: u.role } : null;
  }
  const setSession = (email) => write(K.session, { email });
  const clearSession = () => localStorage.removeItem(K.session);
  const isAdmin = () => { const s = session(); return !!s && s.role === 'admin'; };

  seed();
  return { K, read, write, uid, esc, users, saveUsers, services, saveServices, rsvps, saveRsvps,
    prayers, savePrayers, news, saveNews, session, setSession, clearSession, isAdmin, SEED_SERVICES };
})();
