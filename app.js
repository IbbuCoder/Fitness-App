// Level Up — personal fitness app. All data stays on this device.
'use strict';

/* ---------- helpers ---------- */
const KEY = 'levelup:v1';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

function dkey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); }
function daysBetween(a, b) { return Math.round((parseKey(b) - parseKey(a)) / 86400000); }
function prettyDate(k) { return parseKey(k).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }); }

/* ---------- state ---------- */
function defaults() {
  return {
    version: 1,
    created: dkey(),
    settings: { trainDays: [1, 3, 5], ramadan: false, remindTime: '17:00', rest: 60 },
    levels: { push: 0, legs: 0, pull: 0, core: 0, glutes: 0 },
    workouts: [], // {date, moves:{id:{level, sets:[n], easier, skipped, pain}}}
    days: {},     // date -> {checks:{}, plates:{}, water, moved, stretch, workout}
    checkins: [], // {date, heightIn, weight}
    badges: {},   // id -> date
    draft: null,  // in-progress workout
    lastBackup: null,
  };
}
function merge(d) {
  const def = defaults();
  return { ...def, ...d, settings: { ...def.settings, ...(d.settings || {}) }, levels: { ...def.levels, ...(d.levels || {}) } };
}
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return merge(JSON.parse(raw)); } catch (e) { /* fall through */ }
  return defaults();
}
let S = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('⚠️ Couldn’t save. Storage is blocked or full.'); }
}
function day(k = dkey()) {
  if (!S.days[k]) S.days[k] = { checks: {}, plates: {}, water: 0 };
  return S.days[k];
}

/* ---------- derived stats ---------- */
const isTrainDay = (k) => S.settings.trainDays.includes(parseKey(k).getDay());
const meals = () => (S.settings.ramadan ? MEALS_RAMADAN : MEALS_NORMAL);
const moveById = (id) => MOVES.find((m) => m.id === id);

function dayCounts(k) {
  const d = S.days[k];
  if (d && (d.workout || d.stretch || d.moved)) return true;
  // Ramadan: rest days don't break the streak
  return S.settings.ramadan && !isTrainDay(k) && k !== dkey() && k >= S.created;
}
function currentStreak() {
  let k = dkey();
  if (!dayCounts(k)) k = addDays(k, -1); // today isn't over yet
  let n = 0;
  while (dayCounts(k) && n < 3650) { n++; k = addDays(k, -1); }
  return n;
}
function bestStreak() {
  let best = 0, run = 0, k = S.created;
  const today = dkey();
  let guard = 0;
  while (k <= today && guard++ < 3650) {
    if (dayCounts(k)) { run++; best = Math.max(best, run); } else if (k !== today) run = 0;
    k = addDays(k, 1);
  }
  return Math.max(best, currentStreak());
}
function isFullPlate(plate) { return !!(plate && plate.p && plate.c && plate.v); }
function plateHasAny(plate) { return !!(plate && (plate.p || plate.c || plate.v || plate.f)); }
function foodStatus(k = dkey()) {
  const d = day(k);
  const ms = meals();
  const eaten = ms.filter((m) => plateHasAny(d.plates[m.id])).length;
  const mains = ms.filter((m) => m.main);
  const proteinAll = mains.every((m) => d.plates[m.id] && d.plates[m.id].p);
  const first = ms[0].id; // breakfast or suhoor
  return { breakfast: plateHasAny(d.plates[first]), eaten, total: ms.length, proteinAll, water: d.water || 0 };
}
function lastEntry(moveId, level) {
  for (let i = S.workouts.length - 1; i >= 0; i--) {
    const m = S.workouts[i].moves[moveId];
    if (m && !m.skipped && m.level === level && m.sets.some((v) => v > 0)) return { date: S.workouts[i].date, sets: m.sets };
  }
  return null;
}
function records() {
  const out = {};
  for (const w of S.workouts) {
    for (const [id, m] of Object.entries(w.moves)) {
      if (m.skipped) continue;
      const best = Math.max(0, ...m.sets);
      if (!best) continue;
      const r = out[id];
      if (!r || m.level > r.level || (m.level === r.level && best > r.value)) out[id] = { level: m.level, value: best, date: w.date };
    }
  }
  return out;
}
function fmtVal(lvl, v) { return lvl.type === 'time' ? `${v} sec` : `${v} reps`; }

