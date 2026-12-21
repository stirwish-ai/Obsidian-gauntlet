const STORAGE_KEY = "obsidian_gauntlet_v220";

const MISSIONS = [
  { id: "m1", title: "Boxing Rounds Lock", xp: 140, desc: "Shadowboxing, bag rounds & head movement" },
  { id: "m2", title: "Push-Up Circuit Gauntlet", xp: 150, desc: "5 rounds: knuckle, pike, decline, diamond, finger" },
  { id: "m3", title: "MMA & Pull/Hang Block", xp: 145, desc: "Sprawls, hip escapes, towel pulls & dead hangs" },
  { id: "m4", title: "Lower-Body Tank Session", xp: 165, desc: "Heavy leg press / squats & carries" },
  { id: "m5", title: "Science & Exam Sprint", xp: 130, desc: "Bio, Chem, Maths past papers & recall" },
  { id: "m6", title: "Recovery & Cold Lock", xp: 95, desc: "Cold rinse, mobility & sleep window" }
];

const CATEGORIES = ["All", "Boxing", "Calisthenics", "MMA", "Legs", "Recovery", "Study"];

const DRILLS = [
  { id: "box_foot", cat: "Boxing", label: "Footwork & Pivots", xp: 50 },
  { id: "box_bag", cat: "Boxing", label: "Heavy Bag Combos", xp: 60 },
  { id: "box_def", cat: "Boxing", label: "Slip, Roll & Guard", xp: 50 },
  { id: "box_speed", cat: "Boxing", label: "Speed / Reflex Drill", xp: 45 },
  { id: "cal_circ", cat: "Calisthenics", label: "50-Rep Circuit Round", xp: 65 },
  { id: "cal_pull", cat: "Calisthenics", label: "Towel Pull-Ups", xp: 55 },
  { id: "cal_hang", cat: "Calisthenics", label: "Dead Hang Endurance", xp: 40 },
  { id: "mma_sprawl", cat: "MMA", label: "Sprawl & Stance Reset", xp: 55 },
  { id: "mma_hip", cat: "MMA", label: "Hip Escapes & Guard", xp: 50 },
  { id: "leg_press", cat: "Legs", label: "Heavy Leg Press Set", xp: 70 },
  { id: "leg_plyo", cat: "Legs", label: "Explosive Jumps", xp: 50 },
  { id: "rec_cold", cat: "Recovery", label: "Cold Water & Stretch", xp: 35 },
  { id: "stu_bio", cat: "Study", label: "Bio / Chem Block", xp: 55 },
  { id: "stu_math", cat: "Study", label: "Maths / Past Papers", xp: 55 }
];

const RANKS = [
  { minLv: 1, name: "E-I • Initiate" }, { minLv: 2, name: "E-II • Scout" }, { minLv: 3, name: "E-III • Runner" },
  { minLv: 5, name: "D-I • Striker" }, { minLv: 7, name: "D-II • Vanguard" }, { minLv: 9, name: "D-III • Contender" },
  { minLv: 12, name: "C-I • Bruiser" }, { minLv: 15, name: "C-II • Warden" }, { minLv: 18, name: "C-III • Enforcer" },
  { minLv: 22, name: "B-I • Sentinel" }, { minLv: 26, name: "B-II • Ronin" }, { minLv: 30, name: "B-III • Duelist" },
  { minLv: 35, name: "A-I • Executioner" }, { minLv: 41, name: "A-II • Warlord" }, { minLv: 47, name: "A-III • Juggernaut" },
  { minLv: 54, name: "S-I • Monarch" }, { minLv: 62, name: "S-II • Phantom" }, { minLv: 70, name: "S-III • Abyssal" },
  { minLv: 79, name: "SS • Eclipse" }, { minLv: 88, name: "SSS • Apex" }, { minLv: 97, name: "Mythic • Astral" },
  { minLv: 106, name: "Celestial • Rift" }, { minLv: 114, name: "Titan • Zero" }, { minLv: 120, name: "Obsidian Sovereign" }
];

let activeCategory = "All";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const defaultState = () => ({ xp: 0, streak: 0, lastActiveDay: null, claimedByDay: {}, countsByDay: {}, logs: [] });

