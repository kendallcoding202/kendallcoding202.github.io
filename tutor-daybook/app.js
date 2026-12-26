/* Tutor Daybook: screens and records.
 *
 * Everything is kept in this browser's own storage. There is no server.
 * Screens are drawn from the address (#today, #student-k1 ...) by view functions
 * that return HTML; every value a person typed goes through esc().
 */
'use strict';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const C = window.Content, P = window.Practice;

// ---- Where it is running --------------------------------------------------
const PREVIEW = document.documentElement.hasAttribute('data-preview');
const INSTALLED = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let installPrompt = null;

// ---- Dates (always the phone's own day, never UTC) -------------------------
const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const today = () => keyOf(new Date());
const addDays = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); };
const daysBetween = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5);
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (k) => { const d = dateOf(k); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const shortDate = (k) => { const d = dateOf(k); return `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; };
const niceTime = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`; };
const isDate = (k) => /^\d{4}-\d\d-\d\d$/.test(k || '') && keyOf(dateOf(k)) === k;
const isTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '');

// ---- Records --------------------------------------------------------------
const STORE = 'tutor-daybook', BEFORE = 'tutor-daybook-before-restore';
const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
const blank = () => ({
  v: 1, ready: false, sample: false, kids: [], recs: {}, custom: [], terms: C.TERMS.map((t) => ({ ...t })),
  me: { name: '', greet: 'Kia orana', bye: 'Meitaki', mins: 60, charge: false, fee: 0, holidays: false },
  savedAt: null, touched: 0,
});

// Makes sense of anything read from storage or from a backup file.
function tidy(x) {
  const out = blank(), str = (s, max = 4000) => (typeof s === 'string' ? s.slice(0, max) : typeof s === 'number' ? String(s) : ''), id = (s) => /^[a-z0-9]{1,24}$/.test(s || '');
  const money = (n) => (Number.isFinite(+n) && +n >= 0 && n !== '' && n !== null ? Math.round(+n * 100) / 100 : 0);
  if (!x || typeof x !== 'object' || !Array.isArray(x.kids) || typeof x.recs !== 'object' || !x.recs) return null;
  out.ready = !!x.ready; out.sample = !!x.sample; out.savedAt = isDate(x.savedAt) ? x.savedAt : null; out.touched = +x.touched || 0;
  const me = x.me || {};
  Object.assign(out.me, { name: str(me.name, 80), greet: str(me.greet ?? out.me.greet, 60), bye: str(me.bye ?? out.me.bye, 60), mins: +me.mins > 0 ? Math.min(+me.mins, 480) : 60, charge: !!me.charge, fee: money(me.fee), holidays: !!me.holidays });
  if (Array.isArray(x.terms)) out.terms = x.terms.filter((t) => t && isDate(t.from) && isDate(t.to) && t.from <= t.to).map((t) => ({ name: str(t.name, 40), from: t.from, to: t.to })).sort((a, b) => (a.from < b.from ? -1 : 1));
  if (Array.isArray(x.custom)) out.custom = x.custom.filter((s) => s && id(s.id) && s.name).map((s) => ({ id: s.id, name: str(s.name, 120) }));
  for (const k of x.kids) {
    if (!k || !id(k.id) || !str(k.name).trim() || out.kids.some((o) => o.id === k.id)) continue;
    const skills = {};
    for (const [s, v] of Object.entries(k.skills || {})) if (id(s) && v && [0, 1, 2, 3].includes(v.s)) skills[s] = { s: v.s, t: +v.t || 0 };
    out.kids.push({
      id: k.id, name: str(k.name, 80).trim(), year: Math.min(13, Math.max(0, Math.floor(+k.year) || 0)), school: str(k.school, 80), subjects: str(k.subjects, 120), c: [0, 1, 2, 3, 4, 5].includes(k.c) ? k.c : 0,
      carer: str(k.carer, 80), phone: str(k.phone, 40), care: str(k.care), goal: str(k.goal), fee: k.fee === '' || k.fee == null ? '' : money(k.fee), away: !!k.away, since: isDate(k.since) ? k.since : today(), skills,
      slots: (Array.isArray(k.slots) ? k.slots : []).filter((s) => s && [0, 1, 2, 3, 4, 5, 6].includes(s.day) && isTime(s.time)).map((s) => ({ day: s.day, time: s.time, mins: +s.mins > 0 ? +s.mins : 60 })),
      results: (Array.isArray(k.results) ? k.results : []).filter((r) => r && isDate(r.d)).map((r) => ({ d: r.d, name: str(r.name, 160), code: str(r.code, 12), got: +r.got || 0, of: +r.of || 0 })),
    });
  }
  for (const r of Object.values(x.recs)) {
    if (!r || !out.kids.some((k) => k.id === r.kid) || !isDate(r.date) || !isTime(r.time)) continue;
    out.recs[recKey(r.kid, r.date, r.time)] = {
      kid: r.kid, date: r.date, time: r.time, mins: +r.mins > 0 ? +r.mins : 60, st: ['came', 'missed', 'off'].includes(r.st) ? r.st : '', done: ['yes', 'some', 'no'].includes(r.done) ? r.done : '',
      did: (Array.isArray(r.did) ? r.did : []).filter((d) => d && id(d.id) && [1, 2, 3].includes(d.s)).map((d) => ({ id: d.id, s: d.s, t: +d.t || 0 })),
      also: str(r.also), good: str(r.good), hw: str(r.hw), sheet: P.parseCode(r.sheet) ? str(r.sheet, 12) : '', next: str(r.next), fee: r.fee == null ? null : money(r.fee), paid: !!r.paid, sent: !!r.sent,
    };
  }
  return out;
}
const recKey = (kid, date, time) => `${kid}-${date}-${time.replace(':', '')}`;

let db = blank(), canSave = !PREVIEW;
function load() {
  if (PREVIEW) return;
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) db = tidy(JSON.parse(raw)) || blank();
  } catch (e) { canSave = false; }
}
function save(quiet) {
  if (!quiet) db.touched++;
  if (PREVIEW) return true;
  try {
    localStorage.setItem(STORE, JSON.stringify(db));
    canSave = true;
    return true;
  } catch (e) {
    canSave = false;
    showBar();
    return false;
  }
}

const kidById = (id) => db.kids.find((k) => k.id === id);
const first = (k) => k.name.split(/\s+/)[0];
const byName = (a, b) => a.name.localeCompare(b.name);
const bandOf = (year) => (year <= 2 ? 0 : year <= 4 ? 1 : year <= 6 ? 2 : year <= 8 ? 3 : year <= 10 ? 4 : 5);
const yearName = (y) => (y ? `Year ${y}` : 'Before Year 1');

// ---- Skills: maths ones make questions, the rest are ticked by eye ----------
const SKILLS = [
  ...P.MATHS.map((m) => ({ id: m.id, name: m.name, band: m.band, area: 'Maths', maker: true })),
  ...C.READING.flatMap((l, band) => l.map((name) => ({ id: 'r' + P.hash(name).toString(36), name, band, area: 'Reading' }))),
  ...C.WRITING.flatMap((l, band) => l.map((name) => ({ id: 'w' + P.hash(name).toString(36), name, band, area: 'Writing' }))),
];
const skillById = (id) => SKILLS.find((s) => s.id === id) || db.custom.map((s) => ({ ...s, area: 'Your own' })).find((s) => s.id === id);
const LEVEL = ['', 'Just started', 'Getting there', 'Got it'];
const lower = (s) => (/^(Pythagoras|\d)/.test(s) ? s : s[0].toLowerCase() + s.slice(1));

// The latest thing recorded about each skill wins, from a session or by hand.
function skillsOf(kid) {
  const best = {};
  const put = (id, s, t) => { if (skillById(id) && (!best[id] || t >= best[id].t)) best[id] = { s, t }; };
  for (const [id, v] of Object.entries(kid.skills)) put(id, v.s, v.t);
  for (const r of recsOf(kid)) if (r.st === 'came') for (const d of r.did) put(d.id, d.s, d.t);
  return Object.fromEntries(Object.entries(best).filter(([, v]) => v.s));
}
const recsOf = (kid) => Object.values(db.recs).filter((r) => r.kid === kid.id).sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1));

// ---- School terms and who is coming when ------------------------------------
function termAt(k) {
  const t = db.terms.find((x) => k >= x.from && k <= x.to);
  if (t) return { term: t, week: Math.floor(daysBetween(addDays(t.from, -((dateOf(t.from).getDay() + 6) % 7)), k) / 7) + 1 };
  const next = db.terms.find((x) => x.from > k), last = db.terms[db.terms.length - 1];
  if (next) return { holiday: true, next };
  // After the last term we know about, the rest of that year is holiday.
  return { holiday: !!last && k.slice(0, 4) === last.to.slice(0, 4), unknown: true };
}
const running = (k) => db.me.holidays || !termAt(k).holiday;
function visitsOn(k) {
  const day = dateOf(k).getDay(), found = new Map();
  if (running(k)) for (const kid of db.kids) if (!kid.away && k >= kid.since) for (const s of kid.slots) if (s.day === day) found.set(recKey(kid.id, k, s.time), { kid, date: k, time: s.time, mins: s.mins });
  for (const [key, r] of Object.entries(db.recs)) if (r.date === k) found.set(key, { kid: kidById(r.kid), date: k, time: r.time, mins: r.mins, rec: r });
  return [...found.values()].sort((a, b) => (a.time === b.time ? byName(a.kid, b.kid) : a.time < b.time ? -1 : 1));
}
function nextVisit(kid, after, time = '99') {
  for (let i = 0, k = after; i < 150; i++, k = addDays(k, 1)) {
    const v = visitsOn(k).find((x) => x.kid.id === kid.id && x.rec?.st !== 'off' && !['came', 'missed'].includes(x.rec?.st) && (k > after || x.time > time));
    if (v) return v;
  }
  return null;
}
function getRec(kid, date, time) {
  const key = recKey(kid.id, date, time);
  if (!db.recs[key]) {
    const s = kid.slots.find((x) => x.time === time && x.day === dateOf(date).getDay());
    db.recs[key] = { kid: kid.id, date, time, mins: s?.mins || db.me.mins, st: '', done: '', did: [], also: '', good: '', hw: '', sheet: '', next: '', fee: null, paid: false, sent: false };
  }
  return db.recs[key];
}
// The fee is settled when they come, so a session booked earlier uses today's rate.
function came(r) {
  const kid = kidById(r.kid);
  r.st = 'came';
  if (r.fee === null && db.me.charge) r.fee = kid.fee === '' ? db.me.fee : kid.fee;
}
const lastCame = (kid, before) => recsOf(kid).find((r) => r.st === 'came' && (!before || r.date + r.time < before));
const owed = () => Object.values(db.recs).filter((r) => r.st === 'came' && r.fee > 0 && !r.paid);
const cash = (n) => 'NZ$' + (Number.isInteger(n) ? n : n.toFixed(2));

