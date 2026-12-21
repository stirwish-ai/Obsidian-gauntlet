const STORAGE_KEY = 'obsidian_gauntlet_v2_state';
const RANKS = [
  { code: 'RG-E', min: 0 }, { code: 'RG-D', min: 500 },
  { code: 'RG-C', min: 1200 }, { code: 'RG-B', min: 2200 },
  { code: 'RG-A', min: 3600 }, { code: 'RG-S', min: 5500 },
  { code: 'RG-OBSIDIAN', min: 8000 }
];
const DEFAULT_STATE = {
  xp: 0, streak: 1, sessions: 0, level: 'Beginner', goal: 'Recomp',
  handle: '@velith', friends: ['@kuro_boxing', '@apex_calis'],
  lifts: [{ name: 'Leg Press', load: '3×17 @ 200kg' }],
  messages: [
    { from: '@kuro_boxing', text: 'Ready for round work today?' },
    { from: '@velith', text: 'Locking in my session now.' }
  ]
};

let state = loadState(), timerInterval = null, timerSec = 180, roundsDone = 0;

function loadState() {
  try { return { ...DEFAULT_STATE, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }; }
  catch { return { ...DEFAULT_STATE }; }
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); renderAll(); }
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(window._t); window._t = setTimeout(() => el.classList.remove('show'), 2000);
}
function getRankInfo(xp) {
  let current = RANKS[0], next = null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].min) { current = RANKS[i]; next = RANKS[i + 1] || null; }
  }
  return { current, next };
}
function awardXP(amount, reason) {
  state.xp += amount; state.sessions += 1; saveState(); showToast(`${reason} (+${amount} XP)`);
}
function openPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(`page-${pageId}`)?.classList.add('active');
  document.querySelectorAll('.chip[data-page]').forEach(c => c.classList.toggle('active', c.dataset.page === pageId));
  document.querySelectorAll('.nav-btn[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === pageId));
}
document.querySelectorAll('[data-page]').forEach(el => el.addEventListener('click', () => openPage(el.dataset.page)));