/* ---------- badges ---------- */
const BADGES = [
  { id: 'first', icon: '🎯', name: 'First workout', test: () => S.workouts.length >= 1 },
  { id: 'w10', icon: '🔟', name: '10 workouts', test: () => S.workouts.length >= 10 },
  { id: 'w25', icon: '🏋️', name: '25 workouts', test: () => S.workouts.length >= 25 },
  { id: 'w50', icon: '🦍', name: '50 workouts', test: () => S.workouts.length >= 50 },
  { id: 's7', icon: '🔥', name: '7-day streak', test: () => bestStreak() >= 7 },
  { id: 's30', icon: '☄️', name: '30-day streak', test: () => bestStreak() >= 30 },
  { id: 'lvl', icon: '⬆️', name: 'First level up', test: () => Object.values(S.levels).some((l) => l > 0) },
  { id: 'pushup', icon: '💪', name: 'First full push-up', test: () => S.levels.push >= 3 },
  { id: 'plank30', icon: '🧱', name: '30-sec plank', test: () => S.workouts.some((w) => w.moves.core && w.moves.core.level >= 1 && Math.max(0, ...w.moves.core.sets) >= 30) },
  { id: 'allL3', icon: '👑', name: 'Level 3 in every move', test: () => Object.values(S.levels).every((l) => l >= 2) },
  { id: 'bfast30', icon: '🍳', name: '30 breakfasts', test: () => countDays((d) => plateHasAny(d.plates.breakfast) || plateHasAny(d.plates.suhoor)) >= 30 },
  { id: 'plates20', icon: '🍛', name: '20 full plates', test: () => Object.values(S.days).reduce((n, d) => n + Object.values(d.plates || {}).filter(isFullPlate).length, 0) >= 20 },
  { id: 'water7', icon: '💧', name: 'Hydrated: 8 glasses on 7 days', test: () => countDays((d) => (d.water || 0) >= 8) >= 7 },
  { id: 'glow7', icon: '✨', name: 'Glow up: full checklist 7 days', test: () => countDays((d) => GLOW.every((g) => d.checks && d.checks[g.id])) >= 7 },
  { id: 'checkin', icon: '📏', name: 'First check-in', test: () => S.checkins.length >= 1 },
  { id: 'backup', icon: '💾', name: 'Backup boss', test: () => !!S.lastBackup },
];
function countDays(fn) { return Object.values(S.days).filter(fn).length; }
function checkBadges(quiet = false) {
  const fresh = [];
  for (const b of BADGES) {
    if (!S.badges[b.id] && b.test()) { S.badges[b.id] = dkey(); fresh.push(b); }
  }
  if (fresh.length) {
    save();
    if (!quiet) toast(fresh.map((b) => `${b.icon} Badge unlocked: ${b.name}`).join(' · '));
  }
  return fresh;
}

/* ---------- UI shell ---------- */
let tab = 'today';
try { tab = sessionStorage.getItem('tab') || 'today'; } catch (e) { /* ignore */ }
let foodFilter = null;

function setTab(t) {
  tab = t;
  try { sessionStorage.setItem('tab', t); } catch (e) { /* ignore */ }
  render();
  window.scrollTo(0, 0);
}
function render() {
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  const v = { today: viewToday, workout: viewWorkout, food: viewFood, progress: viewProgress }[tab] || viewToday;
  $('#view').innerHTML = v();
}
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
function openModal(html) { $('#modal').innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; $('#modal').classList.add('open'); }
function closeModal() { $('#modal').classList.remove('open'); $('#modal').innerHTML = ''; }

/* ---------- TODAY ---------- */
function viewToday() {
  const k = dkey();
  const d = day(k);
  const train = isTrainDay(k);
  const fs = foodStatus(k);
  const streak = currentStreak();
  const tip = TIPS[daysBetween('2024-01-01', k) % TIPS.length];
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const banners = [];

  if (!standalone && /iphone|ipad|ipod/i.test(navigator.userAgent)) {
    banners.push(`<div class="banner">📲 Install: tap <b>Share</b> → <b>Add to Home Screen</b></div>`);
  }
  const lastCheck = S.checkins[S.checkins.length - 1];
  if (!lastCheck || daysBetween(lastCheck.date, k) >= 30) {
    banners.push(`<button class="banner" data-a="tab" data-tab="progress">📏 Time for your monthly height & weight check-in →</button>`);
  }
  const backupDue = S.lastBackup ? daysBetween(S.lastBackup, k) >= 30 : daysBetween(S.created, k) >= 7;
  if (backupDue) banners.push(`<button class="banner" data-a="backup">💾 Back up your progress so you don’t lose it →</button>`);

  let task;
  if (d.workout) {
    task = `<div class="card done"><div class="row"><div><div class="label">Today</div><h2>Workout done ✅</h2><p class="muted">Eat a good meal and get some sleep. That’s when you grow.</p></div></div></div>`;
  } else if (train) {
    task = `<div class="card hero"><div class="label">Today · strength day</div><h2>${S.draft ? 'Workout in progress' : 'Workout time 💪'}</h2>
      <p class="muted">5 moves · about 20–25 min${S.settings.ramadan ? ' · best after iftar' : ''}</p>
      <button class="btn primary big" data-a="tab" data-tab="workout">${S.draft ? 'Continue workout' : 'Start workout'}</button></div>`;
  } else {
    task = `<div class="card"><div class="label">Today · rest day</div><h2>Recover & move</h2>
      <p class="muted">Rest days are when muscles grow. Do one thing to keep your streak.</p>
      <div class="btn-row">
        <button class="btn ${d.stretch ? 'on' : ''}" data-a="stretch">🧘 ${d.stretch ? 'Stretched ✓' : '5-min stretch'}</button>
        <button class="btn ${d.moved ? 'on' : ''}" data-a="moved">🏃 ${d.moved ? 'Moved today ✓' : 'I moved today'}</button>
      </div></div>`;
  }

  const check = (on, label, a) => `<button class="check ${on ? 'on' : ''}" ${a ? `data-a="${a}"` : 'data-a="tab" data-tab="food"'}><span class="box">${on ? '✓' : ''}</span>${label}</button>`;

  return `
  <header class="top">
    <div><div class="muted small">${esc(prettyDate(k))}</div><h1>Level Up</h1></div>
    <div class="top-right">
      <div class="streak" title="Day streak">🔥 <b>${streak}</b></div>
      <button class="icon-btn" data-a="settings" aria-label="Settings">⚙️</button>
    </div>
  </header>
  ${banners.join('')}
  ${task}
  <div class="card">
    <div class="label">Grow habits</div>
    ${check(fs.breakfast, S.settings.ramadan ? 'Ate suhoor' : 'Ate breakfast')}
    ${check(fs.eaten >= fs.total, `Meals + snacks (${fs.eaten}/${fs.total})`)}
    ${check(fs.proteinAll, 'Protein in every main meal')}
    <div class="check-water">
      <span>💧 Water <b>${fs.water}/8</b></span>
      <div><button class="btn sm" data-a="water" data-n="-1" aria-label="Less water">−</button><button class="btn sm primary" data-a="water" data-n="1" aria-label="More water">+ glass</button></div>
    </div>
    ${check(d.checks.sleep, 'Slept 8–10 hours', 'toggle" data-id="sleep')}
  </div>
  <div class="card">
    <div class="label">Glow up</div>
    ${GLOW.map((g) => check(d.checks[g.id], `${g.icon} ${g.name}`, `toggle" data-id="${g.id}`)).join('')}
  </div>
  <div class="card tip"><div class="label">Tip</div><p>${esc(tip)}</p></div>`;
}