// ---- Little pieces of screen --------------------------------------------------
const seg = (act, options, value, extra = '', small = '') => `<div class="seg ${small}" role="group" ${extra}>${options.map(([v, name]) => `<button type="button" data-act="${act}" data-v="${v}" aria-pressed="${String(v) === String(value)}">${name}</button>`).join('')}</div>`;
const book = (k) => `<span class="book c${k.c}" aria-hidden="true"><span>${esc(first(k)[0].toUpperCase())}</span></span>`;
const field = (id, label, value, hint = '', attrs = '') => `<div><label for="${id}">${label}${hint ? `<span class="hint">${hint}</span>` : ''}</label><input id="${id}" name="${id}" value="${esc(value)}" ${attrs}></div>`;
const area = (id, label, value, hint = '', attrs = '') => `<div><label for="${id}">${label}${hint ? `<span class="hint">${hint}</span>` : ''}</label><textarea id="${id}" name="${id}" ${attrs}>${esc(value)}</textarea></div>`;
const back = (href, name) => `<a class="back" href="${href}">${name}</a>`;
const arrow = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
// Shows 3/4 as a stacked fraction. Takes plain text, gives safe HTML.
const mathText = (t) => esc(t).replace(/(\d+|\?)\/(\d+|\?)/g, '<span class="frac"><span>$1</span><span class="slash">/</span><span>$2</span></span>');