function loadState() {
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!p || typeof p !== "object") return defaultState();
    return {
      ...defaultState(), ...p,
      xp: Number.isFinite(Number(p.xp)) ? Math.max(0, Math.floor(Number(p.xp))) : 0,
      streak: Number.isFinite(Number(p.streak)) ? Math.max(0, Math.floor(Number(p.streak))) : 0,
      claimedByDay: p.claimedByDay && typeof p.claimedByDay === "object" ? p.claimedByDay : {},
      countsByDay: p.countsByDay && typeof p.countsByDay === "object" ? p.countsByDay : {},
      logs: Array.isArray(p.logs) ? p.logs.slice(0, 30) : []
    };
  } catch { return defaultState(); }
}

let state = loadState();
const saveState = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} };

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg; el.classList.add("show");
  clearTimeout(showToast._t); showToast._t = setTimeout(() => el.classList.remove("show"), 1800);
}

const xpForTankLevel = (lv) => Math.round(250 * Math.pow(1.24, lv - 1));
function cumulativeXpForTank(target) { let s = 0; for (let i = 1; i < target; i++) s += xpForTankLevel(i); return s; }

function getTankProgress(totalXp) {
  let lv = 1, rem = totalXp, need = xpForTankLevel(1);
  while (rem >= need) { rem -= need; lv++; need = xpForTankLevel(lv); }
  return { level: lv, intoLevel: rem, needed: need };
}

function getRankForLevel(lv) {
  let name = RANKS[0].name;
  for (const r of RANKS) if (lv >= r.minLv) name = r.name;
  return name;
}

function touchStreak() {
  const k = dayKey();
  if (state.lastActiveDay === k) return;
  const y = dayKey(new Date(Date.now() - 86400000));
  state.streak = state.lastActiveDay === y ? state.streak + 1 : 1;
  state.lastActiveDay = k;
}