/* ---------- WORKOUT ---------- */
function newDraft() {
  const moves = {};
  for (const m of MOVES) {
    const level = S.levels[m.id];
    const lvl = m.levels[level];
    const last = lastEntry(m.id, level);
    moves[m.id] = {
      level, easier: false, skipped: false, pain: false,
      sets: Array.from({ length: SETS }, (_, i) => ({ v: last && last.sets[i] ? last.sets[i] : lvl.min, done: false })),
    };
  }
  return { date: dkey(), step: 'warmup', warm: WARMUP.map(() => false), moves };
}

function viewWorkout() {
  const k = dkey();
  if (S.draft && S.draft.date !== k) S.draft = null; // stale draft from another day
  if (!S.draft) return workoutOverview();
  if (S.draft.step === 'warmup') return workoutWarmup();
  return workoutMoves();
}

function workoutOverview() {
  const k = dkey();
  const d = day(k);
  const train = isTrainDay(k);
  const days = S.settings.trainDays.map((n) => DAY_NAMES[n]).join(' / ');
  return `
  <header class="top"><div><div class="muted small">Training days: ${days}</div><h1>Workout</h1></div></header>
  ${d.workout ? `<div class="card done"><h2>Done for today ✅</h2><p class="muted">Come back on your next training day. Rest is part of the plan.</p></div>` : ''}
  ${!train && !d.workout ? `<div class="banner">😴 Today is a rest day. You can still train, but resting helps you grow.</div>` : ''}
  ${S.settings.ramadan ? `<div class="banner">🌙 Ramadan mode: train after iftar and go lighter. 2 sets is fine. Sip water between sets.</div>` : ''}
  <div class="card">
    <div class="label">Your moves</div>
    ${MOVES.map((m) => {
      const l = S.levels[m.id];
      const lvl = m.levels[l];
      return `<div class="move-line"><span class="move-icon">${m.icon}</span><div class="grow"><b>${esc(lvl.name)}</b><div class="muted small">${m.name} · Level ${l + 1}/${m.levels.length} · ${SETS} × ${lvl.min}–${lvl.max}${lvl.type === 'time' ? ' sec' : ''}</div></div></div>`;
    }).join('')}
    ${d.workout ? '' : `<button class="btn primary big" data-a="startWorkout">Start with warm-up</button>`}
  </div>
  <p class="muted small center">Hit the top of the range on all ${SETS} sets → next level unlocks.</p>`;
}

function workoutWarmup() {
  const w = S.draft.warm;
  return `
  <header class="top"><div><div class="muted small">Step 1 of 2 · about 3 min</div><h1>Warm-up 🔥</h1></div>
    <button class="icon-btn" data-a="cancelWorkout" aria-label="Cancel workout">✕</button></header>
  <div class="card">
    <p class="muted">Warming up helps prevent injuries. Tick them off as you go.</p>
    ${WARMUP.map((t, i) => `<button class="check ${w[i] ? 'on' : ''}" data-a="warm" data-i="${i}"><span class="box">${w[i] ? '✓' : ''}</span>${esc(t)}</button>`).join('')}
  </div>
  <button class="btn primary big" data-a="toMoves">${w.every(Boolean) ? 'Warm-up done → Start moves' : 'Start moves'}</button>`;
}

function workoutMoves() {
  const dr = S.draft;
  const logged = MOVES.filter((m) => !dr.moves[m.id].skipped && dr.moves[m.id].sets.some((s) => s.done)).length;
  return `
  <header class="top"><div><div class="muted small">Step 2 of 2 · ${logged}/${MOVES.length} moves logged</div><h1>Workout</h1></div>
    <button class="icon-btn" data-a="cancelWorkout" aria-label="Cancel workout">✕</button></header>
  ${S.settings.ramadan ? `<div class="banner">🌙 Go lighter during Ramadan. 2 sets is fine.</div>` : ''}
  ${MOVES.map(moveCard).join('')}
  <button class="btn primary big" data-a="finishWorkout">Finish workout ✅</button>
  <div class="spacer"></div>`;
}