function renderCoach() {
  const { current, next } = getRankInfo(state.xp);
  document.getElementById('headerRank').textContent = `${current.code} · ${state.xp} XP`;
  document.getElementById('statXP').textContent = state.xp;
  document.getElementById('statStreak').textContent = `${state.streak}d`;
  document.getElementById('statSessions').textContent = state.sessions;
  if (next) {
    const pct = Math.min(100, Math.max(0, ((state.xp - current.min) / (next.min - current.min)) * 100));
    document.getElementById('xpBar').style.width = `${pct}%`;
    document.getElementById('xpNextText').textContent = `${state.xp} / ${next.min} XP to ${next.code}`;
  } else {
    document.getElementById('xpBar').style.width = '100%';
    document.getElementById('xpNextText').textContent = 'Max RG-OBSIDIAN tier reached';
  }
  const p = {
    Beginner: '3 rounds push/pull fundamentals, 15m footwork, mobility.',
    Intermediate: '4–5 rounds skill circuits, progressive compounds, tempo control.',
    Advanced: 'High-density circuits, weighted pulls, explosive sparring drills.',
    Expert: 'International peak blocks, contrast conditioning, strict recovery.'
  };
  document.getElementById('coachPrescription').innerHTML = `<div><strong>${state.level} · ${state.goal}</strong><div class="muted">${p[state.level]}</div></div>`;
}
function renderCalisthenics() {
  const tracks = [
    ['Foundation', 'Inclines, scapular pulls, 30s hollow holds'],
    ['Circuit Mastery', 'Knuckle, pike, decline wide, diamond, fingertip sets'],
    ['Pull & Hang', 'Towel pull-ups, dead hangs, archer rows'],
    ['Expert Skills', 'Muscle-up transitions, handstand push-up progressions']
  ];
  document.getElementById('calisthenicsList').innerHTML = tracks.map(([t, d]) => `<div class="list-item"><div><strong>${t}</strong><div class="muted">${d}</div></div><span class="rank-pill">Track</span></div>`).join('');
}
function renderMartial() {
  const drills = [
    ['Jab-Cross-Slip', '2 min stance & head movement'],
    ['Sprawl & Reset', 'Explosive hip defense + base recovery'],
    ['Pivot Angles', '45° lead-leg exits & counter timing']
  ];
  document.getElementById('martialDrills').innerHTML = drills.map(([t, d]) => `<div class="list-item"><div><strong>${t}</strong><div class="muted">${d}</div></div></div>`).join('');
}
function toggleTimer() {
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; document.getElementById('timerPhase').textContent = 'Paused'; return; }
  document.getElementById('timerPhase').textContent = 'Active Round';
  timerInterval = setInterval(() => {
    timerSec -= 1;
    if (timerSec <= 0) { roundsDone += 1; timerSec = 180; state.xp += 50; saveState(); showToast('Round complete (+50 XP)'); }
    document.getElementById('timerDisplay').textContent = `${String(Math.floor(timerSec / 60)).padStart(2, '0')}:${String(timerSec % 60).padStart(2, '0')}`;
    document.getElementById('roundCount').textContent = `${roundsDone} / 5`;
  }, 1000);
}
function resetTimer() {
  clearInterval(timerInterval); timerInterval = null; timerSec = 180;
  document.getElementById('timerDisplay').textContent = '03:00';
  document.getElementById('timerPhase').textContent = 'Ready';
}
function addLift() {
  const name = document.getElementById('liftName').value.trim() || 'Compound Lift';
  const load = document.getElementById('liftLoad').value.trim() || '3×10 @ 60kg';
  state.lifts.unshift({ name, load });
  document.getElementById('liftName').value = ''; document.getElementById('liftLoad').value = '';
  awardXP(130, `Logged ${name}`);
}
function renderLifts() {
  document.getElementById('liftHistory').innerHTML = state.lifts.map(l => `<div class="list-item"><strong>${l.name}</strong><span class="muted">${l.load}</span></div>`).join('');
}
function setDiet(mode, btn) {
  document.querySelectorAll('#page-diet .chip').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  const plans = {
    lean: ['Deficit: -350 to -500 kcal', 'Protein: 2.0g/kg', 'Meals: Chicken/eggs, oats, greens, 3L water'],
    bulk: ['Surplus: +250 to +400 kcal', 'Protein: 1.8–2.2g/kg', 'Meals: Rice/potatoes, dairy/meat, nuts, carbs'],
    recomp: ['Maintenance: ±100 kcal', 'Protein: 2.2g/kg', 'Meals: High-protein bowls, peri-workout carbs']
  };
  document.getElementById('dietPlan').innerHTML = plans[mode].map(l => `<div class="list-item"><span>${l}</span></div>`).join('');
}
function runCalculators() {
  const w = Number(document.getElementById('calcWeight').value) || 65;
  const h = Number(document.getElementById('calcHeight').value) || 175;
  const age = Number(document.getElementById('calcAge').value) || 16;
  const act = Number(document.getElementById('calcActivity').value) || 1.55;
  const wt = Number(document.getElementById('calcLiftWt').value) || 80;
  const reps = Number(document.getElementById('calcReps').value) || 5;
  const tdee = Math.round((10 * w + 6.25 * h - 5 * age + 5) * act);
  const epley1RM = Math.round(wt * (1 + reps / 30));
  const protein = Math.round(w * 2.0);
  document.getElementById('calcOutput').innerHTML = `<div class="grid-3"><div class="stat"><div class="val">${tdee}</div><div class="lbl">TDEE (kcal)</div></div><div class="stat"><div class="val">${protein}g</div><div class="lbl">Protein</div></div><div class="stat"><div class="val">${epley1RM}kg</div><div class="lbl">Est. 1RM</div></div></div>`;
}
function renderRanks() {
  document.getElementById('rankLadder').innerHTML = RANKS.map(r => `<div class="list-item"><strong>${r.code}</strong><span class="muted">${r.min} XP</span></div>`).join('');
  const board = [
    { handle: '@sovereign_pk', xp: 7900 }, { handle: '@iron_karachi', xp: 6100 },
    { handle: state.handle, xp: state.xp }, { handle: '@lahore_striker', xp: 1450 }
  ].sort((a, b) => b.xp - a.xp);
  document.getElementById('leaderboardList').innerHTML = board.map((r, i) => `<div class="list-item"><span>#${i + 1} ${r.handle}</span><strong>${r.xp} XP</strong></div>`).join('');
}
function saveHandle() {
  let v = document.getElementById('myHandle').value.trim(); if (!v) return;
  if (!v.startsWith('@')) v = '@' + v; state.handle = v; saveState(); showToast(`Handle set to ${v}`);
}
function addFriend() {
  let v = document.getElementById('friendHandle').value.trim(); if (!v) return;
  if (!v.startsWith('@')) v = '@' + v; if (!state.friends.includes(v)) state.friends.push(v);
  document.getElementById('friendHandle').value = ''; saveState(); showToast(`Added ${v}`);
}
function sendChat() {
  const input = document.getElementById('chatInput'), text = input.value.trim(); if (!text) return;
  state.messages.push({ from: state.handle, text }); input.value = ''; saveState();
}
function renderSocial() {
  document.getElementById('myHandle').value = state.handle;
  document.getElementById('friendList').innerHTML = state.friends.map(f => `<div class="list-item"><span>${f}</span><span class="muted">Squad</span></div>`).join('');
  document.getElementById('chatBox').innerHTML = state.messages.map(m => `<div class="msg ${m.from === state.handle ? 'me' : ''}"><strong>${m.from}</strong><br>${m.text}</div>`).join('');
}
function renderAll() { renderCoach(); renderCalisthenics(); renderMartial(); renderLifts(); renderRanks(); renderSocial(); }
document.getElementById('levelSelect').addEventListener('change', e => { state.level = e.target.value; saveState(); });
document.getElementById('goalSelect').addEventListener('change', e => { state.goal = e.target.value; saveState(); });
function updateNetStatus() { document.getElementById('netStatus').textContent = navigator.onLine ? 'Online · PWA Ready' : 'Offline · Cached'; }
window.addEventListener('online', updateNetStatus); window.addEventListener('offline', updateNetStatus);
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(() => {}));
document.getElementById('levelSelect').value = state.level; document.getElementById('goalSelect').value = state.goal;
setDiet('lean', document.querySelector('#page-diet .chip')); runCalculators(); updateNetStatus(); renderAll();