function claimMission(id) {
  const k = dayKey(), claimed = Array.isArray(state.claimedByDay[k]) ? state.claimedByDay[k] : [];
  if (claimed.includes(id)) return showToast("Already claimed today");
  const m = MISSIONS.find((x) => x.id === id);
  if (!m) return;
  touchStreak();
  state.claimedByDay[k] = [...claimed, id];
  state.xp += m.xp;
  state.logs.unshift({ text: `Mission: ${m.title}`, xp: m.xp, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
  state.logs = state.logs.slice(0, 30);
  saveState(); render(); showToast(`+${m.xp} XP claimed`);
}

function logDrill(id) {
  const d = DRILLS.find((x) => x.id === id);
  if (!d) return;
  const k = dayKey(), dayCounts = state.countsByDay[k] && typeof state.countsByDay[k] === "object" ? state.countsByDay[k] : {};
  const count = Number(dayCounts[id]) || 0;
  const gained = Math.max(5, Math.round(d.xp * Math.pow(0.5, count)));
  touchStreak();
  dayCounts[id] = count + 1;
  state.countsByDay[k] = dayCounts;
  state.xp += gained;
  state.logs.unshift({ text: `[${d.cat}] ${d.label} (#${count + 1})`, xp: gained, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
  state.logs = state.logs.slice(0, 30);
  saveState(); render(); showToast(`+${gained} XP logged`);
}

function updateResetTimer() {
  const now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const diff = Math.max(0, mid - now);
  const p = (n) => String(Math.floor(n)).padStart(2, "0");
  document.getElementById("resetTimer").textContent = `Reset in ${p(diff / 3600000)}:${p((diff % 3600000) / 60000)}:${p((diff % 60000) / 1000)}`;
}

function render() {
  const k = dayKey(), claimed = Array.isArray(state.claimedByDay[k]) ? state.claimedByDay[k] : [];
  const prog = getTankProgress(state.xp);
  document.getElementById("streakBadge").textContent = `${state.streak}d streak`;
  document.getElementById("rankTitle").textContent = getRankForLevel(prog.level);
  document.getElementById("tankLevel").textContent = `Lv. ${prog.level}`;
  document.getElementById("xpText").textContent = `${prog.intoLevel} / ${prog.needed} XP`;
  document.getElementById("xpBar").style.width = `${Math.min(100, (prog.intoLevel / prog.needed) * 100)}%`;
  document.getElementById("totalXp").textContent = state.xp.toLocaleString();
  document.getElementById("nextTankXp").textContent = (prog.needed - prog.intoLevel).toLocaleString();
  document.getElementById("doneToday").textContent = `${claimed.length}/${MISSIONS.length}`;

  document.getElementById("missionList").innerHTML = MISSIONS.map((m) => {
    const done = claimed.includes(m.id);
    return `<div class="item-card"><div><div class="item-title">${esc(m.title)}</div><div class="item-sub">${esc(m.desc)} • +${m.xp} XP</div></div><button class="claim-btn" type="button" data-mission="${m.id}" ${done ? "disabled" : ""}>${done ? "Claimed" : "Claim"}</button></div>`;
  }).join("");

  document.getElementById("categoryFilter").innerHTML = CATEGORIES.map((c) =>
    `<button class="filter-btn ${c === activeCategory ? "active" : ""}" type="button" data-cat="${c}">${c}</button>`
  ).join("");

  const counts = state.countsByDay[k] || {};
  const shown = activeCategory === "All" ? DRILLS : DRILLS.filter((d) => d.cat === activeCategory);
  document.getElementById("quickGrid").innerHTML = shown.map((d) => {
    const c = Number(counts[d.id]) || 0;
    const nextXp = Math.max(5, Math.round(d.xp * Math.pow(0.5, c)));
    return `<button class="chip-btn" type="button" data-drill="${d.id}"><span>${esc(d.label)}</span><span class="chip-meta">${d.cat} • +${nextXp} XP (x${c} today)</span></button>`;
  }).join("");

  document.getElementById("logCount").textContent = `${state.logs.length} entries`;
  document.getElementById("trainingLog").innerHTML = state.logs.length
    ? state.logs.map((l) => `<div class="item-card"><div><div class="item-title">${esc(l.text)}</div><div class="item-sub">${esc(l.time || "")}</div></div><span class="streak-pill">+${Number(l.xp) || 0} XP</span></div>`).join("")
    : `<div class="card muted">No sessions logged yet.</div>`;

  document.getElementById("rankList").innerHTML = RANKS.map((r) => {
    const unlocked = prog.level >= r.minLv;
    return `<div class="item-card"><div><div class="item-title">${esc(r.name)}</div><div class="item-sub">Tank Lv. ${r.minLv} • ${cumulativeXpForTank(r.minLv).toLocaleString()} XP</div></div><span class="hint">${unlocked ? "UNLOCKED" : "LOCKED"}</span></div>`;
  }).join("");
}

document.getElementById("missionList").addEventListener("click", (e) => { const b = e.target.closest("[data-mission]"); if (b && !b.disabled) claimMission(b.dataset.mission); });
document.getElementById("categoryFilter").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (!b) return; activeCategory = b.dataset.cat; render(); });
document.getElementById("quickGrid").addEventListener("click", (e) => { const b = e.target.closest("[data-drill]"); if (b) logDrill(b.dataset.drill); });
document.querySelectorAll(".tab").forEach((btn) => btn.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
  document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
  btn.classList.add("active"); document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
}));
document.getElementById("calcBtn").addEventListener("click", () => {
  const t = Math.max(2, Math.min(120, Number(document.getElementById("targetTankInput").value) || 2));
  const need = cumulativeXpForTank(t);
  document.getElementById("calcOutput").textContent = `Tank Lv. ${t} needs ${need.toLocaleString()} total XP (${Math.max(0, need - state.xp).toLocaleString()} XP left).`;
});
document.getElementById("exportBtn").addEventListener("click", async () => {
  const json = JSON.stringify(state, null, 2);
  document.getElementById("backupBox").value = json;
  try { await navigator.clipboard.writeText(json); } catch {}
  showToast("Backup copied");
});
document.getElementById("importBtn").addEventListener("click", () => {
  try {
    const p = JSON.parse(document.getElementById("backupBox").value);
    if (!p || typeof p !== "object") throw new Error("bad");
    state = { ...defaultState(), ...p, xp: Math.max(0, Math.floor(Number(p.xp) || 0)) };
    saveState(); render(); showToast("Backup restored");
  } catch { showToast("Invalid JSON"); }
});
document.getElementById("resetBtn").addEventListener("click", () => { state = defaultState(); saveState(); render(); showToast("Progress reset"); });
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
render(); updateResetTimer(); setInterval(updateResetTimer, 1000);