function moveCard(m) {
  const dm = S.draft.moves[m.id];
  const lvl = m.levels[dm.level];
  if (dm.skipped) {
    return `<div class="card move skipped"><div class="row"><span class="move-icon">${m.icon}</span><div class="grow"><b>${esc(lvl.name)}</b><div class="muted small">Skipped today${dm.pain ? ' (pain)' : ''}</div></div>
      <button class="btn sm" data-a="unskip" data-m="${m.id}">Undo</button></div></div>`;
  }
  const last = lastEntry(m.id, dm.level);
  const unit = lvl.type === 'time' ? 'sec' : 'reps';
  const step = lvl.type === 'time' ? 5 : 1;
  return `<div class="card move" id="move-${m.id}">
    <div class="row"><span class="move-icon">${m.icon}</span>
      <div class="grow"><b>${esc(lvl.name)}</b><div class="muted small">Level ${dm.level + 1}${dm.easier ? ' (easier today)' : ''} · target ${SETS} × ${lvl.min}–${lvl.max} ${unit}</div></div>
    </div>
    <details class="tip-box"><summary>How to do it</summary><p>${esc(lvl.tip)}</p></details>
    <div class="muted small last">${last ? `Last time: ${last.sets.join(' / ')} ${unit}. Try to beat it!` : 'First time at this level. Find your starting number.'}</div>
    ${dm.sets.map((s, i) => `
      <div class="set ${s.done ? 'done' : ''}">
        <span class="set-n">Set ${i + 1}</span>
        <div class="stepper">
          <button data-a="adj" data-m="${m.id}" data-i="${i}" data-n="${-step}" aria-label="Less">−</button>
          <span class="val">${s.v}<small>${unit}</small></span>
          <button data-a="adj" data-m="${m.id}" data-i="${i}" data-n="${step}" aria-label="More">+</button>
        </div>
        ${lvl.type === 'time' ? `<button class="btn sm" data-a="hold" data-m="${m.id}" data-i="${i}" aria-label="Hold timer">⏱</button>` : ''}
        <button class="btn sm ${s.done ? 'on' : 'primary'}" data-a="setDone" data-m="${m.id}" data-i="${i}">${s.done ? '✓' : 'Done'}</button>
      </div>`).join('')}
    <button class="link danger" data-a="pain" data-m="${m.id}">⚠️ Sharp pain?</button>
  </div>`;
}

function finishWorkout() {
  const dr = S.draft;
  const any = MOVES.some((m) => !dr.moves[m.id].skipped && dr.moves[m.id].sets.some((s) => s.done));
  if (!any) { toast('Log at least one set first (tap Done)'); return; }
  const entry = { date: dr.date, moves: {} };
  const ups = [];
  for (const m of MOVES) {
    const dm = dr.moves[m.id];
    const sets = dm.sets.map((s) => (s.done ? s.v : 0));
    entry.moves[m.id] = { level: dm.level, sets, easier: dm.easier, skipped: dm.skipped || sets.every((v) => !v), pain: dm.pain };
    const lvl = m.levels[dm.level];
    const cur = S.levels[m.id];
    if (!dm.easier && !dm.skipped && dm.level === cur && sets.every((v) => v >= lvl.max) && cur < m.levels.length - 1) {
      S.levels[m.id] = cur + 1;
      ups.push({ m, from: lvl, to: m.levels[cur + 1] });
    }
  }
  S.workouts.push(entry);
  day(dr.date).workout = true;
  S.draft = null;
  stopRest(); stopHold();
  save();
  const fresh = checkBadges(true); // shown in the popup instead
  setTab('today');
  const post = FOOD_IDEAS.post.map((f) => f[0]).join(', ');
  openModal(`
    <h2>Workout done! 🎉</h2>
    ${ups.length ? `<div class="levelups">${ups.map((u) => `<div class="levelup">⬆️ <b>${u.m.name}</b>: ${esc(u.from.name)} → <b>${esc(u.to.name)}</b></div>`).join('')}</div>` : '<p class="muted">Every rep counts. Beat these numbers next time.</p>'}
    ${fresh.length ? `<p>${fresh.map((b) => `${b.icon} ${esc(b.name)}`).join('<br>')}</p>` : ''}
    <p><b>Eat something in the next ~2 hours:</b> ${esc(post)}.</p>
    <button class="btn primary big" data-a="close">Nice</button>`);
}