let toastTimer;
function toast(text, undo) {
  const el = $('#toast');
  clearTimeout(toastTimer);
  el.textContent = text;
  if (undo) {
    const b = document.createElement('button');
    b.textContent = undo.name || 'Undo';
    b.onclick = () => { el.hidden = true; undo.run(); };
    el.append(b);
  }
  el.hidden = false;
  toastTimer = setTimeout(() => { el.hidden = true; }, undo ? 9000 : 3500);
}
function ask({ title, text, yes, danger, run }) {
  openDialog(`<h2>${title}</h2><p>${text}</p><div class="row"><button class="btn ${danger ? 'danger' : 'main'}" id="yes">${yes}</button><button class="btn" data-act="close">Cancel</button></div>`);
  $('#yes').onclick = () => { closeDialog(); run(); };
}
function openDialog(html) { const d = $('#dialog'); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
function closeDialog() { const d = $('#dialog'); if (d.open) d.close(); d.innerHTML = ''; }
function showBar() {
  const b = $('#bar');
  const text = PREVIEW ? 'Preview with made-up students. Nothing you type here is kept.'
    : !canSave ? 'This browser is not letting the daybook save. Turn off private browsing, or free some space, then open it again.'
    : db.sample ? 'You are looking around with made-up students.' : '';
  b.hidden = !text;
  b.textContent = text;
  if (text && db.sample && !PREVIEW && canSave) {
    const a = document.createElement('a');
    a.href = '#more'; a.textContent = 'Clear them and start'; a.style.cssText = 'color:inherit;margin-left:8px'; a.onclick = (e) => { e.preventDefault(); actions.clearSample(); };
    b.append(a);
  }
}

// ---- Today -------------------------------------------------------------------
function viewDay(k) {
  const now = today(), visits = visitsOn(k), t = termAt(k), mon = addDays(k, -((dateOf(k).getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const groups = [];
  for (const v of visits) { const g = groups.find((x) => x[0].time === v.time); if (g) g.push(v); else groups.push([v]); }
  const where = t.term ? `${esc(t.term.name)}, week ${t.week}` : t.holiday ? 'School holidays' : 'Outside the term dates';
  const hello = db.me.greet ? `${esc(db.me.greet)}${db.me.name ? `, ${esc(db.me.name)}` : ''}` : 'Today';

  const list = groups.map((g) => `<li><div class="time">${niceTime(g[0].time).replace(' ', '<small>')}</small></div><div class="who">${g.map((v) => {
    const st = v.rec?.st, last = lastCame(v.kid, v.date + v.time), plan = last?.next;
    return `<a class="visit" href="#session-${recKey(v.kid.id, v.date, v.time)}">${book(v.kid)}<span class="grow"><b>${esc(v.kid.name)}</b><small>${plan && !st ? 'Plan: ' + esc(plan) : `${yearName(v.kid.year)}${v.kid.subjects ? ', ' + esc(v.kid.subjects) : ''}`}</small></span>${st ? `<span class="tag ${st}">${{ came: 'Came', missed: 'Missed', off: 'Not on' }[st]}</span>` : ''}</a>`;
  }).join('')}${g.length > 1 && k <= now && g.some((v) => !v.rec?.st) ? `<p style="padding-bottom:12px"><button class="btn" data-act="allCame" data-day="${k}" data-time="${g[0].time}">Everyone came</button></p>` : ''}</div></li>`).join('');

  let nothing = '';
  if (!visits.length) {
    nothing = !db.kids.length
      ? `<div class="empty"><h2>Start with your first student</h2><p>Add their name, year and the days they come. Their sessions will then show up here by themselves.</p><p><a class="btn main" href="#edit-new">Add a student</a></p></div>`
      : t.holiday && !db.me.holidays
        ? `<div class="empty"><h2>No sessions in the school holidays</h2><p>${t.next ? `Regular sessions start again with ${esc(t.next.name)} on ${longDate(t.next.from)}.` : 'There are no dates for the next term yet. You can add them under More.'} You can still add a one-off session.</p><p><button class="text" data-act="holidaysOn">Keep regular sessions going in the holidays</button></p></div>`
        : `<div class="empty"><h2>Nobody booked</h2><p>${k === now ? 'Nothing is planned for today.' : 'Nothing is planned for this day.'}</p></div>`;
  }

  const jobs = [];
  if (k === now && db.kids.length) {
    const from = addDays(now, -10);
    const send = Object.values(db.recs).filter((r) => r.st === 'came' && !r.sent && r.date >= from && r.date <= now && (r.did.length || r.also || r.good || r.hw)).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
    for (const r of send) jobs.push(`<li><a class="go" href="#message-${recKey(r.kid, r.date, r.time)}"><span>Send ${esc(first(kidById(r.kid)))}’s family a message about ${r.date === now ? 'today' : DAYS[dateOf(r.date).getDay()]}</span></a></li>`);
    const gaps = [];
    for (let i = 1; i <= 7; i++) for (const v of visitsOn(addDays(now, -i))) if (!v.rec?.st) gaps.push(v);
    for (const v of gaps.slice(0, 4)) jobs.push(`<li><a class="go" href="#session-${recKey(v.kid.id, v.date, v.time)}"><span>Did ${esc(first(v.kid))} come on ${DAYS[dateOf(v.date).getDay()]}?</span></a></li>`);
    if (t.unknown && !t.holiday) jobs.push('<li><a class="go" href="#more"><span>Add this year’s school term dates</span></a></li>');
    if (!db.sample && !PREVIEW && db.touched > 5 && (!db.savedAt || daysBetween(db.savedAt, now) >= 14)) jobs.push(`<li><a class="go" href="#more"><span>Save a backup${db.savedAt ? `. The last one was ${shortDate(db.savedAt)}` : ', in case this phone is lost'}</span></a></li>`);
  }

  return `<header class="cover"><div class="label"><h1>${k === now ? hello : longDate(k)}</h1><div class="line"><span>${k === now ? longDate(k) : `<a href="#today" style="color:#00606b">Back to today</a>`}</span><span>${where}</span></div></div>
    <div class="week"><a class="step" href="#day-${addDays(k, -7)}" aria-label="The week before">${arrow(-1)}</a>${week.map((d) => `<a href="#${d === now ? 'today' : 'day-' + d}" ${d === k ? 'aria-current="date"' : ''} aria-label="${longDate(d)}${visitsOn(d).length ? ', ' + visitsOn(d).length + ' booked' : ''}">${DAYS[dateOf(d).getDay()].slice(0, 3)}<b>${dateOf(d).getDate()}</b><i class="${visitsOn(d).some((v) => v.rec?.st !== 'off') ? 'has' : ''}"></i></a>`).join('')}<a class="step" href="#day-${addDays(k, 7)}" aria-label="The week after">${arrow(1)}</a></div></header>
  <div class="page"><section>${visits.length ? `<ul class="ruled">${list}</ul>` : nothing}${db.kids.length ? `<p><button class="btn" data-act="addVisit" data-day="${k}">Add a one-off session</button></p>` : ''}</section>
  ${jobs.length ? `<section><h2>Still to do</h2><ul class="lines">${jobs.join('')}</ul></section>` : ''}</div>`;
}

// ---- Students ------------------------------------------------------------------
function viewStudents() {
  const kids = [...db.kids].sort((a, b) => a.away - b.away || byName(a, b));
  return `<header class="cover"><h1>Students</h1><p class="soft">${kids.length ? `${kids.filter((k) => !k.away).length} coming at the moment` : 'Nobody yet'}</p></header>
  <div class="page"><section>${kids.length > 8 ? `<label for="find">Find a student</label><input id="find" type="search" autocomplete="off">` : ''}
  ${kids.length ? `<div class="shelf">${kids.map((k) => {
    const n = nextVisit(k, today(), '00');
    return `<a class="xbook c${k.c} ${k.away ? 'away' : ''}" href="#student-${k.id}" data-name="${esc(k.name.toLowerCase())}"><span class="plate"><b>${esc(k.name)}</b><span>${yearName(k.year)}</span>${k.subjects ? `<span>${esc(k.subjects)}</span>` : ''}</span><span class="foot">${k.away ? 'Taking a break' : n ? `Next: ${shortDate(n.date)}, ${niceTime(n.time).replace(' ', '&nbsp;')}` : 'No session booked'}</span></a>`;
  }).join('')}</div>` : '<div class="empty"><p>Each student gets their own exercise book here, with what they are working on, their homework and how to reach their family.</p></div>'}
  <p><a class="btn main" href="#edit-new">Add a student</a></p></section></div>`;
}

const phoneDigits = (p) => { let d = (p || '').replace(/[^\d+]/g, ''); if (d.startsWith('+')) return d.slice(1); if (d.startsWith('00')) return d.slice(2); return d.length === 5 ? '682' + d : d.length === 8 && d.startsWith('682') ? d : d.replace(/^0/, '64'); };

function viewStudent(kid) {
  const have = skillsOf(kid), recs = recsOf(kid), visits = recs.filter((r) => r.st === 'came').length, missed = recs.filter((r) => r.st === 'missed').length;
  const count = [0, 1, 2, 3].map((n) => Object.values(have).filter((v) => v.s === n).length), total = count[1] + count[2] + count[3];
  const n = nextVisit(kid, today(), '00'), last = lastCame(kid), order = Object.entries(have).sort((a, b) => a[1].s - b[1].s || b[1].t - a[1].t);
  const due = owed().filter((r) => r.kid === kid.id).reduce((s, r) => s + r.fee, 0);
  const rows = (...levels) => {
    const l = order.filter(([, v]) => levels.includes(v.s));
    return l.length ? `<ul class="lines">${l.map(([id, v]) => { const s = skillById(id), name = esc(s.name); return `<li><div class="row between" style="flex-wrap:nowrap"><b class="grow">${name}</b><button class="x" data-act="setSkill" data-v="0" data-id="${id}" data-kid="${kid.id}" aria-label="Remove ${name}">×</button></div>${seg('setSkill', [[1, LEVEL[1]], [2, LEVEL[2]], [3, LEVEL[3]]], v.s, `data-id="${id}" data-kid="${kid.id}" aria-label="${name}"`, 'small')}${s.maker ? `<button class="text" style="margin-bottom:-10px" data-act="quickSheet" data-id="${id}" data-kid="${kid.id}">Make a practice sheet</button>` : ''}</li>`; }).join('')}</ul>` : '';
  };
  return `<header class="cover c${kid.c}" style="background:var(--c);--cover-dark:color-mix(in srgb,var(--c),#000 35%)">${back('#students', 'Students')}<div class="label"><h1>${esc(kid.name)}</h1><div class="line"><span>${yearName(kid.year)}${kid.school ? ', ' + esc(kid.school) : ''}</span><span>${esc(kid.subjects)}</span></div><div class="line"><span>${kid.away ? 'Taking a break' : n ? 'Next session' : 'No session booked'}</span><span>${n && !kid.away ? `${shortDate(n.date)}, ${niceTime(n.time)}` : ''}</span></div></div></header>
  <div class="page">
  ${kid.care ? `<section class="note"><h2>Good to know</h2><p>${esc(kid.care)}</p></section>` : ''}
  <section><div class="row">${n && !kid.away ? `<a class="btn main" href="#session-${recKey(kid.id, n.date, n.time)}">Open next session</a>` : ''}<button class="btn" data-act="practiceFor" data-id="${kid.id}">Practice</button><a class="btn" href="#edit-${kid.id}">Edit details</a></div>
  ${kid.goal ? `<p><b>Goal:</b> ${esc(kid.goal)}</p>` : ''}
  ${last && (last.next || last.hw || last.sheet) ? `<div class="note"><h3>Last time, ${shortDate(last.date)}</h3>${last.next ? `<p>Plan: ${esc(last.next)}</p>` : ''}${last.hw || last.sheet ? `<p>Homework: ${esc(last.hw)}${last.sheet ? ` <a href="#sheet-${last.sheet.toLowerCase()}">Sheet ${esc(last.sheet)} and answers</a>` : ''}</p>` : ''}</div>` : ''}</section>
  <section><h2>Skills</h2>${total ? `<div class="meter" role="img" aria-label="${count[3]} got it, ${count[2]} getting there, ${count[1]} just started">${[3, 2, 1].map((s) => `<i class="s${s}" style="width:${(count[s] / total) * 100}%"></i>`).join('')}</div><div class="keyline">${[3, 2, 1].map((s) => `<span class="s${s}">${LEVEL[s]}: ${count[s]}</span>`).join('')}</div>
    ${rows(1, 2)}${count[3] ? `<details ${count[1] + count[2] ? '' : 'open'}><summary>Got it: ${count[3]}</summary>${rows(3)}</details>` : ''}` : '<p>Nothing yet. Skills you tick in a session show up here, or you can add some now.</p>'}
    <p><button class="btn" data-act="pickForKid" data-id="${kid.id}">Add a skill</button></p></section>
  ${kid.results.length ? `<section><h2>Practice scores</h2><ul class="lines">${[...kid.results].reverse().slice(0, 8).map((r) => `<li class="row between"><span class="grow">${esc(r.name)}<br><small>${shortDate(r.d)}${r.code ? `, <a href="#sheet-${esc(r.code.toLowerCase())}">sheet ${esc(r.code)}</a>` : ''}</small></span><b>${r.got} out of ${r.of}</b></li>`).join('')}</ul></section>` : ''}
  <section><h2>Sessions</h2>${recs.some((r) => r.st) ? `<p>Came ${visits} ${visits === 1 ? 'time' : 'times'}${missed ? `, missed ${missed}` : ''}.${db.me.charge && due ? ` Owing: ${cash(due)}.` : ''}</p><ul class="lines">${recs.filter((r) => r.st).slice(0, 30).map((r) => `<li><a class="go" href="#session-${recKey(r.kid, r.date, r.time)}"><span><b>${shortDate(r.date)}</b> ${r.st === 'came' ? '' : r.st === 'missed' ? '(missed)' : '(not on)'}<br><small>${esc([...r.did.map((d) => skillById(d.id)?.name).filter(Boolean), r.also].filter(Boolean).join('; ') || (r.st === 'came' ? 'No notes' : ''))}</small></span></a></li>`).join('')}</ul>` : '<p>No sessions yet.</p>'}
    ${visits ? `<p><a class="btn" href="#report-${kid.id}">Progress report for the family</a></p>` : ''}</section>
  ${kid.carer || kid.phone ? `<section><h2>Family</h2><p>${esc(kid.carer)}${kid.phone ? `${kid.carer ? ', ' : ''}<a href="tel:+${phoneDigits(kid.phone)}">${esc(kid.phone)}</a>` : ''}</p></section>` : ''}
  </div>`;
}

function slotRow(s, i) {
  return `<div class="slot"><div><label for="sd${i}">Day</label><select id="sd${i}" class="sd">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<option value="${d}" ${d === s.day ? 'selected' : ''}>${DAYS[d]}</option>`).join('')}</select></div><div><label for="st${i}">Starts</label><input id="st${i}" class="st" type="time" step="300" value="${esc(s.time)}" required></div><div><label for="sm${i}">Lasts</label><select id="sm${i}" class="sm">${[...new Set([30, 45, 60, 75, 90, 120, s.mins])].sort((a, b) => a - b).map((m) => `<option value="${m}" ${m === s.mins ? 'selected' : ''}>${m} min</option>`).join('')}</select></div><button type="button" class="x" data-act="dropSlot" aria-label="Remove this time">×</button></div>`;
}
function viewEdit(kid) {
  const used = db.kids.length, k = kid || { name: '', year: 5, school: '', subjects: '', c: used % 6, carer: '', phone: '', care: '', goal: '', fee: '', slots: [{ day: 1, time: '15:30', mins: db.me.mins }], away: false };
  return `<header class="cover">${back(kid ? `#student-${kid.id}` : '#students', 'Cancel')}<h1>${kid ? `Edit ${esc(first(kid))}` : 'New student'}</h1></header>
  <div class="page"><form class="fields" data-form="kid" data-id="${kid?.id || ''}">
  ${field('name', 'Name', k.name, '', 'required maxlength="80" autocomplete="off"')}
  <div class="pair"><div><label for="year">School year</label><select id="year">${Array.from({ length: 14 }, (_, y) => `<option value="${y}" ${y === k.year ? 'selected' : ''}>${yearName(y)}</option>`).join('')}</select></div>${field('school', 'School', k.school, '', 'maxlength="80" autocomplete="off"')}</div>
  ${field('subjects', 'Working on', k.subjects, 'Such as “Maths and reading”', 'maxlength="120" autocomplete="off"')}
  <fieldset><legend>Regular sessions<span class="hint">These repeat every week in term time.</span></legend><div id="slots">${k.slots.map(slotRow).join('')}</div><button type="button" class="text" data-act="addSlot">Add another time</button></fieldset>
  <div class="pair">${field('carer', 'Parent or caregiver', k.carer, '', 'maxlength="80" autocomplete="off"')}${field('phone', 'Their phone', k.phone, '', 'type="tel" maxlength="40" autocomplete="off" placeholder="5 digits, or with +64"')}</div>
  ${area('care', 'Good to know', k.care, 'Allergies, who picks up, what helps them settle')}
  ${area('goal', 'Goal', k.goal, 'What would the family like to see by the end of the term?')}
  ${db.me.charge ? field('fee', 'Fee for each session, in NZ$', k.fee, `Leave empty for your usual ${cash(db.me.fee)}. Type 0 for no charge.`, 'type="number" min="0" step="0.5" inputmode="decimal"') : ''}
  <fieldset><legend>Cover colour</legend><div class="swatches">${['Teal', 'Red', 'Blue', 'Orange', 'Purple', 'Green'].map((n, i) => `<label class="c${i}"><input type="radio" name="c" value="${i}" aria-label="${n}" ${i === k.c ? 'checked' : ''}></label>`).join('')}</div></fieldset>
  ${kid ? `<label class="tick"><input type="checkbox" id="away" ${k.away ? 'checked' : ''}>Taking a break (hides their regular sessions)</label>` : ''}
  <button class="btn main wide">Save</button></form>
  ${kid ? `<p><button class="btn danger" data-act="deleteKid" data-id="${kid.id}">Delete ${esc(first(kid))}</button></p>` : ''}</div>`;
}

// ---- One session: saves as you go -----------------------------------------------
function viewSession(kid, date, time) {
  const r = db.recs[recKey(kid.id, date, time)] || { st: '', did: [], done: '' }, prev = lastCame(kid, date + time), key = recKey(kid.id, date, time);
  const others = visitsOn(date).filter((v) => v.time === time && v.kid.id !== kid.id && !['missed', 'off'].includes(v.rec?.st));
  const working = Object.entries(skillsOf(kid)).filter(([id, v]) => v.s < 3 && !r.did.some((d) => d.id === id)).sort((a, b) => b[1].t - a[1].t).slice(0, 5);
  const makers = r.did.filter((d) => skillById(d.id)?.maker);
  const results = kid.results.filter((x) => x.d === date);
  return `<header class="cover c${kid.c}" style="background:var(--c);--cover-dark:color-mix(in srgb,var(--c),#000 35%)">${back(date === today() ? '#today' : `#day-${date}`, date === today() ? 'Today' : shortDate(date))}<div class="label"><h1>${esc(kid.name)}</h1><div class="line"><span>${longDate(date)}</span><span>${niceTime(time)}</span></div></div></header>
  <div class="page fields" data-key="${key}">
  ${kid.care ? `<p class="note"><b>Good to know:</b> ${esc(kid.care)}</p>` : ''}
  ${prev ? `<div class="note"><h3>Last time, ${shortDate(prev.date)}</h3>${prev.did.length || prev.also ? `<p>Worked on ${esc([...prev.did.map((d) => skillById(d.id) && lower(skillById(d.id).name)).filter(Boolean), prev.also].filter(Boolean).join('; '))}</p>` : ''}${prev.next ? `<p><b>Plan for today:</b> ${esc(prev.next)}</p>` : ''}${prev.hw || prev.sheet ? `<p><b>Homework:</b> ${esc(prev.hw)}${prev.sheet ? ` <a href="#sheet-${prev.sheet.toLowerCase()}">Sheet ${esc(prev.sheet)} and answers</a>` : ''}</p>` : ''}</div>` : ''}
  <div><span class="q" id="q1">Did ${esc(first(kid))} come?</span>${seg('st', [['came', 'Came'], ['missed', 'Missed'], ['off', 'Not on']], r.st, 'aria-labelledby="q1"')}</div>
  ${r.st === 'off' ? `<form data-form="move" class="note"><h3>Moving it to another time?</h3><div class="pair">${field('mdate', 'Day', addDays(date, 1), '', 'type="date" required')}${field('mtime', 'Starts', time, '', 'type="time" step="300" required')}</div><p><button class="btn">Move the session</button></p></form>` : ''}
  ${r.st === 'came' ? `
  ${prev && (prev.hw || prev.sheet) ? `<div><span class="q" id="q2">Was the homework done?</span>${seg('done', [['yes', 'Yes'], ['some', 'Some'], ['no', 'No']], r.done, 'aria-labelledby="q2"')}</div>` : ''}
  <section><h2>What did you work on?</h2>
    ${r.did.length ? `<ul class="lines">${r.did.map((d) => { const s = skillById(d.id); return s ? `<li><div class="row between" style="flex-wrap:nowrap"><b class="grow">${esc(s.name)}</b><button class="x" data-act="dropDid" data-id="${d.id}" aria-label="Remove ${esc(s.name)}">×</button></div>${seg('did', [[1, LEVEL[1]], [2, LEVEL[2]], [3, LEVEL[3]]], d.s, `data-id="${d.id}" aria-label="${esc(s.name)}"`, 'small')}</li>` : ''; }).join('')}</ul>` : ''}
    ${working.length ? `<div class="chips">${working.map(([id]) => `<button class="chip" data-act="addDid" data-id="${id}">+ ${esc(skillById(id).name)}</button>`).join('')}</div>` : ''}
    <p><button class="btn" data-act="pickForRec">Choose a skill</button></p>
    ${results.map((x) => `<p class="soft">On-screen practice: ${esc(x.name)}, ${x.got} out of ${x.of}</p>`).join('')}
    ${area('also', 'Anything else', r.also, '', 'data-rec="also" style="min-height:52px"')}</section>
  ${area('good', 'Something they did well', r.good, 'This goes in the message home.', 'data-rec="good"')}
  <section>${area('hw', 'Homework', r.hw, '', 'data-rec="hw" style="min-height:52px"')}
    ${r.sheet ? `<p class="row"><a class="btn" href="#sheet-${r.sheet.toLowerCase()}">Sheet ${esc(r.sheet)}: ${esc(skillById(P.parseCode(r.sheet).id).name)}</a><button class="x" data-act="dropSheet" aria-label="Remove the sheet">×</button></p>`
      : makers.length ? `<div class="chips">${makers.map((d) => `<button class="chip" data-act="hwSheet" data-id="${d.id}">+ Sheet: ${esc(skillById(d.id).name)}</button>`).join('')}</div>` : ''}</section>
  ${area('next', 'Plan for next time', r.next, 'Only you see this. It comes up at the next session.', 'data-rec="next"')}
  ${db.me.charge ? `<div class="pair">${field('fee', 'Fee, in NZ$', r.fee ?? '', '', 'type="number" min="0" step="0.5" inputmode="decimal" data-rec="fee"')}<label class="tick" style="align-self:end"><input type="checkbox" id="paid" data-rec="paid" ${r.paid ? 'checked' : ''}>Paid</label></div>` : ''}
  ${others.length ? `<fieldset><legend>Same time, same lesson?<span class="hint">Copies the skills, homework and plan to:</span></legend><div class="chips">${others.map((v) => `<button class="chip" data-act="copyTo" data-id="${v.kid.id}">${esc(v.kid.name)}</button>`).join('')}</div></fieldset>` : ''}` : ''}
  <div class="row">${r.st === 'came' || r.st === 'missed' ? `<a class="btn main" href="#message-${key}">Message home</a>` : ''}<a class="btn" href="${date === today() ? '#today' : `#day-${date}`}">Done</a></div>
  <p class="soft">Saved as you go.</p>
  </div>`;
}

function sheetText(code, count = 10) {
  const c = P.parseCode(code);
  if (!c) return '';
  return P.sheet(c.id, c.seed, count).map((x, i) => `${i + 1}) ${x.t || x.q.replace(/ = \?$/, ' =')}`).join('\n');
}
function messageFor(kid, r) {
  const n = nextVisit(kid, r.date > today() ? r.date : today(), r.date >= today() ? r.time : '00'), hi = `${[db.me.greet || 'Hello', kid.carer.split(/\s+/)[0]].filter(Boolean).join(' ')},`, name = first(kid);
  const end = [n ? `Next session: ${longDate(n.date)}, ${niceTime(n.time)}.` : '', [db.me.bye ? db.me.bye + ',' : '', db.me.name].filter(Boolean).join('\n')];
  if (r.st === 'missed') return [hi, `${name} was not at tutoring on ${longDate(r.date)}. I hope everything is all right.`, ...end].filter(Boolean).join('\n\n');
  const did = r.did.map((d) => skillById(d.id) && `• ${lower(skillById(d.id).name)} (${LEVEL[d.s].toLowerCase()})`).filter(Boolean);
  const home = [r.hw.trim(), r.sheet ? `Practice sheet ${r.sheet}: ${lower(skillById(P.parseCode(r.sheet).id).name)}` : ''].filter(Boolean).join('\n');
  return [hi, `${name} came to tutoring on ${longDate(r.date)}${did.length ? ` and worked on:\n${did.join('\n')}` : '.'}`, r.also.trim(), r.good.trim() ? `Something good: ${r.good.trim()}` : '', home ? `For home: ${home}` : '', ...end].filter(Boolean).join('\n\n');
}
function sendBox(id, text, phone, extra = '') {
  return `<div class="fields" data-send="${id}" data-phone="${esc(phoneDigits(phone))}">${area('msg', 'Message', text, 'Change anything you like before you send it.', 'style="min-height:300px"')}${extra}
  <div class="row"><a class="btn main" data-act="whatsapp" href="https://wa.me/" target="_blank" rel="noopener">WhatsApp</a><a class="btn" data-act="sms" href="sms:">Text</a>${navigator.share && !PREVIEW ? '<button class="btn" data-act="share">Messenger or other app</button>' : ''}<button class="btn" data-act="copy">Copy</button></div></div>`;
}
function viewMessage(kid, date, time) {
  const r = db.recs[recKey(kid.id, date, time)];
  if (!r) return viewSession(kid, date, time);
  return `<header class="cover">${back(`#session-${recKey(kid.id, date, time)}`, `${esc(first(kid))}, ${shortDate(date)}`)}<h1>Message home</h1><p class="soft">${kid.carer || kid.phone ? `To ${esc([kid.carer, kid.phone].filter(Boolean).join(', '))}` : 'No family phone saved. You can choose who to send it to.'}</p></header>
  <div class="page"><section>${sendBox('rec', messageFor(kid, r), kid.phone, r.sheet ? `<label class="tick"><input type="checkbox" id="withSheet">Put the ${esc(r.sheet)} questions in the message, for a family with no printer</label>` : '')}</section></div>`;
}

function reportText(kid) {
  const recs = recsOf(kid), came = recs.filter((r) => r.st === 'came'), have = Object.entries(skillsOf(kid)), of = (s) => have.filter(([, v]) => v.s === s).map(([id]) => '• ' + skillById(id).name);
  const from = came[came.length - 1]?.date, good = came.filter((r) => r.good).slice(0, 3).map((r) => '• ' + r.good.trim());
  const part = (title, list) => (list.length ? `${title}\n${list.join('\n')}` : '');
  return [`Progress report for ${kid.name}`, `${yearName(kid.year)}. Came to ${came.length} ${came.length === 1 ? 'session' : 'sessions'}${from ? ` since ${dateOf(from).getDate()} ${MONTHS[dateOf(from).getMonth()]} ${from.slice(0, 4)}` : ''}.`, kid.goal ? `Goal: ${kid.goal}` : '', part('Can do now:', of(3)), part('Getting there:', of(2)), part('Just started:', of(1)), part('Highlights:', good), db.me.name].filter(Boolean).join('\n\n');
}
function viewReport(kid) {
  return `<header class="cover">${back(`#student-${kid.id}`, esc(first(kid)))}<h1>Progress report</h1></header><div class="page"><section>${sendBox('report', reportText(kid), kid.phone, PREVIEW ? '' : '<p><button class="btn" data-act="printReport">Print</button></p>')}</section></div>`;
}

// ---- Choosing a skill --------------------------------------------------------
let picker = { band: 0, find: '', then: null };
function openPicker(kid, then) { picker = { band: bandOf(kid.year), find: '', then, name: first(kid) }; openDialog(pickerHtml()); $('#skillFind')?.blur(); }
function pickerHtml() {
  return `<div class="pickhead"><div class="row between"><h2 class="grow">Choose a skill</h2><button class="x" data-act="close" aria-label="Close">×</button></div><input id="skillFind" type="search" placeholder="Search all years" aria-label="Search all skills" value="${esc(picker.find)}" autocomplete="off"></div><div id="skillList">${pickerList()}</div>`;
}
function pickerList() {
  const f = picker.find.trim().toLowerCase(), all = [...SKILLS, ...db.custom.map((s) => ({ ...s, area: 'Your own' }))];
  const list = f ? all.filter((s) => s.name.toLowerCase().includes(f)) : all.filter((s) => s.band === picker.band || s.area === 'Your own');
  const areas = ['Maths', 'Reading', 'Writing', 'Your own'].map((a) => [a, list.filter((s) => s.area === a)]).filter(([, l]) => l.length);
  return `${f ? '' : `<div class="chips">${C.BANDS.map((b, i) => `<button class="chip" data-act="pickBand" data-v="${i}" aria-pressed="${i === picker.band}">${b}</button>`).join('')}</div>`}
  ${areas.map(([a, l]) => `<h3 style="margin-top:18px">${a}</h3><ul class="lines">${l.map((s) => `<li><button class="text" style="width:100%;margin:-10px 0;text-decoration:none;color:inherit" data-act="picked" data-id="${s.id}">${esc(s.name)}</button></li>`).join('')}</ul>`).join('')}
  <form data-form="ownSkill" style="margin-top:18px">${field('own', 'Not in the list? Write your own', f && !list.length ? picker.find : '', '', 'maxlength="120" required autocomplete="off"')}<p style="margin-top:8px"><button class="btn">Add it</button></p></form>`;
}

// ---- Practice ------------------------------------------------------------------
const prac = { band: null, kid: '', count: 10, answers: false, seed: 1 };
const freshSeed = () => 100 + Math.floor(Math.random() * 900);
function viewPractice() {
  const kid = kidById(prac.kid), band = prac.band ?? (kid ? bandOf(kid.year) : 2), have = kid ? skillsOf(kid) : {};
  const focus = Object.entries(have).filter(([id, v]) => v.s < 3 && skillById(id).maker);
  const go = (href, name, note = '') => `<li><a class="go" href="${href}"><span>${esc(name)}${note ? `<br><small>${esc(note)}</small>` : ''}</span></a></li>`;
  return `<header class="cover"><h1>Practice</h1><p class="soft">Do it on this screen, print it, or send it as a message. Works without internet.</p></header><div class="page">
  <section class="fields">${db.kids.length ? `<div><label for="who">Who is it for?</label><select id="who"><option value="">Nobody in particular</option>${[...db.kids].filter((k) => !k.away || k.id === prac.kid).sort(byName).map((k) => `<option value="${k.id}" ${k.id === prac.kid ? 'selected' : ''}>${esc(k.name)}, ${yearName(k.year)}</option>`).join('')}</select></div>` : ''}
  <div><span class="q">Level</span><div class="chips">${C.BANDS.map((b, i) => `<button class="chip" data-act="band" data-v="${i}" aria-pressed="${i === band}">${b}</button>`).join('')}</div></div></section>
  ${focus.length ? `<section><h2>${esc(first(kid))} is working on</h2><ul class="lines">${focus.map(([id, v]) => go(`#sheet-${id}-${freshSeed()}`, skillById(id).name, LEVEL[v.s])).join('')}</ul></section>` : ''}
  <section><h2>Maths</h2><ul class="lines">${P.MATHS.filter((m) => m.band === band).map((m) => go(`#sheet-${m.id}-${freshSeed()}`, m.name)).join('')}</ul></section>
  <section><h2>Reading and writing</h2><ul class="lines">${C.READ.filter((r) => r.band === band).map((r) => go(`#read-${r.id}`, r.title, `Reading, ${r.text.join(' ').split(/\s+/).length} words, with questions`)).join('')}${go(`#words-${band}-${freshSeed()}`, 'Spelling words', 'Ten at a time')}${go(`#starters-${band}`, 'Writing starters')}</ul></section>
  <section><h2>Cook Islands Māori</h2><ul class="lines">${C.REO.map((d) => go(`#reo-${d.id}`, d.title, `${d.cards.length} cards`)).join('')}</ul></section>
  <section><form data-form="code">${field('code', 'Marking a sheet?', '', 'Type the number at the top, such as TA-482, to get its answers.', 'autocapitalize="characters" autocomplete="off" required')}<p style="margin-top:10px"><button class="btn">Find the answers</button></p></form></section></div>`;
}
const kidLine = () => { const k = kidById(prac.kid); return k ? `For ${esc(k.name)}` : ''; };
function viewSheet(id, seed) {
  const s = P.byId[id], code = P.code(id, seed), items = P.sheet(id, seed, prac.count), kid = kidById(prac.kid), last = kid && lastCame(kid);
  return `<header class="cover">${back('#practice', 'Practice')}<h1>${esc(s.name)}</h1><p class="soft">Sheet ${code}. ${C.BANDS[s.band]}${kid ? '. ' + kidLine() : ''}</p></header><div class="page">
  <section><div class="row"><a class="btn main" href="#run-${id}-${seed}">Do it on screen</a>${PREVIEW ? '' : '<button class="btn" data-act="printSheet">Print</button>'}<button class="btn" data-act="sendSheet" data-code="${code}">Send</button>${last ? `<button class="btn" data-act="setHw" data-code="${code}">${last.sheet === code ? 'Set as homework ✓' : 'Set as homework'}</button>` : ''}</div></section>
  <section><div class="row between"><div class="chips" style="margin:0">${[10, 20].map((n) => `<button class="chip" data-act="count" data-v="${n}" aria-pressed="${prac.count === n}">${n} questions</button>`).join('')}</div><button class="text" data-act="reseed" data-id="${id}">Different questions</button></div>
  <ol class="squared sums">${items.map((x) => `<li><div>${x.svg || ''}${mathText(x.q)}${prac.answers ? `<span class="ans">${mathText(x.a)}</span>` : ''}</div></li>`).join('')}</ol>
  <p><button class="btn" data-act="answers" aria-pressed="${prac.answers}">${prac.answers ? 'Hide answers' : 'Show answers'}</button></p></section></div>`;
}
function tenWords(band, seed) {
  const r = P.stream(P.hash(`words${band}:${seed}`)), pool = [...C.WORDS[band]], out = [];
  while (out.length < 10) out.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
  return out;
}
function viewWords(band, seed) {
  const w = tenWords(band, seed);
  return `<header class="cover">${back('#practice', 'Practice')}<h1>Spelling words</h1><p class="soft">${C.BANDS[band]}</p></header><div class="page"><section><div class="row"><a class="btn main" href="#cards-words-${band}-${seed}">Do it on screen</a>${PREVIEW ? '' : '<button class="btn" data-act="printWords">Print: look, cover, write, check</button>'}<button class="btn" data-act="sendWords">Send</button></div></section><section><ol class="squared" style="padding:18px 20px"><div class="cols">${w.map((x) => `<li>${esc(x)}</li>`).join('')}</div></ol><p><a class="text" href="#words-${band}-${freshSeed()}">Different words</a></p><p>Say each word in a sentence. The student writes it, then you check it together, letter by letter.</p></section></div>`;
}
function viewRead(p) {
  return `<header class="cover">${back('#practice', 'Practice')}<h1>${esc(p.title)}</h1><p class="soft">${C.BANDS[p.band]}</p></header><div class="page"><section class="story">${p.text.map((t) => `<p>${esc(t)}</p>`).join('')}</section>
  <section><h2>Talk about it</h2><ol class="lines">${p.ask.map(([q, a]) => `<li><b>${esc(q)}</b>${prac.answers ? `<br><span class="right" style="font-weight:400">${esc(a)}</span>` : ''}</li>`).join('')}</ol><div class="row"><button class="btn" data-act="answers">${prac.answers ? 'Hide answers' : 'Show answers'}</button>${PREVIEW ? '' : '<button class="btn" data-act="printRead">Print</button>'}</div></section></div>`;
}
function viewStarters(band) {
  return `<header class="cover">${back('#practice', 'Practice')}<h1>Writing starters</h1><p class="soft">${C.BANDS[band]}</p></header><div class="page"><section><ul class="lines">${C.WRITE[band].map((t) => `<li style="font-size:18px">${esc(t)}</li>`).join('')}</ul><p>Talk about the idea first. Then set a timer for ten minutes and let them write without stopping to fix spelling.</p></section></div>`;
}
function viewReo(d) {
  return `<header class="cover">${back('#practice', 'Practice')}<h1>${esc(d.title)}</h1><p class="soft">Cook Islands Māori</p></header><div class="page"><section><div class="row"><a class="btn main" href="#cards-${d.id}">Do it on screen</a></div><ul class="lines">${d.cards.map(([e, m]) => `<li class="row between"><span class="grow">${esc(e)}</span><b class="grow" lang="rar">${esc(m)}</b></li>`).join('')}</ul><p class="soft">From the <a href="${C.REO_SOURCE}" target="_blank" rel="noopener">Ministry for Pacific Peoples language guide, 2026</a>. Words differ between islands, so go by how your students’ families say it.</p></section></div>`;
}

// ---- On-screen practice, for the student to hold ------------------------------------
let run = null;
function startRun(hash) {
  if (run?.hash === hash) return;
  const m = /^run-([a-z]+)-(\d+)$/.exec(hash), w = /^cards-words-(\d)-(\d+)$/.exec(hash), d = C.REO.find((x) => hash === 'cards-' + x.id);
  const base = { hash, i: 0, marks: [], typed: '', state: 'ask', tries: 0 };
  if (m && P.byId[m[1]]) run = { ...base, name: P.byId[m[1]].name, code: P.code(m[1], +m[2]), items: P.sheet(m[1], +m[2], prac.count), out: `#sheet-${m[1]}-${m[2]}` };
  else if (w && C.WORDS[w[1]]) run = { ...base, name: 'Spelling words', code: '', items: tenWords(+w[1], +w[2]).map((x) => ({ q: x, a: '', kind: 'word' })), out: `#words-${w[1]}-${w[2]}` };
  else if (d) { const r = P.stream(freshSeed()), pool = [...d.cards], items = []; while (pool.length) { const [q, a] = pool.splice(r.int(0, pool.length - 1), 1)[0]; items.push({ q, a, kind: 'show' }); } run = { ...base, name: d.title, code: '', items, out: `#reo-${d.id}` }; } else run = null;
}
function viewRun() {
  const r = run, kid = kidById(prac.kid), x = r.items[r.i];
  const top = `<div class="row" style="flex-wrap:nowrap"><div class="pips" role="img" aria-label="Question ${Math.min(r.i + 1, r.items.length)} of ${r.items.length}">${r.items.map((_, i) => `<i class="${i < r.marks.length ? (r.marks[i] ? 'y' : 'n') : i === r.i ? 'now' : ''}"></i>`).join('')}</div><a class="x" style="display:grid;place-items:center;text-decoration:none" href="${r.out}" aria-label="Stop">×</a></div>`;
  if (!x) {
    const got = r.marks.filter(Boolean).length, miss = r.items.filter((_, i) => !r.marks[i]);
    return `<div class="run">${top}<div class="squared ask"><p class="score">${got} / ${r.items.length}</p><p style="font-size:20px">${got === r.items.length ? 'Every one right first time!' : got >= r.items.length * 0.7 ? 'Good work.' : 'Good trying. These are worth another go.'}</p></div>
    ${miss.length ? `<section><h2>To go over again</h2><ul class="lines">${miss.map((m) => `<li>${m.svg || ''}${mathText(m.q)}${m.a ? ` <span class="right">${mathText(m.a)}</span>` : ''}</li>`).join('')}</ul></section>` : ''}
    ${kid ? `<p class="soft">Saved in ${esc(first(kid))}’s book.</p>` : ''}<div class="row"><button class="btn main" data-act="again">Go again</button><a class="btn" href="${r.out}">Finish</a></div></div>`;
  }
  const long = x.q.length > 42 ? 'long' : '';
  let foot;
  if (r.state === 'told') foot = '<button class="btn main wide" data-act="nextQ">Next</button>';
  else if (x.kind === 'num' || x.kind === 'time') {
    const sp = x.kind === 'time' ? ':' : '.';
    foot = `<div class="keys">${['7', '8', '9', 'del', '4', '5', '6', '−', '1', '2', '3', 'ok', sp, '0'].map((k) => k === 'del' ? '<button data-act="key" data-v="del" aria-label="Delete">⌫</button>' : k === 'ok' ? '<button class="enter" data-act="key" data-v="ok">Check</button>' : `<button data-act="key" data-v="${k}" ${k === '−' ? 'aria-label="Minus"' : ''}>${k}</button>`).join('')}<button data-act="giveUp" style="font-size:16px">Skip</button></div>`;
  } else if (x.kind === 'word' || r.state === 'shown') foot = '<div class="row"><button class="btn main grow" data-act="mark" data-v="1">Got it</button><button class="btn grow" data-act="mark" data-v="">Not yet</button></div>';
  else foot = '<button class="btn main wide" data-act="showA">Show the answer</button>';
  const reply = r.state === 'retry' ? '<p class="reply wrong">Not quite. Have another go.</p>' : r.state === 'told' ? `<p class="reply">${r.gaveUp ? '' : '<span class="wrong">Not this time.</span> '}The answer is <span class="right">${mathText(x.a)}</span></p>` : r.state === 'shown' ? `<p class="reply right" style="font-size:28px">${mathText(x.a)}</p>` : '';
  return `<div class="run">${top}<div class="squared ask ${long}">${x.svg || ''}<p>${mathText(x.q)}</p>${x.kind === 'num' || x.kind === 'time' ? `<p class="typed" aria-live="polite">${esc(r.typed) || '&nbsp;'}</p>` : ''}${reply}</div>${foot}</div>`;
}
function markQ(ok) {
  run.marks.push(!!ok);
  Object.assign(run, { i: run.i + 1, typed: '', state: 'ask', tries: 0, gaveUp: false });
  const kid = kidById(prac.kid);
  if (run.i === run.items.length && kid) {
    kid.results.push({ d: today(), name: run.name, code: run.code, got: run.marks.filter(Boolean).length, of: run.items.length });
    kid.results = kid.results.slice(-60);
    save();
  }
}
function pressKey(k) {
  const x = run?.items[run.i];
  if (!x || run.state === 'told' || !['num', 'time'].includes(x.kind)) return;
  if (k === 'ok') {
    if (!run.typed || run.typed === '−') return;
    if (P.check(x, run.typed)) { const firstTry = run.tries === 0; markQ(firstTry); toast(firstTry ? 'Yes!' : 'Yes! Got it on the second go.'); }
    else if (run.tries++ === 0) Object.assign(run, { state: 'retry', typed: '' });
    else run.state = 'told';
  } else if (k === 'del') run.typed = run.typed.slice(0, -1);
  else if (k === '−') run.typed = run.typed.startsWith('−') ? run.typed.slice(1) : '−' + run.typed;
  else if (run.typed.length < 9 && !(/[.:]/.test(k) && /[.:]/.test(run.typed))) { run.typed += k; if (run.state === 'retry') run.state = 'ask'; }
  draw(true);
}

// ---- Printing --------------------------------------------------------------------
function printOut(html) {
  $('#print').innerHTML = html;
  // Give the layout a moment, or some phones print an empty page.
  setTimeout(() => window.print(), 60);
}
const printHead = (title, code) => `<div class="head"><div><h1>${esc(title)}</h1>${code ? `Sheet ${code}` : ''}</div><div>Name: ${kidById(prac.kid) ? esc(kidById(prac.kid).name) : '______________________'}<br>Date: ______________________</div></div>`;

// ---- More ------------------------------------------------------------------------
function viewMore() {
  const due = owed(), sum = due.reduce((s, r) => s + r.fee, 0), m = db.me;
  return `<header class="cover"><h1>More</h1></header><div class="page">
  ${!INSTALLED && !PREVIEW ? `<section class="note"><h2>Put it on your home screen</h2>${installSteps()}</section>` : ''}
  <section><h2>Backup</h2><p>Everything is kept on this phone and nowhere else. ${db.savedAt ? `Last backup: ${longDate(db.savedAt)}.` : 'There is no backup yet.'}</p>${PREVIEW ? '<p class="soft">Backups work in the real app, not in this preview.</p>' : `<div class="row"><button class="btn main" data-act="backup">Save a backup</button><label class="btn" for="restore">Restore from a file</label><input type="file" id="restore" accept=".txt,.json,text/plain,application/json" style="position:absolute;opacity:0;width:1px;height:1px;min-height:0;padding:0"></div>`}<p class="soft">The backup file has students’ names and notes in it, so keep it somewhere private, such as your own email or Drive.</p></section>
  ${m.charge ? `<section><h2>Payments</h2>${due.length ? `<p>${cash(sum)} owing in total.</p><ul class="lines">${db.kids.filter((k) => due.some((r) => r.kid === k.id)).sort(byName).map((k) => { const l = due.filter((r) => r.kid === k.id); return `<li class="row between"><span class="grow"><b>${esc(k.name)}</b><br><small>${l.length} ${l.length === 1 ? 'session' : 'sessions'}, ${cash(l.reduce((s, r) => s + r.fee, 0))}</small></span><button class="btn" data-act="paidAll" data-id="${k.id}">Mark paid</button></li>`; }).join('')}</ul>` : '<p>Nobody owes you anything.</p>'}</section>` : ''}
  <section><h2>About you</h2><form class="fields" data-form="me"><div class="pair">${field('myname', 'Your name', m.name, 'Goes at the end of messages.', 'maxlength="80" autocomplete="name"')}<div><label for="mins">Usual session length</label><select id="mins">${[...new Set([30, 45, 60, 75, 90, 120, m.mins])].sort((a, b) => a - b).map((x) => `<option value="${x}" ${x === m.mins ? 'selected' : ''}>${x} minutes</option>`).join('')}</select></div></div>
    <div class="pair">${field('greet', 'Messages start with', m.greet, '', 'maxlength="60"')}${field('bye', 'and end with', m.bye, '', 'maxlength="60"')}</div>
    <label class="tick"><input type="checkbox" id="charge" ${m.charge ? 'checked' : ''}>I charge for sessions</label>
    <div id="feeBox" ${m.charge ? '' : 'hidden'}>${field('fee', 'Usual fee for a session, in NZ$', m.fee || '', '', 'type="number" min="0" step="0.5" inputmode="decimal"')}</div>
    <label class="tick"><input type="checkbox" id="holidays" ${m.holidays ? 'checked' : ''}>Keep regular sessions going in the school holidays</label>
    <button class="btn main">Save</button></form></section>
  <section><h2>School terms</h2><p class="soft">2027 dates are from the <a href="${C.TERMS_SOURCE}" target="_blank" rel="noopener">Ministry of Education</a>. Schools can differ by a day or two.</p><form data-form="terms"><div id="terms">${db.terms.map(termRow).join('')}</div><button type="button" class="text" data-act="addTerm">Add a term</button><p><button class="btn">Save the dates</button></p></form></section>
  <section><h2>How it works</h2>
    <details><summary>A normal afternoon</summary><p>Open Today and tap the student. You will see last time’s plan and homework. Tap Came, choose what you worked on, and say how it went. Then tap Message home, and it is written for you to check and send.</p></details>
    <details><summary>Several students at once</summary><p>Give them the same day and time. They show up together with one button for Everyone came. Write one student’s notes, then tap the others’ names under “Same time, same lesson?”.</p></details>
    <details><summary>Homework without a printer</summary><p>Send the sheet as a message and the family gets the questions as text. The sheet number brings the answers back when it is time to mark it: type it in at the bottom of Practice.</p></details>
    <details><summary>Where the students’ details go</summary><p>Nowhere. They stay in this app on this phone. There is no account and no tracking, and nobody else can see them, including the person who made this. Messages only go when you send them.</p></details>
    <details><summary>Where the skills lists come from</summary><p>They were written for this app in plain words, in the order most students meet them. They are not the Cook Islands curriculum, so add your own wherever a school does it differently.</p></details></section>
  <section>${db.sample ? '<button class="btn danger" data-act="clearSample">Clear the made-up students</button>' : db.kids.length && !PREVIEW ? '<button class="btn danger" data-act="wipe">Delete everything</button>' : ''}</section></div>`;
}
const termRow = (t, i) => `<fieldset class="term" style="margin-top:14px"><legend class="row" style="width:100%"><span class="grow">${esc(t.name)}${t.from ? `, ${t.from.slice(0, 4)}` : ''}</span></legend><input type="hidden" class="tn" value="${esc(t.name)}"><div class="slot" style="grid-template-columns:1fr 1fr 44px"><div><label for="tf${i}" style="font-weight:400">First day</label><input id="tf${i}" class="tf" type="date" value="${t.from}" required></div><div><label for="tt${i}" style="font-weight:400">Last day</label><input id="tt${i}" class="tt" type="date" value="${t.to}" required></div><button type="button" class="x" data-act="dropTerm" aria-label="Remove ${esc(t.name)}">×</button></div></fieldset>`;
const installSteps = () => APPLE
  ? '<p>In Safari, tap the Share button, then <b>Add to Home Screen</b>. Open the daybook from that icon from then on: an iPhone keeps the icon’s students and Safari’s students apart, and may clear Safari’s after a week without use.</p>'
  : installPrompt ? '<p>It will open like any other app, even with no internet.</p><p><button class="btn main" data-act="install">Install</button></p>' : '<p>In your browser’s menu, choose <b>Install app</b> or <b>Add to Home screen</b>. It will open like any other app, even with no internet.</p>';

function viewWelcome() {
  return `<header class="cover"><h1>Tutor Daybook</h1><p style="font-size:19px;max-width:30em">Who is coming today, what each student is working on, practice to give them, and a message home when you finish.</p></header><div class="page">
  ${!INSTALLED ? `<section class="note"><h2>${APPLE ? 'First, put it on your home screen' : 'Put it on your home screen'}</h2>${installSteps()}</section>` : ''}
  <section><form class="fields" data-form="welcome">${field('myname', 'What do your students call you?', '', '', 'maxlength="80" autocomplete="off"')}<button class="btn main">Start my daybook</button></form></section>
  <section><p>Not sure yet? Look around with made-up students first, then clear them.</p><p><button class="btn" data-act="sample">Look around</button></p></section>
  <section><p class="soft">Free, with no account. It works without internet, and your students’ details stay on this phone.</p></section></div>`;
}

// Made-up students, dated around today so every screen has something in it.
function sampleDb() {
  const d = blank(), now = today(), day = (n) => dateOf(addDays(now, n)).getDay(), T = Date.now(), ago = (n) => T - n * 864e5, sid = (name) => SKILLS.find((s) => s.name === name).id;
  Object.assign(d, { ready: true, sample: true });
  Object.assign(d.me, { name: 'Miss Ana', holidays: true, mins: 45 });
  const kid = (id, name, year, c, subjects, slots, more) => d.kids.push({ id, name, year, c, subjects, school: '', carer: '', phone: '', care: '', goal: '', fee: '', away: false, since: addDays(now, -28), skills: {}, results: [], slots: slots.map(([n, time]) => ({ day: day(n), time, mins: 45 })), ...more });
  kid('s1', 'Tere', 4, 0, 'Maths and reading', [[0, '15:30'], [3, '15:30']], { carer: 'Vaine', phone: '55501', care: 'Allergic to peanuts. Nana picks up.', goal: 'Know the times tables to 5 by the end of term' });
  kid('s2', 'Moana', 4, 1, 'Maths', [[0, '15:30']], { carer: 'Tama', phone: '55502' });
  kid('s3', 'Junior', 7, 2, 'Reading and writing', [[0, '16:30'], [2, '16:30']], { carer: 'Mere', phone: '55503', goal: 'Read aloud to his little sister' });
  kid('s4', 'Ina', 11, 4, 'NCEA numeracy', [[1, '17:00']], { carer: 'Teariki', phone: '55504' });
  kid('s5', 'Mana', 2, 5, 'Reading', [[2, '15:00']], { carer: 'Ngaire', phone: '55505' });
  const rec = (kidId, n, time, more) => { const date = addDays(now, n); d.recs[recKey(kidId, date, time)] = { kid: kidId, date, time, mins: 45, st: 'came', done: '', did: [], also: '', good: '', hw: '', sheet: '', next: '', fee: 0, paid: false, sent: true, ...more }; };
  const did = (n, ...l) => l.map(([name, s]) => ({ id: sid(name), s, t: ago(n) }));
  const tables = '2, 3, 4, 5 and 10 times tables';
  rec('s1', -11, '15:30', { did: did(11, ['Adding two-digit numbers', 2], ['Reads aloud smoothly', 1]), hw: 'Read to Nana for ten minutes', next: 'Start telling the time' });
  rec('s1', -7, '15:30', { did: did(7, ['Adding two-digit numbers', 3], ['Telling the time', 1], [tables, 1]), good: 'Helped Moana with a hard one', next: 'Clocks again, with the big paper clock' });
  rec('s1', -4, '15:30', { did: did(4, ['Telling the time', 2], [tables, 2]), good: 'Read a whole page without stopping', sheet: 'TE-214', next: 'Times tables race, then quarter past and quarter to' });
  rec('s2', -7, '15:30', { did: did(7, [tables, 1]), next: 'Threes and fours' });
  rec('s3', -7, '16:30', { did: did(7, ['Backs up an answer with words from the text', 1]), hw: 'Finish “Why the lagoon is calm”', next: 'Talk about the reef questions' });
  rec('s3', -5, '16:30', { did: did(5, ['Backs up an answer with words from the text', 2], ['Gives reasons and examples', 1]), next: 'Write one strong paragraph' });
  rec('s4', -6, '17:00', { did: did(6, ['Discounts and best buys', 3], ['Speed, distance and time', 1]), next: 'Speed questions, then timetables' });
  rec('s5', -5, '15:00', { did: did(5, ['Blends sounds to read short words', 2]), good: 'Sounded out “shell” alone', next: 'Rain on the roof', sent: false });
  d.kids[0].results.push({ d: addDays(now, -4), name: tables, code: 'TE-118', got: 7, of: 10 });
  return tidy(d);
}

// ---- Which screen -------------------------------------------------------------------
const TITLES = { today: 'Today', students: 'Students', practice: 'Practice', more: 'More' };
const parseKey = (s) => { const m = /^([a-z0-9]+)-(\d{4}-\d\d-\d\d)-(\d\d)(\d\d)$/.exec(s); const kid = m && kidById(m[1]); return kid && isDate(m[2]) && isTime(`${m[3]}:${m[4]}`) ? { kid, date: m[2], time: `${m[3]}:${m[4]}` } : null; };
function route() {
  if (!db.ready) return { html: viewWelcome(), focus: true };
  const h = location.hash.slice(1), cut = h.indexOf('-'), page = cut < 0 ? h : h.slice(0, cut), rest = cut < 0 ? '' : h.slice(cut + 1);
  const kid = kidById(rest), at = page === 'session' || page === 'message' ? parseKey(rest) : null, sh = page === 'sheet' ? P.parseCode(rest) : null;
  if (page === 'run' || page === 'cards') { startRun(h); if (run) return { html: viewRun(), focus: true }; }
  run = null;
  if (page === 'day' && isDate(rest)) return { html: viewDay(rest), tab: 'today' };
  if (page === 'students') return { html: viewStudents(), tab: page };
  if (page === 'student' && kid) return { html: viewStudent(kid), tab: 'students' };
  if (page === 'edit' && (kid || rest === 'new')) return { html: viewEdit(kid), focus: true };
  if (page === 'report' && kid) return { html: viewReport(kid), tab: 'students' };
  if (at) return { html: page === 'session' ? viewSession(at.kid, at.date, at.time) : viewMessage(at.kid, at.date, at.time), tab: 'today' };
  if (page === 'practice') return { html: viewPractice(), tab: page };
  if (sh) return { html: viewSheet(sh.id, sh.seed), tab: 'practice' };
  const w = /^(\d)-(\d+)$/.exec(rest);
  if (page === 'words' && w && C.WORDS[w[1]]) return { html: viewWords(+w[1], +w[2]), tab: 'practice' };
  if (page === 'starters' && C.WRITE[rest]) return { html: viewStarters(+rest), tab: 'practice' };
  const p = C.READ.find((x) => x.id === rest), r = C.REO.find((x) => x.id === rest);
  if (page === 'read' && p) return { html: viewRead(p), tab: 'practice' };
  if (page === 'reo' && r) return { html: viewReo(r), tab: 'practice' };
  if (page === 'more') return { html: viewMore(), tab: page };
  return { html: viewDay(today()), tab: 'today' };
}
let lastHash = null;
function draw(stay) {
  const y = scrollY, v = route(), main = $('#main');
  main.innerHTML = v.html;
  document.body.classList.toggle('focus', !!v.focus);
  for (const a of $$('#nav a')) if (a.hash.slice(1) === v.tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  document.body.classList.toggle('running', !!run && !!$('.run'));
  document.title = `${$('h1')?.textContent || 'Practice'} · Tutor Daybook`;
  showBar();
  const moved = lastHash !== location.hash;
  lastHash = location.hash;
  if (stay) scrollTo(0, y);
  else { scrollTo(0, 0); if (moved) main.focus({ preventScroll: true }); }
}
const go = (hash) => { if (location.hash === hash) draw(); else location.hash = hash; };

// ---- What the buttons do --------------------------------------------------------------
const here = () => parseKey($('[data-key]')?.dataset.key || '');
const changeRec = (fn) => { const a = here(); if (!a) return; const r = getRec(a.kid, a.date, a.time); fn(r, a.kid); save(); draw(true); };
const message = () => $('#msg')?.value || '';
function markSent() { const a = parseKey(location.hash.replace(/^#message-/, '')); if (location.hash.startsWith('#message-') && a) { getRec(a.kid, a.date, a.time).sent = true; save(); } }

const actions = {
  close: closeDialog,
  allCame(b) { for (const v of visitsOn(b.dataset.day)) if (v.time === b.dataset.time && !v.rec?.st) came(getRec(v.kid, v.date, v.time)); save(); draw(true); },
  holidaysOn() { db.me.holidays = true; save(); draw(true); toast('Regular sessions will show in the holidays too'); },
  addVisit(b) {
    openDialog(`<h2>One-off session</h2><form class="fields" data-form="visit"><div><label for="vkid">Student</label><select id="vkid">${[...db.kids].sort(byName).map((k) => `<option value="${k.id}">${esc(k.name)}</option>`).join('')}</select></div><div class="pair">${field('vdate', 'Day', b.dataset.day, '', 'type="date" required')}${field('vtime', 'Starts', '15:30', '', 'type="time" step="300" required')}</div><div class="row"><button class="btn main">Add</button><button type="button" class="btn" data-act="close">Cancel</button></div></form>`);
  },
  // Session
  st(b) { changeRec((r) => { if (r.st === b.dataset.v) r.st = ''; else if (b.dataset.v === 'came') came(r); else r.st = b.dataset.v; }); },
  done(b) { changeRec((r) => { r.done = b.dataset.v; }); },
  addDid(b) { changeRec((r, kid) => { r.did.push({ id: b.dataset.id, s: Math.max(1, skillsOf(kid)[b.dataset.id]?.s || 1), t: Date.now() }); }); },
  did(b) { changeRec((r) => { Object.assign(r.did.find((d) => d.id === b.parentNode.dataset.id), { s: +b.dataset.v, t: Date.now() }); }); },
  dropDid(b) { changeRec((r) => { r.did = r.did.filter((d) => d.id !== b.dataset.id); }); },
  pickForRec() { const a = here(); openPicker(a.kid, (id) => changeRec((r) => { if (!r.did.some((d) => d.id === id)) r.did.push({ id, s: 1, t: Date.now() }); })); },
  hwSheet(b) { changeRec((r) => { r.sheet = P.code(b.dataset.id, freshSeed()); }); },
  dropSheet() { changeRec((r) => { r.sheet = ''; }); },
  copyTo(b) {
    const a = here(), from = getRec(a.kid, a.date, a.time), kid = kidById(b.dataset.id), to = getRec(kid, a.date, a.time), old = JSON.stringify(to);
    came(to);
    Object.assign(to, { did: from.did.map((d) => ({ ...d, t: Date.now() })), also: from.also, hw: from.hw, sheet: from.sheet, next: from.next });
    save(); draw(true);
    toast(`Copied to ${first(kid)}`, { run() { db.recs[recKey(kid.id, a.date, a.time)] = JSON.parse(old); save(); draw(true); } });
  },
  // Skills
  pickBand(b) { picker.band = +b.dataset.v; $('#skillList').innerHTML = pickerList(); },
  picked(b) { const then = picker.then; closeDialog(); then(b.dataset.id); },
  pickForKid(b) { const kid = kidById(b.dataset.id); openPicker(kid, (id) => { if (!skillsOf(kid)[id]) kid.skills[id] = { s: 1, t: Date.now() }; save(); draw(true); }); },
  setSkill(b) { const { id, kid } = b.dataset.id ? b.dataset : b.parentNode.dataset, k = kidById(kid), old = k.skills[id]; k.skills[id] = { s: +b.dataset.v, t: Date.now() }; save(); draw(true); if (b.dataset.v === '0') toast('Skill removed', { run() { if (old) k.skills[id] = old; else delete k.skills[id]; save(); draw(true); } }); },
  // Students
  addSlot() { const n = $$('.slot').length, last = $$('.slot').pop(), day = last ? +$('.sd', last).value : 0; $('#slots').insertAdjacentHTML('beforeend', slotRow({ day: (day + 1) % 7 || 1, time: last ? $('.st', last).value : '15:30', mins: last ? +$('.sm', last).value : db.me.mins }, n + Date.now() % 1e6)); },
  dropSlot(b) { b.closest('.slot').remove(); },
  deleteKid(b) {
    const kid = kidById(b.dataset.id), recs = recsOf(kid), n = recs.filter((r) => r.st).length;
    ask({ title: `Delete ${esc(kid.name)}?`, text: `This removes their details, skills${n ? ` and ${n} ${n === 1 ? 'session' : 'sessions'}` : ''} from this phone. If they might come back, choose “Taking a break” instead.`, yes: 'Delete', danger: true, run() {
      db.kids = db.kids.filter((k) => k !== kid);
      for (const r of recs) delete db.recs[recKey(r.kid, r.date, r.time)];
      if (prac.kid === kid.id) prac.kid = '';
      save(); go('#students');
      toast(`${first(kid)} deleted`, { run() { db.kids.push(kid); for (const r of recs) db.recs[recKey(r.kid, r.date, r.time)] = r; save(); draw(); } });
    } });
  },
  // Practice
  band(b) { prac.band = +b.dataset.v; draw(true); },
  practiceFor(b) { prac.kid = b.dataset.id; prac.band = null; go('#practice'); },
  quickSheet(b) { prac.kid = b.dataset.kid; prac.band = null; go(`#sheet-${b.dataset.id}-${freshSeed()}`); },
  count(b) { prac.count = +b.dataset.v; draw(true); },
  answers() { prac.answers = !prac.answers; draw(true); },
  reseed(b) { go(`#sheet-${b.dataset.id}-${freshSeed()}`); },
  setHw(b) { const kid = kidById(prac.kid), r = kid && lastCame(kid); if (!r) return; const old = r.sheet; r.sheet = b.dataset.code; save(); draw(true); toast(`Added to ${first(kid)}’s notes for ${shortDate(r.date)}`, { run() { r.sheet = old; save(); draw(true); } }); },
  sendSheet(b) { const kid = kidById(prac.kid), id = P.parseCode(b.dataset.code).id; openDialog(`<h2>Send the questions</h2>${sendBox('sheet', `Practice${kid ? ` for ${first(kid)}` : ''}: ${lower(P.byId[id].name)}\nSheet ${b.dataset.code}\n\n${sheetText(b.dataset.code, prac.count)}`, kid?.phone)}<p><button class="text" data-act="close">Close</button></p>`); },
  sendWords() { const m = /^#words-(\d)-(\d+)/.exec(location.hash), kid = kidById(prac.kid); openDialog(`<h2>Send the words</h2>${sendBox('sheet', `Spelling words${kid ? ` for ${first(kid)}` : ''}\n\n${tenWords(+m[1], +m[2]).join('\n')}\n\nLook at the word, say it, cover it, write it, then check it.`, kid?.phone)}<p><button class="text" data-act="close">Close</button></p>`); },
  printSheet() {
    const c = P.parseCode(location.hash.slice(7)), s = P.byId[c.id], code = P.code(c.id, c.seed), items = P.sheet(c.id, c.seed, prac.count);
    printOut(`${printHead(s.name, code)}<ol class="sums">${items.map((x) => `<li><div>${x.svg || ''}${mathText(x.q)}</div></li>`).join('')}</ol><div class="next"><h1>Answers</h1><p>${esc(s.name)}, sheet ${code}</p><ol class="sums tight">${items.map((x) => `<li><div>${mathText(x.a)}</div></li>`).join('')}</ol></div>`);
  },
  printWords() { const m = /^#words-(\d)-(\d+)/.exec(location.hash); printOut(`${printHead('Look, cover, write, check')}<table><tr><th>Look and say</th><th>Cover and write</th><th>Check, write again</th><th>In a sentence</th></tr>${tenWords(+m[1], +m[2]).map((w) => `<tr><td>${esc(w)}</td><td></td><td></td><td></td></tr>`).join('')}</table>`); },
  printRead() { const p = C.READ.find((x) => '#read-' + x.id === location.hash); printOut(`${printHead(p.title)}<div class="story">${p.text.map((t) => `<p>${esc(t)}</p>`).join('')}</div><h2>Questions</h2><ol>${p.ask.map(([q], i) => `<li>${i + 1}. ${esc(q)}<div class="write"></div><div class="write"></div></li>`).join('')}</ol>`); },
  printReport() { printOut(`<div style="white-space:pre-wrap">${esc(message())}</div>`); },
  // On screen
  key(b) { pressKey(b.dataset.v); },
  giveUp() { Object.assign(run, { state: 'told', gaveUp: true }); draw(true); },
  showA() { run.state = 'shown'; draw(true); },
  mark(b) { markQ(b.dataset.v); draw(true); },
  nextQ() { markQ(false); draw(true); },
  again() { const h = run.hash, m = /^run-([a-z]+)-/.exec(h); run = null; if (m) go(`#run-${m[1]}-${freshSeed()}`); else draw(); },
  // Sending. These are real links, so the address is filled in just before the tap goes through.
  whatsapp(b) { b.href = `https://wa.me/${b.closest('[data-send]').dataset.phone}?text=${encodeURIComponent(message())}`; markSent(); return true; },
  sms(b) { const p = b.closest('[data-send]').dataset.phone; b.href = `sms:${p ? '+' + p : ''}?&body=${encodeURIComponent(message())}`; markSent(); return true; },
  async share() { try { await navigator.share({ text: message() }); markSent(); } catch (e) { if (e.name !== 'AbortError') toast('Could not open the other app. Try Copy.'); } },
  async copy() {
    try { await navigator.clipboard.writeText(message()); } catch (e) { const t = $('#msg'); t.focus(); t.select(); if (!document.execCommand('copy')) { toast('Press and hold the message to copy it'); return; } }
    markSent(); toast('Copied');
  },
  // More
  paidAll(b) { const l = owed().filter((r) => r.kid === b.dataset.id); for (const r of l) r.paid = true; save(); draw(true); toast('Marked as paid', { run() { for (const r of l) r.paid = false; save(); draw(true); } }); },
  addTerm() { const l = $$('.term'), n = l.length; $('#terms').insertAdjacentHTML('beforeend', termRow({ name: `Term ${(n % 4) + 1}`, from: '', to: '' }, n + Date.now() % 1e6)); },
  dropTerm(b) { b.closest('.term').remove(); },
  async backup() {
    const name = `tutor-daybook-backup-${today()}.txt`, text = JSON.stringify({ app: 'tutor-daybook', saved: today(), data: db }), file = new File([text], name, { type: 'text/plain' });
    const done = () => { db.savedAt = today(); save(true); draw(true); };
    if (APPLE || /Android/.test(navigator.userAgent)) {
      try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); done(); toast('Backup saved'); return; } } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    done(); toast('Backup saved to your downloads');
  },
  wipe() { ask({ title: 'Delete everything?', text: `This removes all ${db.kids.length} students and every session from this phone. It cannot be undone unless you have a backup.`, yes: 'Delete everything', danger: true, run() { db = blank(); try { localStorage.removeItem(BEFORE); } catch (e) { /* nothing to remove */ } save(true); go('#today'); draw(); } }); },
  sample() { db = sampleDb(); save(true); go('#today'); draw(); },
  clearSample() { db = blank(); prac.kid = ''; save(true); go('#today'); draw(); },
  async install() { if (!installPrompt) return; installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; draw(true); },
};

const forms = {
  welcome(f) { db.me.name = f.myname.value.trim(); db.ready = true; save(); navigator.storage?.persist?.(); go('#today'); draw(); },
  kid(f) {
    const old = kidById(f.dataset.id), fee = f.fee?.value;
    const k = { ...(old || { id: 'k' + newId(), since: today(), skills: {}, results: [], fee: '', away: false }), name: f.elements.name.value.trim(), year: +f.year.value, school: f.school.value.trim(), subjects: f.subjects.value.trim(), carer: f.carer.value.trim(), phone: f.phone.value.trim(), care: f.care.value.trim(), goal: f.goal.value.trim(), c: +f.c.value,
      slots: $$('.slot', f).map((s) => ({ day: +$('.sd', s).value, time: $('.st', s).value.slice(0, 5), mins: +$('.sm', s).value })).filter((s, i, l) => isTime(s.time) && l.findIndex((o) => o.day === s.day && o.time === s.time) === i) };
    if (!k.name) { f.elements.name.focus(); return; }
    if (db.me.charge) k.fee = fee === '' ? '' : Math.max(0, +fee || 0);
    if (old) k.away = $('#away').checked;
    if (old) db.kids[db.kids.indexOf(old)] = k; else db.kids.push(k);
    if (save()) toast(`${first(k)} saved`);
    go(`#student-${k.id}`);
  },
  visit(f) {
    const kid = kidById(f.vkid.value), date = f.vdate.value, time = f.vtime.value.slice(0, 5);
    if (!isDate(date) || !isTime(time)) return;
    const r = getRec(kid, date, time);
    if (r.st === 'off') r.st = '';
    save(); closeDialog(); go(date === today() ? '#today' : `#day-${date}`); draw(); toast(`${first(kid)} added on ${shortDate(date)}`);
  },
  move(f) {
    const a = here(), date = f.mdate.value, time = f.mtime.value.slice(0, 5);
    if (!isDate(date) || !isTime(time)) return;
    if (date === a.date && time === a.time) { toast('That is the same day and time'); return; }
    const r = getRec(a.kid, date, time);
    if (r.st === 'off') r.st = '';
    save(); go(date === today() ? '#today' : `#day-${date}`); toast(`Moved to ${shortDate(date)}, ${niceTime(time)}`);
  },
  ownSkill(f) { const name = f.own.value.trim(); if (!name) return; const s = { id: 'x' + newId(), name }; db.custom.push(s); const then = picker.then; closeDialog(); then(s.id); },
  code(f) { const c = P.parseCode(f.code.value); if (!c) { toast('No sheet has that number. It looks like TA-482.'); return; } prac.answers = true; go(`#sheet-${c.id}-${c.seed}`); },
  me(f) { Object.assign(db.me, { name: f.myname.value.trim(), mins: +f.mins.value, greet: f.greet.value.trim(), bye: f.bye.value.trim(), charge: f.charge.checked, fee: Math.max(0, +f.fee.value || 0), holidays: f.holidays.checked }); if (save()) toast('Saved'); draw(true); },
  terms(f) {
    const l = $$('.term', f).map((t) => ({ name: $('.tn', t).value, from: $('.tf', t).value, to: $('.tt', t).value }));
    if (l.some((t) => t.from > t.to)) { toast('A term ends before it starts. Check the dates.'); return; }
    db.terms = l.sort((a, b) => (a.from < b.from ? -1 : 1));
    if (save()) toast('Term dates saved'); draw(true);
  },
};

async function restoreFrom(file) {
  let data = null;
  try { const x = JSON.parse(await file.text()); data = tidy(x.data || x); } catch (e) { /* not one of ours */ }
  if (!data) { toast('That file is not a Tutor Daybook backup'); return; }
  const n = (d) => `${d.kids.length} ${d.kids.length === 1 ? 'student' : 'students'} and ${Object.values(d.recs).filter((r) => r.st).length} sessions`;
  ask({ title: 'Restore this backup?', text: `The file has ${n(data)}. It will replace what is on this phone now: ${n(db)}.`, yes: 'Restore', run() {
    const old = db;
    try { localStorage.setItem(BEFORE, JSON.stringify(old)); } catch (e) { /* the undo button still works */ }
    db = data; db.ready = true; save(true); go('#today'); draw();
    toast('Backup restored', { run() { db = old; save(true); draw(); } });
  } });
}

// ---- Listening ------------------------------------------------------------------------
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  if (actions[b.dataset.act]?.(b) !== true && b.tagName === 'A') e.preventDefault();
});
document.addEventListener('submit', (e) => { e.preventDefault(); forms[e.target.dataset.form]?.(e.target); });
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.rec && t.type !== 'checkbox') { const a = here(); if (a) { getRec(a.kid, a.date, a.time)[t.dataset.rec] = t.dataset.rec === 'fee' ? Math.max(0, +t.value || 0) : t.value; save(); } }
  if (t.id === 'find') for (const x of $$('.xbook')) x.hidden = !x.dataset.name.includes(t.value.trim().toLowerCase());
  if (t.id === 'skillFind') { picker.find = t.value; $('#skillList').innerHTML = pickerList(); }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'paid' && t.dataset.rec) { const a = here(); getRec(a.kid, a.date, a.time).paid = t.checked; save(); }
  if (t.id === 'charge') $('#feeBox').hidden = !t.checked;
  if (t.id === 'who') { prac.kid = t.value; prac.band = null; draw(true); }
  if (t.id === 'restore' && t.files[0]) { restoreFrom(t.files[0]); t.value = ''; }
  if (t.id === 'withSheet') {
    const a = parseKey(location.hash.replace(/^#message-/, '')), code = db.recs[recKey(a.kid.id, a.date, a.time)].sheet, add = `\n\nSheet ${code}\n${sheetText(code)}`, m = $('#msg');
    m.value = t.checked ? m.value + add : m.value.replace(add, '');
  }
});
document.addEventListener('keydown', (e) => {
  if (!run || e.ctrlKey || e.metaKey || e.altKey || !run.items[run.i]) return;
  const k = { Enter: 'ok', Backspace: 'del', '-': '−' }[e.key] || (/^[\d.:]$/.test(e.key) ? e.key : null);
  if (!k || (k === 'ok' && run.state === 'told') || !['num', 'time'].includes(run.items[run.i].kind)) return;
  if (k === 'ok' && e.target.closest('button,a') && !e.target.closest('.keys')) return;
  e.preventDefault(); pressKey(k);
});
addEventListener('hashchange', () => { closeDialog(); draw(); });
addEventListener('storage', (e) => { if (e.key === STORE && !document.activeElement?.closest('form,textarea')) { load(); draw(true); } });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; if (/^#more/.test(location.hash) || !db.ready) draw(true); });
// A phone left open overnight should wake up on the right day.
let drawnOn = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== drawnOn) { drawnOn = today(); if (/^#?(today)?$/.test(location.hash)) draw(); } });

// ---- Start -----------------------------------------------------------------------------
load();
if (PREVIEW) db = sampleDb();
draw();
if (!PREVIEW && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = (w) => w && w.addEventListener('statechange', () => {
      if (w.state === 'installed' && navigator.serviceWorker.controller) toast('A newer daybook is ready', { name: 'Update', run() { w.postMessage('go'); } });
    });
    offer(reg.installing);
    reg.addEventListener('updatefound', () => offer(reg.installing));
  }).catch(() => { /* still works online */ });
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
}