/* rest timer + hold timer */
let restEnd = 0, restTick = null;
function startRest() {
  restEnd = Date.now() + S.settings.rest * 1000;
  $('#rest').classList.add('show');
  clearInterval(restTick);
  restTick = setInterval(updateRest, 250);
  updateRest();
}
function updateRest() {
  const left = Math.max(0, Math.ceil((restEnd - Date.now()) / 1000));
  $('#rest-time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (left <= 0) { stopRest(); alertDone('Rest over 💪', 'Time for your next set.'); }
}
function stopRest() { clearInterval(restTick); restTick = null; $('#rest').classList.remove('show'); }
function stopHold() { if (hold) clearInterval(hold.tick); hold = null; $('#holdbar').classList.remove('show'); }

let hold = null; // {m, i, start, tick}
function toggleHold(mId, i) {
  if (hold) {
    const secs = Math.round((Date.now() - hold.start) / 1000);
    clearInterval(hold.tick);
    const same = hold.m === mId && hold.i === i;
    const s = S.draft.moves[hold.m].sets[hold.i];
    s.v = secs; save();
    hold = null;
    $('#holdbar').classList.remove('show');
    render();
    if (same) return;
  }
  hold = { m: mId, i, start: Date.now() };
  $('#holdbar').classList.add('show');
  const upd = () => { $('#hold-time').textContent = `${Math.floor((Date.now() - hold.start) / 1000)} sec`; };
  upd();
  hold.tick = setInterval(upd, 200);
  unlockAudio();
}

/* sound + notifications */
let audioCtx = null;
function unlockAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { /* no audio */ }
}
function beep() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  [0, 0.25, 0.5].forEach((dt) => {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
    g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(0.3, t + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.18);
    o.start(t + dt); o.stop(t + dt + 0.2);
  });
}
async function notify(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  try {
    const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
    if (reg) await reg.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'levelup' });
    else new Notification(title, { body });
    return true;
  } catch (e) { return false; }
}
function alertDone(title, body) {
  beep();
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  if (document.hidden) notify(title, body); else toast(`⏰ ${title}`);
}

/* ---------- FOOD ---------- */
function viewFood() {
  const k = dkey();
  const d = day(k);
  const ms = meals();
  const filters = S.settings.ramadan
    ? [['suhoor', 'Suhoor'], ['iftar', 'Iftar'], ['snacks', 'Snacks']]
    : [['breakfast', 'Breakfast'], ['meals', 'Meals'], ['snacks', 'Snacks'], ['post', 'After workout']];
  if (!foodFilter || !filters.some((f) => f[0] === foodFilter)) foodFilter = filters[0][0];
  const full = ms.filter((m) => isFullPlate(d.plates[m.id])).length;

  return `
  <header class="top"><div><div class="muted small">${S.settings.ramadan ? '🌙 Ramadan mode' : 'No calorie counting, just eat well'}</div><h1>Food</h1></div>
    <div class="streak">🍛 <b>${full}</b></div></header>
  <div class="card">
    <div class="label">Plate builder</div>
    <p class="muted small">Tap what’s on your plate. Protein + carbs + fruit/veg = ✅ full plate.</p>
    ${ms.map((m) => {
      const p = d.plates[m.id] || {};
      return `<div class="meal ${isFullPlate(p) ? 'full' : ''}">
        <div class="meal-name">${m.name} ${isFullPlate(p) ? '✅' : ''}</div>
        <div class="chips">${PLATE_PARTS.map((pp) => `<button class="chip ${p[pp.id] ? 'on' : ''}" data-a="plate" data-meal="${m.id}" data-part="${pp.id}">${pp.icon} ${pp.name}</button>`).join('')}</div>
      </div>`;
    }).join('')}
  </div>
  <div class="card">
    <div class="label">Water ${S.settings.ramadan ? '(between iftar & suhoor)' : ''}</div>
    <div class="glasses">${Array.from({ length: 8 }, (_, i) => `<button class="glass ${i < (d.water || 0) ? 'on' : ''}" data-a="glass" data-i="${i}" aria-label="Glass ${i + 1}">💧</button>`).join('')}</div>
    <div class="muted small center">${d.water || 0} of 8 glasses${(d.water || 0) > 8 ? ` (+${d.water - 8} extra)` : ''}</div>
  </div>
  <div class="card">
    <div class="label">Ideas</div>
    <div class="seg">${filters.map(([id, n]) => `<button class="${foodFilter === id ? 'on' : ''}" data-a="foodFilter" data-f="${id}">${n}</button>`).join('')}</div>
    <ul class="ideas">${FOOD_IDEAS[foodFilter].map(([n, t]) => `<li><span>${esc(n)}</span><span class="tag tag-${t.replace(/\s/g, '')}">${esc(t)}</span></li>`).join('')}</ul>
  </div>
  <div class="card">
    <div class="label">Protein foods (one every meal)</div>
    <div class="chips static">${PROTEIN_FOODS.map((f) => `<span class="chip">${esc(f)}</span>`).join('')}</div>
  </div>`;
}

/* ---------- PROGRESS ---------- */
function viewProgress() {
  const rec = records();
  const cur = currentStreak(), best = bestStreak();
  const last = S.checkins[S.checkins.length - 1];
  return `
  <header class="top"><div><div class="muted small">You vs. last week’s you</div><h1>Progress</h1></div></header>
  <div class="stats">
    <div class="stat"><b>${cur}</b><span>day streak</span></div>
    <div class="stat"><b>${best}</b><span>best streak</span></div>
    <div class="stat"><b>${S.workouts.length}</b><span>workouts</span></div>
  </div>
  <div class="card">
    <div class="label">Levels</div>
    ${MOVES.map((m) => {
      const l = S.levels[m.id];
      return `<div class="lvl"><div class="row"><span>${m.icon} <b>${m.name}</b></span><span class="muted small">Level ${l + 1}/${m.levels.length}</span></div>
        <div class="bar"><i style="width:${((l + 1) / m.levels.length) * 100}%"></i></div>
        <div class="muted small">${esc(m.levels[l].name)}${l < m.levels.length - 1 ? ` → next: ${esc(m.levels[l + 1].name)}` : ' · max level 👑'}</div></div>`;
    }).join('')}
  </div>
  <div class="card">
    <div class="label">Personal records</div>
    ${Object.keys(rec).length ? MOVES.filter((m) => rec[m.id]).map((m) => {
      const r = rec[m.id]; const lvl = m.levels[r.level];
      return `<div class="row rec"><span>${m.icon} ${esc(lvl.name)}</span><b>${fmtVal(lvl, r.value)}</b></div>`;
    }).join('') : '<p class="muted">Finish your first workout to set your records.</p>'}
  </div>
  <div class="card">
    <div class="label">Monthly check-in</div>
    <p class="muted small">Once a month, not daily. Daily numbers jump around and mean nothing.</p>
    <div class="form">
      <label>Height<div class="inline"><input id="ci-ft" type="number" inputmode="numeric" min="3" max="8" placeholder="ft" value="${last ? Math.floor(last.heightIn / 12) : ''}"><input id="ci-in" type="number" inputmode="decimal" min="0" max="11.9" step="0.5" placeholder="in" value="${last ? +(last.heightIn % 12).toFixed(1) : ''}"></div></label>
      <label>Weight (lbs)<input id="ci-w" type="number" inputmode="decimal" min="40" max="400" step="0.5" placeholder="lbs" value=""></label>
      <button class="btn primary" data-a="checkin">Save check-in</button>
    </div>
    ${S.checkins.length ? `
      ${S.checkins.length >= 2 ? `<div class="charts">${chart(S.checkins.map((c) => c.heightIn), 'Height', (v) => `${Math.floor(v / 12)}'${+(v % 12).toFixed(1)}"`)}${chart(S.checkins.map((c) => c.weight), 'Weight', (v) => `${v} lbs`)}</div>` : ''}
      <ul class="history">${S.checkins.slice().reverse().map((c, i) => `<li><span>${esc(parseKey(c.date).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }))}</span><span>${Math.floor(c.heightIn / 12)}'${+(c.heightIn % 12).toFixed(1)}" · ${c.weight} lbs</span><button class="link danger" data-a="delCheckin" data-i="${S.checkins.length - 1 - i}" aria-label="Delete">✕</button></li>`).join('')}</ul>` : ''}
  </div>
  <div class="card">
    <div class="label">Badges (${Object.keys(S.badges).length}/${BADGES.length})</div>
    <div class="badges">${BADGES.map((b) => `<div class="badge ${S.badges[b.id] ? 'got' : ''}"><span>${b.icon}</span><small>${esc(b.name)}</small></div>`).join('')}</div>
  </div>`;
}

function chart(vals, label, fmt) {
  const w = 300, h = 90, pad = 10;
  const min = Math.min(...vals), max = Math.max(...vals);
  const range = max - min || 1;
  const pts = vals.map((v, i) => [pad + (i * (w - 2 * pad)) / Math.max(1, vals.length - 1), h - pad - ((v - min) / range) * (h - 2 * pad)]);
  return `<div class="chart"><div class="row small"><span class="muted">${label}</span><b>${fmt(vals[vals.length - 1])}</b></div>
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${label} over time">
      <polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      ${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="var(--accent)"/>`).join('')}
    </svg></div>`;
}

/* ---------- SETTINGS ---------- */
function openSettings() {
  const st = S.settings;
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  openModal(`
    <div class="row"><h2>Settings</h2><button class="icon-btn" data-a="close" aria-label="Close">✕</button></div>
    <div class="label">Training days</div>
    <div class="chips">${[1, 2, 3, 4, 5, 6, 0].map((n) => `<button class="chip ${st.trainDays.includes(n) ? 'on' : ''}" data-a="trainDay" data-n="${n}">${DAY_NAMES[n]}</button>`).join('')}</div>
    <p class="muted small">3 days is the sweet spot. Leave a rest day in between if you can.</p>

    <div class="label">Rest between sets</div>
    <div class="seg">${[45, 60, 90].map((n) => `<button class="${st.rest === n ? 'on' : ''}" data-a="rest" data-n="${n}">${n} sec</button>`).join('')}</div>

    <div class="label">Ramadan mode</div>
    <button class="toggle ${st.ramadan ? 'on' : ''}" data-a="ramadan"><span></span>${st.ramadan ? 'On: suhoor/iftar meals, lighter workouts, rest days keep your streak' : 'Off'}</button>

    <div class="label">Notifications</div>
    <p class="muted small">${perm === 'granted' ? '✅ On. The rest timer will alert you.' : perm === 'denied' ? '❌ Blocked. Turn them on in iPhone Settings → Notifications → Level Up.' : perm === 'unsupported' ? 'Add the app to your Home Screen first, then open it from there to turn on notifications.' : 'Get an alert when your rest timer ends.'}</p>
    <div class="btn-row">
      ${perm === 'default' ? '<button class="btn primary" data-a="enableNotif">Turn on notifications</button>' : ''}
      ${perm === 'granted' ? '<button class="btn" data-a="testNotif">Send test</button>' : ''}
    </div>

    <div class="label">Daily reminders</div>
    <p class="muted small">Websites can’t send reminders while closed, so this adds them to your iPhone Calendar, which notifies you.</p>
    <div class="inline"><label class="grow">Workout reminder time<input id="remind-time" type="time" value="${esc(st.remindTime)}"></label></div>
    <div class="btn-row"><button class="btn primary" data-a="ics">📅 Add reminders to Calendar</button></div>
    <details class="tip-box"><summary>Other way: iPhone Shortcuts</summary><p>Shortcuts app → Automation → New → Time of Day → pick your time and days → Run Immediately → add “Show Notification” with “Time to train 💪”. Add a second action, “Open URLs”, with this app’s link if you like.</p></details>

    <div class="label">Backup</div>
    <p class="muted small">Your data only lives on this phone. Clearing Safari data deletes it. Last backup: ${S.lastBackup ? esc(prettyDate(S.lastBackup)) : 'never'}.</p>
    <div class="btn-row">
      <button class="btn primary" data-a="backup">💾 Back up now</button>
      <label class="btn">📂 Restore<input type="file" id="restore" accept="application/json,.json" hidden></label>
    </div>

    <div class="label">About</div>
    <p class="muted small">Dynamic Island / Live Activities only work in native iPhone apps, so a website can’t use them. Everything stays on this device. No account, no tracking.</p>
    <button class="link danger" data-a="reset">Reset everything</button>
  `);
}

function buildICS() {
  const st = S.settings;
  const [hh, mm] = (st.remindTime || '17:00').split(':').map(Number);
  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date();
  // first upcoming training day
  let first = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 0; i < 7 && !st.trainDays.includes(first.getDay()); i++) first.setDate(first.getDate() + 1);
  const ds = (d, h, m) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(h)}${pad(m)}00`;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const ev = (uid, start, rrule, title, desc, mins) => [
    'BEGIN:VEVENT', `UID:${uid}@levelup.local`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, `DURATION:PT${mins}M`, rrule,
    `SUMMARY:${title}`, `DESCRIPTION:${desc}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Level Up//EN', 'CALSCALE:GREGORIAN'];
  if (st.trainDays.length) {
    lines.push(...ev('workout', ds(first, hh, mm), `RRULE:FREQ=WEEKLY;BYDAY=${st.trainDays.map((n) => ICS_DAYS[n]).join(',')}`,
      'Level Up: workout time 💪', 'Warm-up + 5 moves. About 20-25 min.', 30));
  }
  lines.push(...ev('habits', ds(today, 21, 0), 'RRULE:FREQ=DAILY', 'Level Up: daily check ✨',
    'Water\\, meals\\, glow up checklist. Then sleep 8-10 hrs.', 5));
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

async function shareOrDownload(filename, text, type) {
  const blob = new Blob([text], { type });
  const file = new File([blob], filename, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
}

async function doBackup() {
  const ok = await shareOrDownload(`level-up-backup-${dkey()}.json`, JSON.stringify({ ...S, draft: null }, null, 1), 'application/json');
  if (ok) { S.lastBackup = dkey(); save(); checkBadges(); toast('💾 Backup saved'); render(); if ($('#modal').classList.contains('open')) openSettings(); }
}

function restore(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || d.version !== 1 || !d.levels || !Array.isArray(d.workouts)) throw new Error('bad');
      if (!confirm('Replace everything on this phone with this backup?')) return;
      S = merge(d); save(); closeModal(); render(); toast('✅ Backup restored');
    } catch (e) { toast('❌ That doesn’t look like a Level Up backup'); }
  };
  r.readAsText(file);
}

/* ---------- actions ---------- */
const A = {
  tab: (el) => setTab(el.dataset.tab),
  close: () => closeModal(),
  settings: () => openSettings(),
  toggle: (el) => { const d = day(); d.checks[el.dataset.id] = !d.checks[el.dataset.id]; save(); checkBadges(); render(); },
  water: (el) => { const d = day(); d.water = Math.max(0, (d.water || 0) + Number(el.dataset.n)); save(); checkBadges(); render(); },
  glass: (el) => { const d = day(); const i = Number(el.dataset.i); d.water = (d.water || 0) === i + 1 ? i : i + 1; save(); checkBadges(); render(); },
  moved: () => { const d = day(); d.moved = !d.moved; save(); checkBadges(); render(); if (d.moved) toast('🔥 Streak kept!'); },
  stretch: () => {
    const d = day();
    if (d.stretch) { d.stretch = false; save(); render(); return; }
    openModal(`<h2>5-min stretch 🧘</h2><p class="muted">Slow and easy. Stretch gently, it shouldn’t hurt.</p>
      <ol class="stretch-list">${STRETCHES.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      <button class="btn primary big" data-a="stretchDone">Done ✓</button><button class="btn big" data-a="close">Later</button>`);
  },
  stretchDone: () => { day().stretch = true; save(); closeModal(); checkBadges(); render(); toast('🔥 Streak kept!'); },

  startWorkout: () => { S.draft = newDraft(); save(); unlockAudio(); render(); window.scrollTo(0, 0); },
  cancelWorkout: () => { if (confirm('Cancel this workout? Nothing will be saved.')) { S.draft = null; stopRest(); stopHold(); save(); render(); } },
  warm: (el) => { const i = Number(el.dataset.i); S.draft.warm[i] = !S.draft.warm[i]; save(); render(); },
  toMoves: () => { S.draft.step = 'moves'; save(); render(); window.scrollTo(0, 0); },
  adj: (el) => {
    const s = S.draft.moves[el.dataset.m].sets[Number(el.dataset.i)];
    s.v = Math.max(0, Math.min(600, s.v + Number(el.dataset.n))); save(); render();
  },
  setDone: (el) => {
    unlockAudio();
    const s = S.draft.moves[el.dataset.m].sets[Number(el.dataset.i)];
    s.done = !s.done; save(); render();
    if (s.done) startRest();
  },
  hold: (el) => toggleHold(el.dataset.m, Number(el.dataset.i)),
  holdStop: () => { if (hold) toggleHold(hold.m, hold.i); },
  pain: (el) => {
    const m = moveById(el.dataset.m); const dm = S.draft.moves[m.id];
    openModal(`<h2>⚠️ Sharp pain? Stop.</h2>
      <p>Muscle burn and next-day soreness are normal. <b>Sharp pain or joint pain is not.</b></p>
      <p class="muted">If it still hurts tomorrow or keeps coming back, tell a parent and get it checked.</p>
      ${dm.level > 0 ? `<button class="btn primary big" data-a="easier" data-m="${m.id}">Try the easier version today (${esc(m.levels[dm.level - 1].name)})</button>` : ''}
      <button class="btn big" data-a="skip" data-m="${m.id}">Skip this move today</button>
      <button class="btn big" data-a="close">It’s fine, just a burn</button>`);
  },
  easier: (el) => {
    const m = moveById(el.dataset.m); const dm = S.draft.moves[m.id];
    dm.level = Math.max(0, dm.level - 1); dm.easier = true; dm.pain = true;
    const lvl = m.levels[dm.level];
    dm.sets = dm.sets.map(() => ({ v: lvl.min, done: false }));
    save(); closeModal(); render();
  },
  skip: (el) => { const dm = S.draft.moves[el.dataset.m]; dm.skipped = true; dm.pain = true; save(); closeModal(); render(); },
  unskip: (el) => { S.draft.moves[el.dataset.m].skipped = false; save(); render(); },
  finishWorkout: () => finishWorkout(),
  restSkip: () => stopRest(),
  restAdd: () => { restEnd += 15000; updateRest(); },

  plate: (el) => {
    const d = day(); const p = d.plates[el.dataset.meal] || (d.plates[el.dataset.meal] = {});
    p[el.dataset.part] = !p[el.dataset.part]; save(); checkBadges(); render();
  },
  foodFilter: (el) => { foodFilter = el.dataset.f; render(); },

  checkin: () => {
    const ft = parseFloat($('#ci-ft').value), inch = parseFloat($('#ci-in').value || '0'), w = parseFloat($('#ci-w').value);
    if (!(ft >= 3 && ft <= 8) || !(inch >= 0 && inch < 12) || !(w >= 40 && w <= 400)) { toast('Enter your height (ft + in) and weight (lbs)'); return; }
    const entry = { date: dkey(), heightIn: Math.round((ft * 12 + inch) * 10) / 10, weight: Math.round(w * 10) / 10 };
    const last = S.checkins[S.checkins.length - 1];
    if (last && last.date.slice(0, 7) === entry.date.slice(0, 7)) S.checkins[S.checkins.length - 1] = entry; // one per month
    else S.checkins.push(entry);
    save(); checkBadges(); render(); toast('📏 Check-in saved. See you next month!');
  },
  delCheckin: (el) => { if (confirm('Delete this check-in?')) { S.checkins.splice(Number(el.dataset.i), 1); save(); render(); } },

  trainDay: (el) => {
    const n = Number(el.dataset.n); const td = S.settings.trainDays;
    S.settings.trainDays = td.includes(n) ? td.filter((x) => x !== n) : [...td, n].sort();
    save(); openSettings(); render();
  },
  rest: (el) => { S.settings.rest = Number(el.dataset.n); save(); openSettings(); },
  ramadan: () => { S.settings.ramadan = !S.settings.ramadan; save(); openSettings(); render(); },
  enableNotif: async () => {
    if (!('Notification' in window)) { toast('Add to Home Screen first, then open from there'); return; }
    const p = await Notification.requestPermission();
    if (p === 'granted') { toast('✅ Notifications on'); notify('Level Up', 'Notifications are working 💪'); }
    openSettings();
  },
  testNotif: async () => { const ok = await notify('Level Up', 'Test notification 💪'); if (!ok) toast('Couldn’t send. Check iPhone Settings.'); },
  ics: () => {
    const t = $('#remind-time'); if (t && t.value) { S.settings.remindTime = t.value; save(); }
    shareOrDownload('level-up-reminders.ics', buildICS(), 'text/calendar');
  },
  backup: () => doBackup(),
  reset: () => {
    if (!confirm('Delete ALL your progress on this phone? This cannot be undone.')) return;
    if (!confirm('Really sure? Back up first if you might want it.')) return;
    S = defaults(); save(); closeModal(); setTab('today'); toast('Reset done');
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (el && A[el.dataset.a]) { e.preventDefault(); A[el.dataset.a](el, e); return; }
  if (e.target.id === 'modal') closeModal();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'restore' && e.target.files[0]) restore(e.target.files[0]);
  if (e.target.id === 'remind-time') { S.settings.remindTime = e.target.value; save(); }
});
document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (restTick) updateRest(); render(); } });

/* ---------- boot ---------- */
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
day(); save(); checkBadges(); render();
