// game.js
// Amakobe PII Patrol in the browser, by Maxwell Turner.
// Same game as the Python app. DATA comes from data.js, which the app
// exported from the CLEAN file, so nothing personal ever goes online.
//
// In order: settings, save file, sounds, helpers, the top bar, stamps and
// the timer, eight minigames, five modes, the desk, settings screen, boot.

// ---------- settings (same numbers as settings.py) ----------
// refill = Story hands the shields back after every level, retry = Story lets you take a level again
const DIFFICULTY = {
  "Intern":              { shields: 4, time: 1.5, count: 4, hints: true,  refill: true,  retry: true,  beltSpeed: 3, beltGap: 1500, moles: 2, moleTime: 25, leaks: 4, blurb: "Easy. More time, more shields, hints on." },
  "Professional":        { shields: 3, time: 1.0, count: 5, hints: false, refill: false, retry: true,  beltSpeed: 4, beltGap: 1150, moles: 3, moleTime: 20, leaks: 3, blurb: "Medium. The real job." },
  "Senior Data Analyst": { shields: 3, time: 0.6, count: 7, hints: false, refill: false, retry: false, beltSpeed: 6, beltGap: 800,  moles: 4, moleTime: 15, leaks: 2, blurb: "Hard. Tricky data, short fuses, no retries." },
};
const SECONDS = { pii: 5, triage: 10, birthday: 6, buckets: 12, match: 45, redact: 22 };
const BUCKETS = ["Under 18", "18-24", "25-34", "35-44", "45-54", "55-64", "65+"];
const BADGES = {                 // easy ones first, hard ones last
  clocked_in:    ["Clocked In",          "Finish any run, win or lose."],
  first_shift:   ["First Shift",         "Win a Story shift."],
  teachers_pet:  ["Teacher's Pet",       "Pass your first Academy lesson."],
  curious:       ["Curious",             "Peek at the raw dataset in Settings."],
  fashionista:   ["Fashionista",         "Try 3 different looks in Settings."],
  midnight_oil:  ["Midnight Oil",        "Finish a run after 11 PM."],
  paper_cut:     ["Paper Cut",           "Shred 8 PII papers in one Shredder Belt."],
  case_closed:   ["Case Closed",         "Win a Daily Case."],
  hot_streak:    ["Hot Streak",          "10 right answers in a row in one run."],
  mole_hunter:   ["Mole Hunter",         "Clear The Mole with zero wrong clicks."],
  photographic: ["Photographic Memory",  "Clear a Mask Match board with zero wrong pairs, outside training."],
  well_rounded:  ["Well Rounded",        "Set a best score in all 8 Practice drills."],
  overtime_pay:  ["Overtime Pay",        "Reach level 5 in Overtime."],
  veteran:       ["Veteran",             "Finish 10 runs."],
  streak3:       ["On a Roll",           "Play the Daily Case 3 days in a row."],
  graduate:      ["Academy Graduate",    "Pass all 8 Academy lessons."],
  flawless:      ["Flawless",            "Earn an S grade."],
  airtight:      ["Airtight",            "A Shredder Belt with zero leaks and zero mistakes, outside training."],
  blackout:     ["Blackout",            "A Redaction Rush with zero leaks and zero wrong words, outside training."],
  senior:        ["Senior Survivor",     "Win a Story shift on Senior Data Analyst."],
  high_roller:   ["High Roller",         "Score 5,000 or more in one Story shift."],
  overtime10:    ["Night Owl",           "Reach level 10 in Overtime."],
  exterminator:  ["Exterminator",        "Clear The Mole on Senior with no wrong clicks and half the clock left."],
  triple_threat: ["Triple Threat",       "Win Story on Intern, Professional and Senior."],
  regular:       ["Regular",             "Play the Daily Case 7 days in a row."],
  framed:        ["Framed On The Wall",  "Earn an S+ grade."],
};
// A shift is scored out of 100: accuracy 60, speed 25, shields kept 15. [min points, grade, job title, one-liner]
const GRADES = [
  [97, "S+", "Chief Privacy Officer",  "Not a single byte escaped. They framed your badge."],
  [92, "S",  "Privacy Legend",         "Flawless shift. The manager is speechless."],
  [86, "A+", "Data Detective",         "Sharp eyes, fast hands."],
  [80, "A",  "Spreadsheet Sheriff",    "Great shift. The manager is impressed."],
  [74, "B+", "Clean Machine",          "Solid work with a couple of close calls."],
  [68, "B",  "Steady Analyst",         "Good shift. Keep an eye on the clock."],
  [60, "C+", "Rookie With Promise",    "You got it done. Mostly."],
  [52, "C",  "Coffee Break Needed",    "You survived. Barely."],
  [40, "D",  "Intern Energy",          "Too many leaks for comfort. Back to the Academy?"],
  [0,  "F",  "Walked Out By Security", "Security walked you out of the building."],
];
const OVERTIME_GRADES = [[12, "S+"], [10, "S"], [9, "A+"], [8, "A"], [7, "B+"], [6, "B"], [5, "C+"], [4, "C"], [2, "D"], [0, "F"]];   // graded on levels
const LOOKS = [          // key, name, blurb, three swatch colors (desk, paper, stamp). The real colors live in style.css.
  ["classic",   "Case File",  "The original. Manila folder on a green desk.", ["#1f2b26", "#efe6cf", "#b3261e"]],
  ["midnight",  "Midnight",   "Night shift blues.",                            ["#141a2b", "#dfe6f2", "#d14a5a"]],
  ["sunrise",   "Sunrise",    "Warm Orlando morning.",                         ["#4a1f2e", "#fff0dc", "#d6453d"]],
  ["blueprint", "Blueprint",  "White lines on engineer blue.",                 ["#1d3f7a", "#e9f1ff", "#d7263d"]],
  ["noir",      "Noir",       "Black and white, one red stamp.",               ["#161616", "#e8e8e8", "#c8102e"]],
  ["8bit",      "8-Bit",      "Chunky pixels and square-wave bleeps.",         ["#1b1b3a", "#f8f0c8", "#e43b44"]],
  ["win95",     "Windows 95", "Teal desktop, grey windows, 1995.",             ["#008080", "#c0c0c0", "#000080"]],
];
const MODE_COLORS = { Story: "red", Academy: "green", Practice: "blue", "Daily Case": "amber", Overtime: "ink" };

// ---------- the save file (lives in this browser's localStorage) ----------
const SAVE_KEY = "amakobe-pii-patrol";
const EMPTY = { scores: [], badges: [], lessons: [], best: {}, daily: { last: "", streak: 0 }, name: "", muted: false, tutorials: true,
                theme: "classic", shake: true, looks: [], storyWins: [] };
let save = loadSave();

function loadSave() {
  try { return Object.assign(structuredClone(EMPTY), JSON.parse(localStorage.getItem(SAVE_KEY) || "{}")); }
  catch { return structuredClone(EMPTY); }          // no storage or a broken file? start fresh, never crash
}
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode, fine */ } }
function todayISO() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function addScore(mode, rank, seconds, detail) {
  save.scores.push({ name: game.name, score: game.score, rank, mode, difficulty: game.difficulty, detail,
                     time: `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`, date: todayISO() });
  writeSave();
}
function topScores(mode, n = 10) { return save.scores.filter(s => s.mode === mode).sort((a, b) => b.score - a.score).slice(0, n); }
function unlock(badge) { if (save.badges.includes(badge)) return false; save.badges.push(badge); writeSave(); return true; }
function updateStreak() {
  const today = todayISO(), y = new Date(); y.setDate(y.getDate() - 1);
  const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
  if (save.daily.last === today) return save.daily.streak;
  save.daily.streak = save.daily.last === yesterday ? save.daily.streak + 1 : 1;
  save.daily.last = today; writeSave();
  return save.daily.streak;
}

// ---------- sounds, cooked from math with the Web Audio API ----------
let audio = null;
function ac() {
  if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (audio.state === "suspended") audio.resume().catch(() => {});
  return audio;
}
function tone(freq, dur, shape = "sine", vol = 0.3, at = 0) {
  if (save.theme === "8bit") shape = "square";              // the 8-Bit look bleeps like a console
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = shape; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.3, at = 0) {
  const c = ac(); if (!c) return;
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + at;
  s.buffer = buf; g.gain.value = vol; s.connect(g).connect(c.destination); s.start(t);
}
const SOUNDS = {       // each one is a little recipe, same names as sounds.py
  stamp:   () => { tone(70, 0.14, "sine", 0.9); noise(0.035, 0.5); },
  click:   () => tone(1500, 0.03, "sine", 0.15),
  type:    () => { noise(0.012, 0.2); tone(2400, 0.01, "square", 0.04); },
  tick:    () => tone(1200, 0.03, "square", 0.12),
  correct: () => { tone(660, 0.08, "sine", 0.3); tone(880, 0.16, "sine", 0.3, 0.08); },
  wrong:   () => { tone(160, 0.28, "sawtooth", 0.2); tone(110, 0.28, "square", 0.12); },
  shield:  () => { tone(70, 0.3, "square", 0.3); noise(0.1, 0.3); tone(55, 0.25, "sine", 0.4, 0.3); },
  shred:   () => { noise(0.2, 0.35); tone(140, 0.2, "sawtooth", 0.08); },
  leak:    () => { tone(300, 0.1, "square", 0.25); tone(200, 0.2, "square", 0.25, 0.1); },
  win:     () => [523, 659, 784].forEach((f, i) => tone(f, 0.11, "triangle", 0.3, i * 0.11)) || tone(1047, 0.35, "triangle", 0.3, 0.33),
  lose:    () => [392, 330].forEach((f, i) => tone(f, 0.18, "sawtooth", 0.2, i * 0.18)) || tone(262, 0.4, "sawtooth", 0.2, 0.36),
  badge:   () => [784, 1047].forEach((f, i) => tone(f, 0.08, "sine", 0.3, i * 0.08)) || tone(1319, 0.25, "sine", 0.3, 0.16),
  paper:   () => noise(0.09, 0.15),
  marker:  () => { noise(0.09, 0.28); tone(900, 0.07, "sawtooth", 0.05); },
  flip:    () => { noise(0.03, 0.15); tone(700, 0.05, "triangle", 0.15); tone(1000, 0.05, "triangle", 0.12, 0.05); },
  level:   () => [440, 660].forEach((f, i) => tone(f, 0.07, "square", 0.15, i * 0.07)) || tone(880, 0.12, "square", 0.15, 0.14),
  whoosh:  () => noise(0.22, 0.18),                                                               // a card sliding onto the desk
  drum:    () => { for (let i = 0; i < 5; i++) { noise(0.07, 0.2 + 0.05 * i, i * 0.16); tone(90 + 15 * i, 0.07, "sine", 0.35, i * 0.16); } },   // drumroll before the grade
  dot:     () => tone(1800, 0.02, "sine", 0.12),                                                    // a path dot appearing on the map
  hop:     () => { tone(520, 0.03, "square", 0.1); tone(780, 0.04, "square", 0.08, 0.03); },          // the analyst hopping along
  fanfare: () => [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.16], [784, 0.08], [1047, 0.45]].reduce((at, [f, d]) => (tone(f, d, "triangle", 0.3, at), at + d), 0),
};
function play(name) { if (!save.muted && SOUNDS[name]) { try { SOUNDS[name](); } catch { /* never crash over a bleep */ } } }
function playCorrect(streak) {       // the right-answer chime climbs a half step for every answer in a row (tops out at 8)
  if (save.muted) return;
  const f = 2 ** (Math.max(0, Math.min(streak - 1, 8)) / 12);
  try { tone(660 * f, 0.08, "sine", 0.3); tone(880 * f, 0.16, "sine", 0.3, 0.08); } catch { /* fine */ }
}

// ---------- little helpers ----------
let rnd = Math.random;                                     // Daily Case swaps this for a seeded one
function seeded(str) {                                     // mulberry32, seeded from a string
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 3432918353), h = (h << 13) | (h >>> 19);
  let a = h >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = list => list[Math.floor(rnd() * list.length)];
const shuffle = list => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
const sampleN = (list, n) => shuffle([...list]).slice(0, n);
const randint = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const digits = n => Array.from({ length: n }, () => Math.floor(rnd() * 10)).join("");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fakePii = () => pick([() => `${digits(3)}-${digits(2)}-${digits(4)}`, () => `${digits(4)}-${digits(4)}-${digits(4)}-${digits(4)}`, () => digits(10)])();
const level = () => DIFFICULTY[game.difficulty];
const stage = document.getElementById("stage");

// ---------- what the game remembers during one run ----------
const game = { name: "", difficulty: "Professional", mode: "", round: "", score: 0, shields: 3, good: 0, total: 0,
               training: false, speed: 1, timer: null, timeLeft: 0, keys: {}, started: 0, moleMisclicks: null, extras: [], seenTut: new Set(),
               streak: 0, fresh: [], bonus: 0, bonusMax: 0, level: 0, mapLevel: 0, retries: 0 };

function updateHud() {
  const parts = [(game.name || "NEW ANALYST").toUpperCase()];
  if (game.mode) {
    const onMap = game.mode === "Story" && game.mapLevel && game.round !== "END OF SHIFT";        // Story shows which level you're on
    parts.push(onMap ? `LEVEL ${game.mapLevel}/8` : game.mode.toUpperCase());
    if (["Story", "Overtime", "Practice"].includes(game.mode)) parts.push(game.difficulty.split(" ")[0].toUpperCase());
  }
  if (game.round) parts.push(game.round);
  document.getElementById("hud-left").textContent = parts.join(" / ");
  document.getElementById("hud-score").textContent = game.mode ? `SCORE ${game.score}` : "";
  const combo = document.getElementById("hud-combo"), streak = game.streak || 0;     // "5x STREAK" shows up at 3 in a row
  combo.hidden = !(game.mode && !game.training && streak >= 3 && game.round !== "END OF SHIFT"); combo.textContent = `${streak}x STREAK`;
  document.getElementById("hud-shields").innerHTML = (game.mode && !game.training) ? '<span class="shield"></span>'.repeat(Math.max(0, game.shields)) : "";
  const q = document.getElementById("hud-quit"), armed = Date.now() - quitArmed < 2500;
  q.hidden = !canQuit();
  q.textContent = armed ? "SURE? PRESS AGAIN" : game.training ? "[ESC] LEAVE LESSON" : "[ESC] QUIT";
  q.classList.toggle("armed", armed);
}
// ---------- the way out of a run ----------
const NO_QUIT = ["", "PICK A LESSON", "PICK A DRILL", "LESSON PASSED", "END OF SHIFT", "WORLD CLEAR", "LEADERBOARD", "BADGE SHELF"];
let quitArmed = 0;                                   // when QUIT was pressed the first time
const canQuit = () => !!game.mode && !NO_QUIT.includes(game.round);
function quitRun() {                                 // lessons leave right away, real runs make you press twice
  if (!canQuit()) return;
  if (game.training) { play("click"); return academy(); }
  if (Date.now() - quitArmed < 2500) { quitArmed = 0; rnd = Math.random; play("click"); return menu(); }
  quitArmed = Date.now(); play("tick"); updateHud(); later(2600, updateHud);
}
document.getElementById("hud-quit").onclick = quitRun;
function clearStage(round = "") {
  stopTimer();
  game.extras.forEach(clearTimeout); game.extras = [];
  game.keys = {}; game.round = round;
  stage.innerHTML = "";
  updateHud();
  window.scrollTo({ top: 0 });
}
function later(ms, fn) {   // run something after a pause. Remembered so clearStage can cancel it.
  const id = setTimeout(() => {
    const i = game.extras.indexOf(id);
    if (i >= 0) game.extras.splice(i, 1);   // it fired, so there's nothing left to cancel
    fn();
  }, ms);
  game.extras.push(id);
  return id;
}
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

// ---------- stamps, buttons, timer, effects ----------
function stampButton(text, color, onClick, key, bg, small) {
  const b = el("button", "stamp-btn" + (small ? " sm" : ""));
  b.textContent = text;
  b.style.setProperty("--c", `var(--${color})`);
  if (bg) b.style.setProperty("--bg", `var(--${bg})`);
  const go = () => { play("click"); onClick(); };
  b.onclick = go;
  if (key) game.keys[key] = go;
  return b;
}
function btnRow(...buttons) { const r = el("div", "btns"); buttons.forEach(b => r.appendChild(b)); return r; }
function slamStamp(paper, text, color, where, size = 32) {      // where = "right: 30px; bottom: 30px"
  const s = el("div", "stamp");
  s.textContent = text;
  s.style.cssText = `--c: var(--${color}); --a: ${-(7 + Math.random() * 9)}deg; ${where}; font-size: ${size}px;`;
  paper.appendChild(s);
  later(120, () => play("stamp"));
  return s;
}
function startTimer(parent, seconds, whenTimeRunsOut) {
  // The countdown: a ring gauge, glowing digits and a burning fuse with a spark. Under three seconds it panics.
  if (game.training) { parent.appendChild(el("p", "notimer", "training mode: no clock, take your time")); game.timeLeft = seconds; return; }
  seconds *= game.speed;
  const C = 2 * Math.PI * 27;
  const clock = el("div", "clock", `<svg class="ring" viewBox="0 0 64 64"><circle class="ticks" cx="32" cy="32" r="20"/><circle class="track" cx="32" cy="32" r="27"/><circle class="arc" cx="32" cy="32" r="27" style="stroke-dasharray:${C.toFixed(1)}"/></svg>
    <div class="digits"><b></b><small>SEC</small></div><div class="trail"><div class="burn"></div><div class="spark"></div></div>`);
  parent.appendChild(clock);
  const arc = clock.querySelector(".arc"), digits = clock.querySelector(".digits b"), burn = clock.querySelector(".burn"), spark = clock.querySelector(".spark");
  const total = Math.max(5, Math.round(seconds * 10));
  let ticks = total;
  const tick = () => {
    const f = ticks / total, color = f > 0.5 ? "var(--green)" : f > 0.25 ? "var(--amber)" : "var(--red)";
    clock.style.setProperty("--tc", color);
    arc.style.strokeDashoffset = (C * (1 - f)).toFixed(1);
    burn.style.width = `${f * 100}%`; spark.style.left = `${f * 100}%`;
    digits.textContent = (ticks / 10).toFixed(1);
    clock.classList.toggle("panic", ticks > 0 && ticks <= 30);
    game.timeLeft = ticks / 10;
    if (ticks <= 30 && ticks % 10 === 0) play("tick");
    if (ticks <= 0) { game.timer = null; clock.classList.add("boom"); whenTimeRunsOut(); return; }
    ticks -= 1;
    game.timer = setTimeout(tick, 100);
  };
  tick();
}
function stopTimer() { clearTimeout(game.timer); game.timer = null; }
function shake() { if (save.shake === false) return; document.body.classList.remove("shake"); void document.body.offsetWidth; document.body.classList.add("shake"); }
function flash() { if (save.shake === false) return; document.body.classList.remove("flash"); void document.body.offsetWidth; document.body.classList.add("flash"); }
function loseShield() {
  if (game.training) { play("wrong"); shake(); return; }
  game.shields -= 1; updateHud(); play("shield"); flash(); shake();
}
function confetti(paper, n = 60) {
  for (let i = 0; i < n; i++) {
    const c = el("div", "confetti");
    c.style.cssText = `left:${Math.random() * 100}%; background:var(--${pick(["red", "green", "blue", "amber", "card"])}); animation-delay:${Math.random() * .8}s; animation-duration:${2 + Math.random() * 1.5}s`;
    paper.appendChild(c);
  }
}
function floatPoints(paper, text, color) {         // a little "+50" that floats up off the card
  const f = el("div", "floatpts", text); f.style.setProperty("--c", `var(--${color})`);
  paper.appendChild(f); setTimeout(() => f.remove(), 900);
}
function toast(text, color = "amber") {          // a little note under the top bar
  const t = el("div", "badgetoast", text); t.style.setProperty("--c", `var(--${color})`);
  document.body.appendChild(t); setTimeout(() => t.remove(), 2800);
}
function award(badge) {                            // unlock a badge mid-run, with a toast
  if (!unlock(badge)) return;
  game.fresh.push(badge); play("badge"); toast(`NEW BADGE: ${BADGES[badge][0]}`);
}
function sticky(text, cls = "", angle = -4) {
  const s = el("div", "sticky " + cls); s.innerHTML = text; s.style.setProperty("--a", `${angle}deg`); return s;
}
document.addEventListener("keydown", e => {
  if (e.target.tagName === "INPUT") return;
  const k = e.key.toLowerCase();
  if (k === "m" && !game.keys.m) { save.muted = !save.muted; writeSave(); play("click"); return; }
  if (k === "escape" && !game.keys.escape) { quitRun(); return; }
  const action = game.keys[k];
  if (action) { e.preventDefault(); action(); }
});

// ---------- the quiz engine (four minigames share it) ----------
function quizRound(title, instructions, questions, choices, seconds, points, onDone) {
  let i = 0;
  const marks = [];                                        // true/false for every question answered so far
  const show = () => {
    const q = questions[i];
    game.q = q;                                            // the question on screen, handy when debugging
    clearStage(`${title}  ${i + 1}/${questions.length}`);
    stage.appendChild(el("p", "hint", instructions));
    // one little box per question: green done right, red done wrong, amber = this one
    stage.appendChild(el("div", "pips", questions.map((_, n) => `<i class="${marks[n] === true ? "ok" : marks[n] === false ? "no" : n === i ? "now" : ""}"></i>`).join("")));
    const card = el("div", "card index-card slide", `<div class="top"><h2>${esc(q.heading)}</h2><span class="count">${DATA.rows.toLocaleString()} rows</span></div>` +
      q.lines.map(l => `<div class="sample ${l.big ? "big" : ""}">${esc(l.text ?? l)}</div>`).join(""));
    stage.appendChild(card);
    play("paper");
    if (q.hint && (level().hints || game.training)) stage.appendChild(el("p", "hintline", "HINT: " + q.hint));
    const row = el("div", "btns");
    const options = q.choices || choices;                  // a question can bring its own buttons (Age Buckets does)
    options.forEach(([label, key, color]) => row.appendChild(stampButton(label, color, () => judge(key), key, null, options.length > 3)));
    stage.appendChild(row);
    const fb = el("div", "feedback"); stage.appendChild(fb);
    startTimer(fb, seconds * level().time, () => judge(null));
    if (!game.training) game.bonusMax += Math.round(seconds * level().time * game.speed * 10);   // for the speed grade

    function judge(choice) {
      stopTimer(); game.keys = {};
      row.querySelectorAll("button").forEach(b => (b.disabled = true));
      game.total += 1;
      let head, color, right, gain;
      if (choice === q.answer) {
        const bonus = game.training ? 0 : Math.floor(game.timeLeft) * 10;
        gain = points + bonus; game.score += gain; game.bonus += bonus; game.good += 1; right = true; color = "green";
        game.streak += 1; if (game.streak === 10 && !game.training) award("hot_streak");
        slamStamp(card, "CORRECT", "green", "right: 30px; bottom: 30px"); playCorrect(game.streak);   // the chime climbs with your streak
        head = `NICE.  +${points}` + (bonus ? `  (+${bonus} speed)` : "");
      } else if (choice && choice === q.ok) {
        gain = points / 2; game.score += gain; game.good += 1; right = true; color = "amber";
        slamStamp(card, "OK...", "amber", "right: 30px; bottom: 30px");
        head = `That works.  +${gain}`;
      } else {
        gain = -25; game.score -= 25; game.streak = 0; right = false; color = "red";
        slamStamp(card, choice === null ? "TOO SLOW" : "WRONG", "red", "right: 30px; bottom: 30px");
        head = (choice === null ? "Out of time!" : "Not quite.") + (game.training ? "" : "  -1 shield");
        loseShield();
      }
      marks[i] = right;
      floatPoints(card, (gain > 0 ? "+" : "") + gain, color);
      updateHud();
      fb.innerHTML = `<p class="head" style="color:var(--${color})">${head}</p><p>${esc(q.why)}</p>`;
      if (game.shields <= 0) { later(1300, onDone); return; }
      // Everyone gets a NEXT button, so there's time to read WHY. Right answers
      // also roll on by themselves after a few seconds. Wrong ones wait for you.
      let moved = false;
      const next = () => { if (moved) return; moved = true; i += 1; i < questions.length ? show() : onDone(); };
      fb.appendChild(btnRow(stampButton("NEXT  >", "paper", next, "enter", "desk", true)));
      if (right && !game.training) {
        const note = el("p", "autonext"); fb.appendChild(note);
        const count = n => { if (moved) return; if (n <= 0) return next(); note.textContent = `next in ${n}...`; later(1000, () => count(n - 1)); };
        count(6);
      }
    }
  };
  show();
}

// ---------- minigame 1: PII or Not? ----------
const PII_ITEMS = [
  ["Your full name", true, "A name points straight at one person."],
  ["Social Security Number", true, "The number one target for identity thieves."],
  ["Home address", true, "It tells a stranger exactly where you live."],
  ["Phone number", true, "A direct line to one real person."],
  ["Email address", true, "Most emails belong to one person and can be used to find them."],
  ["Date of birth", true, "Birthdays are used to prove who you are at banks and doctors."],
  ["Credit card number", true, "Someone could go shopping with it."],
  ["Driver's license number", true, "A government ID number tied to one person."],
  ["Fingerprint scan", true, "Biometrics are PII, and you can't change your fingers like a password."],
  ["Photo of your face", true, "Face recognition can match a photo to a name."],
  ["Passport number", true, "Government ID, very sensitive."],
  ["Favorite pizza topping", false, "Millions of people love pepperoni. It can't point to you."],
  ["Card type (Visa, AmEx)", false, "Millions of people have a Visa. That's why our report can keep it."],
  ["Age range like 25-34", false, "A range is shared by millions. That's why we turn birthdays into ranges."],
  ["Today's weather in Orlando", false, "Not about any person at all."],
  ["Total number of customers", false, "A count of everybody, not anybody."],
  ["Your favorite color", false, "Shared by way too many people to identify you."],
  ["Shoe size", false, "Lots of people wear a size 10."],
  ["Average customer age", false, "A summary of the whole group is safe."],
];
const TRICKY = [
  ["Zip + birthday + gender together", true, "Each one alone is weak, but together they can single out most Americans. Combos matter!"],
  ["IP address", true, "Privacy laws like GDPR count IP addresses as personal data."],
  ["Last 4 digits of an SSN", true, "Partial SSNs still help thieves, and banks use them to verify you."],
  ["A 5-digit zip code by itself", false, "On its own a zip is shared by thousands. Mixed with other info it gets risky."],
];
function piiOrNot(onDone) {
  const pool = PII_ITEMS.concat(game.difficulty === "Senior Data Analyst" ? TRICKY : []);
  const qs = sampleN(pool, level().count + 2).map(([thing, isPii, why]) =>
    ({ heading: "Is this PII?", lines: ["", { text: thing, big: true }], answer: isPii ? "p" : "s", why, hint: "Could this point to ONE specific person?" }));
  quizRound("PII OR NOT?", "PII = Personally Identifiable Information. Could it point to one person?", qs,
            [["[P] PII", "p", "red"], ["[S] SAFE", "s", "green"]], SECONDS.pii, 50, onDone);
}

// ---------- minigame 2: Column Triage ----------
// Sample values are made up on the spot here, so no real rows are ever online.
const COLUMNS = [
  ["Name", "d", "", true, "A full name points straight at a person. The report never needs it.", () => pick(["Jordan Reyes", "Casey Moreau", "Dana Whitfield", "Sam Okafor", "Riley Huang", "Priya Natarajan"])],
  ["SSN", "d", "", true, "SSNs are the crown jewels of identity theft. Gone.", () => `${digits(3)}-${digits(2)}-${digits(4)}`],
  ["Card Number", "d", "m", true, "We only need the card TYPE, not the number. Dropping it is safest.", () => `${pick(["4", "5"])}${digits(3)}-${digits(4)}-${digits(4)}-${digits(4)}`],
  ["Card Type", "k", "", false, "Visa or AmEx is not personal, and it's the whole point of the report.", () => pick(["VISA", "MASTERCARD", "DISCOVER", "AMEX"])],
  ["Expire Date", "d", "", false, "Not exactly PII, but the report doesn't need it. Collect less, leak less.", () => pick(["2023-03-31", "2023-04-15", "2023-05-31"])],
  ["Address", "m", "", true, "The street is PII but the zip is safe and the report wants it. Keep only the zip.", () => `${randint(10, 9000)} MAIN ST, Orlando, FL 32801 USA`],
  ["DOB", "m", "", true, "A birthday is PII. An age range like 25-34 is safe and it's what the report needs.", () => pick(DATA.realBirthdays)],
  ["Phone", "d", "", true, "A phone number is a direct line to a real person. Drop it.", () => digits(10)],
];
function columnTriage(onDone) {
  const qs = COLUMNS.map(([name, best, ok, , why, sample]) => ({
    heading: name.toUpperCase(), lines: [...new Set(Array.from({ length: 14 }, sample))].slice(0, 4), answer: best, ok, why,
    hint: "Does the report need it? Is it personal? Mask = keep only a safe piece." }));
  quizRound("COLUMN TRIAGE", "KEEP it, DROP it, or MASK it into something safe?", qs,
            [["[K] KEEP", "k", "green"], ["[D] DROP", "d", "red"], ["[M] MASK", "m", "blue"]], SECONDS.triage, 100, onDone);
}

// ---------- minigame 3: Birthday Check ----------
const fmt = iso => { const [y, m, d] = iso.split("-"); return `${m} / ${d} / ${y}`; };
function birthdayCheck(onDone) {
  const n = level().count, half = Math.floor(n / 2);
  const cards = sampleN(DATA.realBirthdays, n - half).map(d => [fmt(d), "r", "That's a normal birthday. Keep it and turn it into an age range."])
    .concat(sampleN(DATA.brokenBirthdays, half).map(d => [fmt(d), "b", `The year ${d.slice(0, 4)} hasn't happened yet! An Excel fill-down mistake made this.`]));
  if (game.difficulty === "Senior Data Analyst") {
    cards[cards.length - 1] = ["02 / 30 / 1985", "b", "February never has 30 days. Real dates have to exist on a calendar."];
    cards[cards.length - 2] = ["07 / 04 / 1893", "b", "That person would be over 130 years old. Way past believable."];
  }
  const qs = shuffle(cards).map(([text, answer, why]) => ({ heading: "CUSTOMER DATE OF BIRTH", lines: ["", { text, big: true }], answer, why,
    hint: "Has this date happened yet? Could a person really be that old?" }));
  quizRound("BIRTHDAY CHECK", "Some birthdays in the file are impossible. Real, or broken data?", qs,
            [["[R] REAL", "r", "green"], ["[B] BROKEN", "b", "red"]], SECONDS.birthday, 50, onDone);
}

// ---------- minigame 4: Age Buckets ----------
const ageOf = born => { const t = new Date(); let a = t.getFullYear() - born.getFullYear(); if (t.getMonth() < born.getMonth() || (t.getMonth() === born.getMonth() && t.getDate() < born.getDate())) a -= 1; return a; };
const bucketOf = age => { const limits = [18, 25, 35, 45, 55, 65]; for (let i = 0; i < limits.length; i++) if (age < limits[i]) return BUCKETS[i]; return "65+"; };
const us = d => `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
const EDGES = [18, 25, 35, 45, 55, 65];
const nearAnEdge = age => EDGES.some(e => age === e - 1 || age === e);    // 17/18, 24/25... need exact math, skip them
function ageBuckets(onDone) {
  const qs = Array.from({ length: level().count }, () => {
    let born, age;
    do { born = new Date(); born.setDate(born.getDate() - randint(10 * 365, 80 * 365)); age = ageOf(born); } while (nearAnEdge(age));
    const bucket = bucketOf(age);
    // only three buckets to pick from: the right one and two others, kept in order
    const picks = [bucket, ...sampleN(BUCKETS.filter(b => b !== bucket), 2)].sort((a, b) => BUCKETS.indexOf(a) - BUCKETS.indexOf(b));
    return { heading: "WHICH AGE BUCKET?", lines: [`Born:   ${us(born)}`, `Today:  ${us(new Date())}`],
             choices: picks.map((b, n) => [`[${n + 1}] ${b}`, String(n + 1), "blue"]), answer: String(picks.indexOf(bucket) + 1),
             why: `Born ${born.getFullYear()}, so they are ${age} today. That goes in ${bucket}. Masking = keep the bucket, lose the birthday.`, hint: `They are ${age} years old.` };
  });
  quizRound("AGE BUCKETS", "Mask the birthday: drop this person into the right age range. This year minus the birth year is close enough.", qs,
            null, SECONDS.buckets, 75, onDone);
}

// ---------- minigame 5: Shredder Belt (reflexes) ----------
const SAFE_SCRAPS = ["VISA", "MASTERCARD", "DISCOVER", "AMEX", "32801", "45-54", "55-64", "25-34", "User 4021", "User 118"];
const PII_SCRAPS = ["Jordan Reyes", "Casey Moreau", "10 MAIN ST", "DOB 1971-01-01"];
const BELT_SECONDS = 25;
function shredderBelt(onDone) {
  clearStage("SHREDDER BELT");
  const s = game.training ? DIFFICULTY.Intern : level();
  const speed = s.beltSpeed / game.speed;               // px per frame at 60fps
  stage.appendChild(el("p", "hint", "Papers are heading to the OUTBOX. CLICK the PII to shred it. Let the safe report data through."));
  stage.appendChild(el("p", "hint warn", `Let ${s.leaks} PII papers slip through and you lose a shield.`));
  const wrap = el("div", "beltwrap");
  const belt = el("div", "belt", `<div class="treads" style="--t:${(40 / (speed * 60)).toFixed(2)}s"></div><div class="outbox">OUT<br>BOX</div><div class="counter"></div>`);
  wrap.appendChild(belt); stage.appendChild(wrap);
  const counter = belt.querySelector(".counter"), fb = el("div", "feedback"); stage.appendChild(fb);
  const st = { papers: [], leaks: 0, shredded: 0, oops: 0, ms: BELT_SECONDS * 1000, spawn: 0, over: false };
  let last = performance.now();

  function spawn() {
    const isPii = rnd() < 0.55;
    const p = el("div", "paperbit", esc(isPii ? pick([fakePii(), fakePii(), pick(PII_SCRAPS)]) : pick(SAFE_SCRAPS)));
    p.style.top = `${pick([118, 180, 242])}px`; p.style.left = `${belt.clientWidth}px`;
    p.dataset.pii = isPii ? "1" : "";
    p.onpointerdown = () => shred(p);
    belt.appendChild(p); st.papers.push(p);
  }
  function shred(p) {
    if (!p.isConnected || st.over) return;
    const x = p.offsetLeft, y = p.offsetTop; p.remove();
    if (p.dataset.pii) {
      st.shredded += 1; game.score += 50; game.good += 1; game.total += 1; play("shred");
      for (let i = 0; i < 6; i++) { const strip = el("div", "strip"); strip.style.cssText = `left:${x + i * 32}px; top:${y}px; height:44px; animation-delay:${i * 20}ms`; belt.appendChild(strip); later(600, () => strip.remove()); }
    } else {
      st.oops += 1; game.score -= 50; game.total += 1; play("wrong");
      const t = el("div", "toast", "THAT WAS REPORT DATA!"); t.style.cssText = `left:${x}px; top:${y - 24}px; color:var(--amber)`; belt.appendChild(t); later(700, () => t.remove());
    }
    updateHud();
  }
  function frame(now) {
    if (st.over || !belt.isConnected) return;
    const dt = Math.min(50, now - last); last = now;
    st.ms -= dt; st.spawn -= dt;
    if (st.spawn <= 0 && st.ms > 2000) { spawn(); st.spawn = s.beltGap; }
    for (const p of st.papers) {
      if (!p.isConnected) continue;
      p.style.left = `${p.offsetLeft - speed * dt / 16.7}px`;
      if (p.offsetLeft < 110) {                                        // reached the OUTBOX
        p.remove();
        if (p.dataset.pii) {
          st.leaks += 1; game.score -= 75; game.total += 1; play("leak");
          const t = el("div", "toast leak", "LEAK!"); belt.appendChild(t); later(700, () => t.remove());
        } else game.score += 10;                                       // safe data delivered
        updateHud();
      }
    }
    st.papers = st.papers.filter(p => p.isConnected);
    counter.textContent = `shredded ${st.shredded}   leaks ${st.leaks}/${s.leaks}   ${Math.ceil(st.ms / 1000)}s`;
    if (st.ms > 0) requestAnimationFrame(frame); else finish();
  }
  function finish() {
    st.over = true;
    const leaky = st.leaks >= s.leaks;
    if (leaky) loseShield();
    if (!game.training) { if (st.shredded >= 8) award("paper_cut"); if (st.leaks === 0 && st.oops === 0 && st.shredded >= 5) award("airtight"); }
    slamStamp(belt, leaky ? "TOO LEAKY" : "SHREDDED", leaky ? "red" : "green", "right: 300px; bottom: 110px", 40);
    fb.innerHTML = `<p>You shredded ${st.shredded} PII papers, let ${st.leaks} leak, and shredded ${st.oops} good ones by mistake. Shredding is like dropping a column: once it's gone, it can't leak.</p>`;
    if (game.shields <= 0) later(1300, onDone);
    else fb.appendChild(btnRow(stampButton("NEXT  >", "paper", onDone, "enter", "desk", true)));
  }
  requestAnimationFrame(frame);
}

// ---------- minigame 6: The Mole (boss round) ----------
function theMole(onDone) {
  clearStage("THE MOLE");
  const moles = game.training ? DIFFICULTY.Intern.moles : level().moles;
  stage.appendChild(el("p", "alert", "ALERT: a hacker slipped PII back into your clean file."));
  stage.appendChild(el("p", "hint", `Click all ${moles} bad cells before time runs out. Wrong clicks cost points.`));
  const rows = sampleN(DATA.cleanSample, 6).map(r => [...r]);
  const spots = sampleN([...Array(24).keys()], moles);
  spots.forEach(i => (rows[Math.floor(i / 4)][i % 4] = fakePii()));
  const grid = el("div", "grid", ["USER ID", "CARD TYPE", "ZIP CODE", "AGE RANGE"].map(h => `<div class="th">${h}</div>`).join("") +
    rows.flat().map((v, i) => `<div data-i="${i}">${esc(v)}</div>`).join(""));
  stage.appendChild(grid);
  const fb = el("div", "feedback"); stage.appendChild(fb);
  const st = { left: moles, misclicks: 0, over: false };
  grid.querySelectorAll("[data-i]").forEach(cell => cell.addEventListener("pointerdown", () => {
    if (cell.className || st.over) return;
    if (spots.includes(Number(cell.dataset.i))) {
      cell.className = "got"; cell.textContent = "REMOVED"; play("shred"); game.score += 100; st.left -= 1;
      if (st.left === 0) {
        stopTimer();
        if (!game.training) {
          const left = Math.floor(game.timeLeft) * 10; game.score += left; game.bonus += left;
          if (game.difficulty === "Senior Data Analyst" && st.misclicks === 0 && game.timeLeft > level().moleTime * game.speed / 2) award("exterminator");
        }
        finish();
      }
    } else { cell.className = "miss"; play("wrong"); st.misclicks += 1; game.score -= 25; }
    updateHud();
  }));
  function finish() {
    st.over = true; stopTimer();
    spots.forEach(i => { const c = grid.querySelector(`[data-i="${i}"]`); if (!c.className) c.className = "shown"; });
    game.good += moles - st.left; game.total += moles; game.moleMisclicks = st.misclicks;
    for (let i = 0; i < st.left; i++) loseShield();
    fb.innerHTML = `<p class="head" style="color:var(--${st.left ? "red" : "green"})">${st.left ? `${st.left} slipped past you.` : "Every mole found. The file is clean."}</p>`;
    if (game.training) fb.appendChild(btnRow(stampButton("NEXT  >", "paper", onDone, "enter", "desk", true)));
    else later(1500, onDone);
  }
  startTimer(fb, level().moleTime, finish);
  if (!game.training) game.bonusMax += Math.round(level().moleTime * game.speed * 10);
  if (game.training) fb.appendChild(btnRow(stampButton("SHOW ME", "amber", finish, null, "desk", true)));
}


// ---------- minigame 7: Mask Match (puzzle) ----------
// Pair each raw value with its masked twin.
const FIRST_NAMES = ["Jordan", "Casey", "Priya", "Marcus", "Elena", "Tariq", "Nora", "Luis", "Imani", "Felix"];
const LAST_NAMES = ["Reyes", "Moreau", "Okafor", "Lindqvist", "Nakamura", "Haddad", "Petrov", "Walsh", "Delgado", "Brennan"];
const STREETS = ["MAIN ST", "ORANGE AVE", "LAKE DR", "PINE ST", "CHURCH ST", "ROBINSON ST", "MILLS AVE"];
const fakeName = () => `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
const fakeStreet = () => `${10 + Math.floor(rnd() * 980)} ${pick(STREETS)}`;
const fakePhone = () => `407-555-0${100 + Math.floor(rnd() * 900)}`;
const pad2 = n => String(n).padStart(2, "0");
const edgy = age => EDGES.some(e => Math.abs(age - e) <= 1);          // ages right on a bucket edge make a confusing card
const PAIR_MAKERS = [   // each one returns [raw, masked, what happened]
  () => { let y; do y = 1945 + Math.floor(rnd() * 62); while (edgy(2026 - y)); return [`DOB ${y}-${pad2(1 + Math.floor(rnd() * 12))}-${pad2(1 + Math.floor(rnd() * 28))}`, bucketOf(2026 - y), "birthday -> age range"]; },
  () => { const zip = pick(["32801", "32803", "32806", "32789", "32792", "32812"]); return [`${fakeStreet()}, Orlando, FL ${zip}`, `ZIP ${zip}`, "address -> zip only"]; },
  () => { const [messy, clean] = pick([["visa ", "VISA"], ["Master Card", "MASTERCARD"], ["amex", "AMEX"], ["Discover ", "DISCOVER"], ["MASTER CARD", "MASTERCARD"], ["American Express", "AMEX"], ["VISA.", "VISA"], ["discover", "DISCOVER"]]); return [`"${messy}"`, clean, "messy spelling -> tidy type"]; },
  () => { const n = 100 + Math.floor(rnd() * 900); return [`${fakeName()} (customer #${n})`, `User ${n}`, "name -> user ID"]; },
];
function maskMatch(onDone) {
  clearStage("MASK MATCH");
  const s = game.training ? DIFFICULTY.Intern : level();
  const pairs = Math.min(6, s.count);                              // 4, 5 or 6 pairs
  stage.appendChild(el("p", "hint", `Flip two cards. Pair each RAW value with its MASKED twin. ${pairs} pairs on the board.`));
  stage.appendChild(el("p", "hint warn", "Red backs are the raw file. Green backs are the clean one. A pair is always one of each."));
  const made = [], seen = new Set();
  let guard = 0;
  while (made.length < pairs && guard++ < 300) {
    const [raw, masked, how] = PAIR_MAKERS[made.length % PAIR_MAKERS.length]();
    if (seen.has(masked)) continue;
    seen.add(masked); made.push({ raw, masked, how });
  }
  const cards = [];
  made.forEach((p, i) => { cards.push({ pair: i, side: "raw", text: p.raw, how: p.how }); cards.push({ pair: i, side: "masked", text: p.masked, how: p.how }); });
  const deck = sampleN(cards, cards.length);                         // shuffled
  const grid = el("div", `mm-grid ${pairs === 5 ? "five" : ""}`);
  deck.forEach(c => {
    const label = c.side === "raw" ? "RAW" : "MASKED";
    c.el = el("button", "mm-card", `<div class="inner"><div class="face front ${c.side}"><b>${label}</b><small>${c.side === "raw" ? "the messy file" : "the clean file"}</small></div><div class="face back"><small>${label}</small>${esc(c.text)}</div></div>`);
    grid.appendChild(c.el);
  });
  stage.appendChild(grid);
  const how = el("p", "mmhow", "&nbsp;"); stage.appendChild(how);
  const fb = el("div", "feedback"); stage.appendChild(fb);
  const st = { open: [], matched: 0, flips: 0, misses: 0, lock: false, over: false };
  deck.forEach(c => c.el.addEventListener("pointerdown", () => {
    if (st.over || st.lock || c.el.classList.contains("up")) return;
    c.el.classList.add("up"); play("flip"); st.flips += 1; st.open.push(c);
    if (st.open.length < 2) return;
    const [a, b] = st.open; st.open = [];
    if (a.pair === b.pair) {
      a.el.classList.add("ok"); b.el.classList.add("ok"); st.matched += 1; game.score += 80; game.good += 1; play("correct");
      how.textContent = a.how;
      if (st.matched === pairs) { stopTimer(); if (!game.training) { const left = Math.floor(game.timeLeft) * 10; game.score += left; game.bonus += left; } finish(); }
    } else {
      st.misses += 1; game.score -= 10; st.lock = true; play("wrong"); a.el.classList.add("no"); b.el.classList.add("no");
      later(750, () => { [a, b].forEach(x => x.el.classList.remove("up", "no")); st.lock = false; });
    }
    updateHud();
  }));
  function finish() {
    if (st.over) return;
    st.over = true; stopTimer();
    game.total += pairs;
    const done = st.matched === pairs;
    if (!done) { loseShield(); deck.forEach(c => c.el.classList.add("up")); }
    if (done && !game.training && st.misses === 0) award("photographic");
    fb.innerHTML = `<p class="head" style="color:var(--${done ? "green" : "red"})">${done ? `Board cleared in ${st.flips} flips.` : `Time's up with ${pairs - st.matched} pair${pairs - st.matched === 1 ? "" : "s"} left.`}</p><p>Masking keeps the answer (age range, zip, card type, user ID) and loses the person (birthday, street, name).</p>`;
    if (game.shields <= 0) later(1300, onDone); else fb.appendChild(btnRow(stampButton("NEXT  >", "paper", onDone, "enter", "desk", true)));
  }
  startTimer(fb, SECONDS.match * s.time, finish);
  if (!game.training) game.bonusMax += Math.round(SECONDS.match * s.time * game.speed * 10);
  if (game.training) fb.appendChild(btnRow(stampButton("SHOW ME", "amber", () => {
    deck.forEach(c => c.el.classList.add("up"));
    later(1500, () => deck.forEach(c => { if (!c.el.classList.contains("ok") && !st.open.includes(c)) c.el.classList.remove("up"); }));
  }, null, "desk", true)));
}

// ---------- minigame 8: Redaction Rush (action) ----------
// Black out the PII before the fax sends.
const SLOT = {            // "#" slots are PII, "$" slots are report data
  name: fakeName, phone: fakePhone, street: fakeStreet,
  ssn: () => `${digits(3)}-${digits(2)}-${digits(4)}`, card: () => `${digits(4)}-${digits(4)}-${digits(4)}-${digits(4)}`,
  dob: () => `${1950 + Math.floor(rnd() * 50)}-${pad2(1 + Math.floor(rnd() * 12))}-${pad2(1 + Math.floor(rnd() * 28))}`,
  cardtype: () => pick(["VISA", "MASTERCARD", "DISCOVER", "AMEX"]), zip: () => pick(["32801", "32803", "32806"]),
  age: () => pick(BUCKETS.slice(1)), userid: () => `User ${100 + Math.floor(rnd() * 900)}`,
};
const MEMO_LINES = [
  ["Customer ", "#name", " called from ", "#phone", " about a ", "$cardtype", " card."],
  ["The account under SSN ", "#ssn", " moved to zip ", "$zip", " last spring."],
  ["Card ", "#card", " was declined twice. The owner is ", "$age", "."],
  ["Mail the new card to ", "#street", ", attention ", "#name", "."],
  ["Report row ", "$userid", " shows a ", "$cardtype", " customer aged ", "$age", "."],
  ["Call ", "#name", " back at ", "#phone", " before Friday."],
  ["Profile ", "$userid", " still lists ", "#ssn", " in the notes field."],
  ["The refund went to card ", "#card", " for ", "#name", "."],
  ["Birthday on file is ", "#dob", ", which puts them in the ", "$age", " range."],
  ["Most of our ", "$cardtype", " customers live in zip ", "$zip", "."],
];
function redactionRush(onDone) {
  clearStage("REDACTION RUSH");
  const s = game.training ? DIFFICULTY.Intern : level();
  const need = s.count + 1;                                        // 5, 6 or 8 personal bits to find
  stage.appendChild(el("p", "hint", "A memo is about to go out by fax. Tap every name, SSN, phone, card number, street and birthday to black it out."));
  stage.appendChild(el("p", "hint warn", "Card types, zips, age ranges and user IDs are report data. Leave those alone."));
  const fax = el("div", "card fax slide", `<div class="faxhead"><b>FAX</b><span>TO: Vendor Support</span><span>FROM: Front Desk</span><span class="pages">PAGE 1 OF 1</span></div><p class="memo-body"></p>`);
  const body = fax.querySelector(".memo-body"), toks = [];
  const addTok = (text, pii) => { const t = el("span", "tok", esc(text)); t.dataset.pii = pii ? "1" : ""; body.appendChild(t); toks.push(t); };
  let piiCount = 0;
  for (const line of sampleN(MEMO_LINES, MEMO_LINES.length)) {
    if (piiCount >= need) break;
    for (const part of line) {
      if (part[0] === "#" || part[0] === "$") { addTok(SLOT[part.slice(1)](), part[0] === "#"); if (part[0] === "#") piiCount += 1; }
      else part.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) body.appendChild(document.createTextNode(w)); else addTok(w, false); });
    }
    body.appendChild(document.createElement("br"));
  }
  stage.appendChild(fax);
  const sendRow = btnRow(stampButton("SEND THE FAX  >", "red", () => finish(), "enter", "desk", true)); stage.appendChild(sendRow);
  const fb = el("div", "feedback"); stage.appendChild(fb);
  const st = { over: false };
  toks.forEach(t => t.addEventListener("pointerdown", () => {
    if (st.over) return;
    const on = t.classList.toggle("redacted"), pii = !!t.dataset.pii;
    if (pii) { game.score += on ? 60 : -60; play(on ? "marker" : "paper"); }
    else { game.score += on ? -30 : 30; play(on ? "wrong" : "paper"); if (on) { const n = el("span", "oops", "report data!"); t.appendChild(n); later(700, () => n.remove()); } }
    updateHud();
  }));
  function finish() {
    if (st.over) return;
    st.over = true; stopTimer(); sendRow.remove();
    const pii = toks.filter(t => t.dataset.pii), done = pii.filter(t => t.classList.contains("redacted")).length, leaks = pii.length - done;
    const oops = toks.filter(t => !t.dataset.pii && t.classList.contains("redacted")).length;
    pii.forEach(t => { if (!t.classList.contains("redacted")) t.classList.add("leak"); });
    game.good += done; game.total += pii.length + oops;
    if (leaks >= Math.max(1, s.leaks - 1)) loseShield();
    if (!game.training && leaks === 0) { const left = Math.floor(game.timeLeft) * 10; game.score += left; game.bonus += left; }
    if (!game.training && leaks === 0 && oops === 0) award("blackout");
    slamStamp(fax, leaks ? "LEAKED" : "SENT CLEAN", leaks ? "red" : "green", "right: 24px; top: 14px", 30); play(leaks ? "leak" : "stamp");
    fb.innerHTML = `<p>${done} of ${pii.length} personal bits blacked out, ${oops} report word${oops === 1 ? "" : "s"} redacted by mistake.${leaks ? " The red ones just went out on the fax." : " Nothing personal left the building."}</p>`;
    if (game.shields <= 0) later(1300, onDone); else fb.appendChild(btnRow(stampButton("NEXT  >", "paper", onDone, "enter", "desk", true)));
    updateHud();
  }
  startTimer(fb, SECONDS.redact * s.time, finish);
  if (!game.training) game.bonusMax += Math.round(SECONDS.redact * s.time * game.speed * 10);
  if (game.training) fb.appendChild(btnRow(stampButton("SHOW ME", "amber", () => toks.forEach(t => { if (t.dataset.pii) t.classList.add("peek"); }), null, "desk", true)));
}

const MINIGAMES = [
  ["pii", "PII or Not?", piiOrNot], ["triage", "Column Triage", columnTriage], ["birthday", "Birthday Check", birthdayCheck],
  ["buckets", "Age Buckets", ageBuckets], ["match", "Mask Match", maskMatch], ["shredder", "Shredder Belt", shredderBelt],
  ["redact", "Redaction Rush", redactionRush], ["mole", "The Mole", theMole],
];
const LESSONS = {
  pii: "PII means Personally Identifiable Information. It's anything that can point to ONE specific person, like your name, address or Social Security Number. Stuff that millions of people share, like a favorite color, is not PII. Rule of thumb: could a stranger use this to find you?",
  triage: "Before you share data, look at every column and ask two questions. Does the report need it? Is it personal? If it's not needed, DROP it. If it's needed AND personal, MASK it by keeping only a safe piece. If it's needed and safe, KEEP it. Grown-ups call this data minimization.",
  birthday: "Real data is messy. In our file someone dragged the dates down in Excel and created birthdays in the year 9999! Cleaning data means catching values that can't be true: dates in the future, people over 110, or days that don't exist like February 30.",
  buckets: "Masking turns something personal into something safe that still answers the question. A birthday is PII, but '35-44' is shared by millions of people. To find the bucket: work out their age, then find the range it fits in.",
  shredder: "Sometimes there's no time to think. Learn to spot PII by its shape: 3-2-4 digits is an SSN, 16 digits is a card, 10 digits is a phone. Shred those. Card types, zips and age ranges are report data, let them pass.",
  match: "Masking is a swap: something personal goes out, something safe that still answers the question comes in. A birthday becomes an age range. A street address becomes a zip code. A name becomes a user ID. If you can spot the swap, you understand masking.",
  redact: "Redaction is the oldest trick in privacy: a black marker over anything personal before a document leaves the building. Names, SSNs, phones, card numbers, street addresses and birthdays go black. Report data like card types, zips and age ranges stays readable.",
  mole: "Even after cleaning, always scan the final file. Attackers and plain mistakes can sneak PII back in. Security people call this verification: trust, but check. Look for anything shaped like an SSN, card or phone.",
};
// How to play each game, shown on a card right before it starts (skippable).
const TUTORIALS = {   // one line of what to do, a drawn example, and the keys. Short on purpose.
  pii:      { what: "One fact per card. Could it point at ONE person? Then it's PII.", keys: "P = PII, S = SAFE. Beat the fuse." },
  triage:   { what: "One column per card. KEEP the useful, DROP the personal, MASK the in-between.", keys: "K = KEEP, D = DROP, M = MASK." },
  birthday: { what: "REAL if a person could have that birthday. BROKEN if nobody could.", keys: "R = REAL, B = BROKEN." },
  buckets:  { what: "Subtract the years, pick the age range. The range goes in the report, the birthday never does.", keys: "Three buckets to pick from. 1, 2 or 3." },
  shredder: { what: "Papers ride to the OUTBOX. Tap the personal ones to shred them. Let report data through.", keys: "Mouse or finger. 25 seconds." },
  mole:     { what: "Someone slipped PII back into the CLEAN file. Tap every cell that shouldn't be there.", keys: "Mouse or finger. Misses cost a shield." },
  redact:   { what: "Black out every name, SSN, phone and card number in the memo before the fax sends.", keys: "Tap a word to redact it. Tap again to undo." },
  match:    { what: "Flip two cards. Pair each raw value with its masked twin. Clear the board before the clock.", keys: "Mouse or finger. Fewer flips, more points." },
};
// Little drawn examples for the how-to cards. Plain HTML, styled by the current look.
const PIC = {
  card: (label, big, small = "") => `<div class="mcard"><small>${label}</small><b>${big}</b>${small ? `<i>${small}</i>` : ""}</div>`,
  btn: (text, color, hit = false) => `<span class="mbtn ${hit ? "hit" : ""}" style="--c:var(--${color})">${text}</span>`,
  note: text => `<span class="mnote">${text}</span>`,
  arrow: () => `<span class="marrow">&rarr;</span>`,
  row: (...parts) => `<div class="mrow">${parts.join("")}</div>`,
};
function howtoPic(key) {
  const { card, btn, note, arrow, row } = PIC;
  switch (key) {
    case "pii": return row(card("IS THIS PII?", "Your full name"), arrow(), btn("[P] PII", "red", true), btn("[S] SAFE", "green"), note("points at one person"))
      + row(card("IS THIS PII?", "Today's weather"), arrow(), btn("[P] PII", "red"), btn("[S] SAFE", "green", true), note("millions share it"));
    case "triage": return row(card("COLUMN", "SSN", "489-36-8350"), arrow(), btn("DROP", "red", true), note("the report never needs it"))
      + row(card("COLUMN", "Address", "10 MAIN ST, Orlando, FL 32801"), arrow(), btn("MASK", "blue", true), note("keep only the zip"))
      + row(card("COLUMN", "Card Type", "VISA"), arrow(), btn("KEEP", "green", true), note("the report needs it, and it's safe"));
    case "birthday": return row(card("DOB", "1985-07-14"), arrow(), btn("[R] REAL", "green", true), note("a normal birthday"))
      + row(card("DOB", "1899-02-30"), arrow(), btn("[B] BROKEN", "red", true), note("February never has a 30th"));
    case "buckets": return row(card("BORN", "1971-03-09"), note("2026 - 1971 = 55"), arrow(), btn("45-54", "ink"), btn("55-64", "green", true), btn("65+", "ink"));
    case "shredder": return `<div class="mbelt"><div class="mout">OUT<br>BOX</div>
        <div class="mbit bad" style="left:90px;top:14px">Jane Doe<em>tap = shred</em></div>
        <div class="mbit ok" style="left:260px;top:56px">VISA<em>let it through</em></div>
        <div class="mbit bad" style="left:400px;top:12px">489-36-8350<em>tap = shred</em></div></div>`;
    case "mole": { const cells = ["User 118", "VISA", "32801", "45-54", "User 119", "AMEX", "407-555-0199", "35-44", "User 120", "DISCOVER", "32801", "Unknown"];
      return `<div class="mgrid">${cells.map(c => `<span class="${/\d{3}-\d{3}-\d{4}/.test(c) ? "leak" : ""}">${c}</span>`).join("")}</div>${note("one of these is not clean. Tap it.")}`; }
    case "redact": return `<div class="mmemo">Customer <span class="word hit">Robert Aragon</span> called from <span class="word hit">407-555-0142</span> about his <span class="word">VISA</span> card. He lives in zip <span class="word">32801</span> and is <span class="word">45-54</span>.</div>${note("black bars = redacted. The plain words are safe.")}`;
    case "match": return row(card("RAW", "1971-03-09"), note("pairs with"), card("MASKED", "55-64"), note("&nbsp; a birthday becomes an age range"))
      + row(card("RAW", "10 MAIN ST, Orlando"), note("pairs with"), card("MASKED", "32801"), note("&nbsp; an address becomes a zip"));
  }
  return "";
}
function tutorial(key, onDone) {                 // the how-to card. Skippable, and you can turn them all off from the desk
  const [, name] = MINIGAMES.find(m => m[0] === key);
  const seenThisRun = ["Story", "Overtime"].includes(game.mode) && game.seenTut.has(key);   // Story only repeats a level on a retry
  if (save.tutorials === false || seenThisRun) return onDone();
  game.seenTut.add(key);
  clearStage("HOW TO PLAY");
  const t = TUTORIALS[key];
  stage.appendChild(el("div", "card howto slide", `<small>HOW TO PLAY</small><h2>${name}</h2><p class="what">${t.what}</p><div class="pic">${howtoPic(key)}</div><p class="keys">${t.keys}</p>`));
  play("paper");
  const skipAll = () => { save.tutorials = false; writeSave(); onDone(); };
  stage.appendChild(btnRow(stampButton("GOT IT, START  >", "green", onDone, "enter"), stampButton("SKIP TUTORIALS", "faded", skipAll, null, "desk", true)));
  stage.appendChild(el("p", "hint small", "Skipping turns the how-to cards off for good. Turn them back on from the desk."));
}
const tut = key => { const [, , fn] = MINIGAMES.find(m => m[0] === key); return onDone => tutorial(key, () => fn(onDone)); };

// ---------- the modes ----------
function beginRun(mode, training = false) {
  Object.assign(game, { mode, score: 0, good: 0, total: 0, training, speed: 1, shields: level().shields, started: Date.now(), moleMisclicks: null, seenTut: new Set(),
                        streak: 0, fresh: [], bonus: 0, bonusMax: 0, level: 0, mapLevel: 0, retries: 0 });
  updateHud();
}
function runSequence(steps, onFinish) {
  const step = i => {
    if (game.shields <= 0 && !game.training) onFinish(false);
    else if (i < steps.length) steps[i](() => step(i + 1));
    else onFinish(true);
  };
  step(0);
}
function gradeFor(won) {
  // Score the shift out of 100 and turn it into a grade with a job title. Overtime is graded on levels.
  const acc = game.total ? Math.round(100 * game.good / game.total) : 0;
  const speed = game.bonusMax ? Math.round(100 * game.bonus / game.bonusMax) : null;
  const kept = Math.round(100 * Math.max(0, game.shields) / level().shields);
  let points = null, grade;
  if (game.mode === "Overtime") grade = OVERTIME_GRADES.find(([need]) => game.level >= need)[1];
  else if (!won) { points = 0; grade = "F"; }
  else { points = speed === null ? Math.round(acc * 0.8 + kept * 0.2) : Math.round(acc * 0.6 + speed * 0.25 + kept * 0.15); grade = GRADES.find(([need]) => points >= need)[1]; }
  const [, , title, line] = GRADES.find(g => g[1] === grade);
  return { grade, title, line, acc, points, meters: [["Accuracy", acc], ["Speed", speed], ["Shields", kept]] };
}

function briefing(onDone) {
  clearStage("BRIEFING");
  const memo = el("div", "card memo slide", `<h2>MEMO</h2><div class="meta">TO: ${esc(game.name)} &nbsp;&nbsp; FROM: Your Manager &nbsp;&nbsp; RE: The card report</div><pre class="typing"></pre><div class="ring"></div><div class="btns"></div>`);
  stage.appendChild(memo); stage.appendChild(el("p", "skip", "(space to skip)"));
  const rules = level().refill ? `You have ${level().shields} shields. Every bad call costs one. You're new, so they refill after every level, and if you lose them all you can try that level again.`   // Intern
    : level().retry ? `You have ${level().shields} shields for the whole shift. Every bad call costs one. Lose them all and it's your call: try that level again, or game over.`                          // Professional
    : `You have ${level().shields} shields and no second tries. Every bad call costs one. Lose them all and we are the next headline.`;                                                                // Senior Data Analyst
  const message = `Welcome aboard, ${game.name}.\n\nAttached is a file with ${DATA.rows.toLocaleString()} customers. I need to know how many use Visa, MasterCard, Discover and AmEx, their age ranges and their zip codes.\n\nProblem: the file is loaded with names, SSNs, card numbers and phones. Nothing personal leaves this building. Clean it first.\n\n${rules} Be quick, the clock pays bonus points.\n\nWarm up on the PII quiz, then open the file.`;
  const pre = memo.querySelector("pre"), btns = memo.querySelector(".btns");
  let n = 0, done = false;
  const finishTyping = () => { if (done) return; done = true; pre.textContent = message; pre.classList.remove("typing"); delete game.keys[" "];
    btns.appendChild(stampButton("LET'S GO  >", "ink", onDone, "enter", "card")); };
  const type = () => { if (done) return; n += 2; pre.textContent = message.slice(0, n); if (n % 6 === 0) play("type"); n < message.length ? later(14, type) : finishTyping(); };
  game.keys[" "] = finishTyping;
  type();
}
const interlude = (text, label = "NEXT  >") => onDone => {
  clearStage("NOTE");
  stage.appendChild(sticky(text, "big", pick([-5, -3, 3])));
  stage.appendChild(btnRow(stampButton(label, "paper", onDone, "enter", "desk")));
  play("paper");
};
function cleaningLog(onDone) {
  clearStage("SCRUBBING THE FILE");
  const paper = el("div", "card log slide", "<h2>CLEANING LOG</h2>"); stage.appendChild(paper);
  const go = el("div", "btns"); stage.appendChild(go);
  const steps = [["Skipped the junk header row", "green"], [`Gave ${DATA.rows.toLocaleString()} customers a plain User ID`, "green"],
    ["Kept Card Type, tidied the spelling", "green"], ["Address  ->  Zip Code only", "blue"], ["Date of birth  ->  Age Range", "blue"],
    [`Flagged ${DATA.ages.Unknown.toLocaleString()} impossible birthdays as Unknown`, "amber"], ["Shredded: Name, SSN, Card Number, Expire Date, Phone", "red"]];
  let i = 0;
  const line = () => {
    if (i < steps.length) { const p = el("p", "", `[x]  ${steps[i][0]}`); p.style.color = `var(--${steps[i][1]})`; paper.appendChild(p); play("type"); i += 1; later(450, line); }
    else { slamStamp(paper, "DONE?", "ink", "right: 40px; bottom: 30px", 26); go.appendChild(stampButton("NOW SHRED THE SCRAPS  >", "red", onDone, "enter")); }
  };
  line();
}

// ---------- results ----------
function results(won, detail = "") {
  stopTimer();
  const { grade: rank, title, line, acc, points, meters } = gradeFor(won), seconds = (Date.now() - game.started) / 1000, mode = game.mode;
  clearStage("END OF SHIFT");
  const fresh = [...game.fresh];                               // badges earned mid-run
  const earn = (b, when = true) => { if (when && unlock(b)) fresh.push(b); };
  if (mode !== "Academy") { addScore(mode, rank, seconds, detail); earn("clocked_in"); earn("veteran", save.scores.length >= 10); earn("midnight_oil", new Date().getHours() >= 23); }
  if (mode === "Story" && won) {
    earn("first_shift"); earn("senior", game.difficulty === "Senior Data Analyst"); earn("high_roller", game.score >= 5000);
    if (!save.storyWins.includes(game.difficulty)) { save.storyWins.push(game.difficulty); writeSave(); }
    earn("triple_threat", save.storyWins.length >= 3);
  }
  earn("case_closed", mode === "Daily Case" && won);
  earn("overtime_pay", mode === "Overtime" && game.level >= 5);
  earn("overtime10", mode === "Overtime" && game.level >= 10);
  earn("flawless", rank === "S" || rank === "S+");
  earn("framed", rank === "S+");
  earn("mole_hunter", game.moleMisclicks === 0 && won);
  const meterHtml = meters.map(([l, v]) => `<div class="meter"><span>${l}</span><i><b style="width:${v ?? 0}%"></b></i><em>${v === null ? "not timed" : v + "%"}</em></div>`).join("")
    + (points !== null ? `<p class="points">Shift score  ${points}/100</p>` : "");

  const cardColors = { VISA: "blue", MASTERCARD: "red", DISCOVER: "amber", AMEX: "green" };
  const bar = (title, counts, colorFor) => { const max = Math.max(...Object.values(counts)); return `<div class="card chart"><h4>${title}</h4>` +
    Object.entries(counts).map(([k, v]) => `<div class="bar-row"><span class="lbl">${k}</span><span class="bar" style="--c:var(--${colorFor(k)})" data-w="${(v / max) * 100}"></span><span>${v.toLocaleString()}</span></div>`).join("") + "</div>"; };
  const report = mode === "Story" && won
    ? `<h2>MANAGER'S REPORT</h2><div class="charts">${bar("Customers by card type", DATA.cards, k => cardColors[k])}${bar("Customers by age range", DATA.ages, k => k === "Unknown" ? "faded" : "green")}</div>
       <p class="note">PII scan: 0 hits. ${Object.entries(DATA.zips).map(([z, n]) => `Zip ${z}: ${n.toLocaleString()} customers.`).join(" ")}</p>`
    : won ? "" : `<h2>NO REPORT TODAY</h2><p>Too much got out. No clean file was saved.</p>`;
  const badges = fresh.map(b => `<p class="newbadge">NEW BADGE: ${BADGES[b][0]}<span>${BADGES[b][1]}</span></p>`).join("");
  stage.innerHTML = `<div class="results">
      <div class="card verdict" id="verdict"><small>${mode.toUpperCase()}</small>
        <div class="big waiting" id="grade" style="color:var(--${rank === "F" ? "red" : "ink"})">?</div><p class="title">${title}</p><p>${line}</p>
        <div class="stats">Score        ${game.score}\nGood calls   ${game.good}/${game.total}  (${acc}%)\nShields      ${Math.max(0, game.shields)}/${level().shields}\nTime         ${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}${detail ? "\n" + esc(detail) : ""}</div>
        <div class="meters">${meterHtml}</div>
        <div class="btns" id="again"></div></div>
      <div class="report">${report}${badges}${boardHtml(mode, 5, true)}</div></div>`;
  const verdict = document.getElementById("verdict");
  const stampText = rank === "S+" || rank === "S" ? "PROMOTED" : won && rank !== "D" ? "CLEARED" : won ? "PROBATION" : "BREACHED";
  play("drum");                                                // drumroll... the grade shows up a beat later
  later(800, () => {
    const g = document.getElementById("grade"); if (!g) return;
    g.textContent = rank; g.classList.remove("waiting"); g.classList.add("reveal");
    play(won ? "win" : "lose"); if (won && "SA".includes(rank[0])) later(300, () => confetti(verdict));
  });
  later(1150, () => slamStamp(verdict, stampText, won ? "green" : "red", "right: 16px; top: 24px", 34));
  if (fresh.length) later(900, () => play("badge"));
  const replay = { Story: story, Practice: practicePick, "Daily Case": dailyCase, Overtime: overtime }[mode] || menu;
  document.getElementById("again").append(stampButton("PLAY AGAIN", "green", replay, "enter", "card", true), stampButton("MENU", "ink", menu, "escape", "card", true));
  later(80, () => document.querySelectorAll(".bar").forEach(b => (b.style.width = `${b.dataset.w * 1.4}px`)));
}
function boardHtml(mode, rows, mini = false) {
  const top = topScores(mode, rows);
  const head = mini ? ["#", "Name", "Score", "Rank", "Level", "Detail", "Time"] : ["#", "Name", "Score", "Rank", "Level", "Detail", "Time", "Date"];
  const body = top.map((r, i) => `<tr><td>${i + 1}</td><td class="name">${esc(r.name)}</td><td>${r.score}</td><td class="rank ${r.rank}">${r.rank}</td><td>${esc(r.difficulty.split(" ")[0])}</td><td>${esc(r.detail || "")}</td><td>${r.time}</td>${mini ? "" : `<td>${r.date}</td>`}</tr>`).join("");
  return `<div class="card board ${mini ? "mini" : ""}"><h4>${mode.toUpperCase()} LEADERBOARD</h4>${top.length ? `<table><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table>` : `<p class="empty">No shifts worked yet. Be the first.</p>`}</div>`;
}

// ---------- the world map (Story mode) ----------
// Between levels the shift shows up as an island map. The path fills in dot by dot,
// the analyst hops to the next level and the Vault waits at the end. Every level has
// its own landmark, and small loops keep the island moving. Same numbers as modes.py.
const MAP_W = 960, MAP_H = 440;
const STORY_LEVELS = [   // minigame, name on the map, the manager's note for that level
  ["pii", "PII OR NOT?", "First stop, the warm-up quiz. Clear every level and you reach the Vault."],
  ["triage", "COLUMN TRIAGE", "Warm-up done. Now the real file. Every column, one call each."],
  ["birthday", "BIRTHDAY CHECK", "IT says some of the birthdays look... impossible. Check them before you trust them."],
  ["buckets", "AGE BUCKETS", "Those birthdays can't go out as is. Mask them into age ranges."],
  ["match", "MASK MATCH", "Quick check before we clean the file. Can you tell raw from masked?"],
  ["shredder", "SHREDDER BELT", "The file is scrubbed. The paper scraps are not. Shred anything personal."],
  ["redact", "REDACTION RUSH", "The front desk is faxing a memo to a vendor. Black out anything personal before it sends."],
  ["mole", "THE MOLE", "Security flagged something in the CLEAN file. Go look. Now."],
];
// spot 0 is HQ, 1 to 7 are the levels, 8 is the Vault (the boss)
const MAP_NODES = [[118, 338], [214, 262], [330, 334], [424, 226], [300, 150], [452, 104], [598, 168], [652, 306], [858, 236]];
const MAP_BENDS = [[140, 270], [300, 250], [440, 330], [400, 150], [360, 80], [540, 70], [690, 210], [770, 350]];   // each leg bends toward its handle
const MAP_TAGS = [[0, 24, "c"], [0, 30, "c"], [0, 30, "c"], [24, 0, "w"], [0, 30, "c"], [0, 30, "c"], [-28, 30, "c"], [-20, 32, "c"], [0, 30, "c"]];
const ISLAND = [[60, 300], [52, 200], [96, 120], [190, 70], [300, 60], [380, 40], [500, 44], [610, 62], [700, 110], [735, 200],
                [750, 290], [720, 372], [610, 398], [480, 392], [380, 410], [250, 400], [140, 404], [76, 370]];
const VAULT_ISLAND = [[800, 160], [850, 112], [915, 122], [944, 200], [932, 292], [880, 332], [812, 318], [790, 250]];
const LAKE = [520, 300, 50, 26];
const BRIDGE = [0.42, 0.72];   // how far along the last leg the bridge starts and ends
const SKIN = "#efc39b";

// where everything sits. LANDMARKS has one picture for each level, in order.
const LANDMARKS = [["booth", 172, 250], ["columns", 268, 348], ["cake", 366, 252], ["buckets", 246, 164], ["cards", 516, 150], ["mill", 652, 152],
                   ["tower", 606, 312]];
const HILLS = [[196, 128, 84, 46], [250, 112, 64, 34], [146, 156, 58, 30]];
const TREES = [[102, 238], [130, 180], [508, 204], [464, 376], [560, 380]];
const PALMS = [[80, 214], [70, 252], [152, 382], [222, 388], [426, 388], [704, 186], [718, 252], [566, 84], [322, 86], [906, 146]];
const BUSHES = [[204, 334], [356, 296], [590, 376], [696, 150], [404, 70], [926, 252]];
const ROCKS = [[46, 352], [300, 428], [694, 80], [762, 210], [716, 406], [262, 40]];
const TUFTS = [[112, 268], [150, 214], [184, 200], [250, 234], [300, 214], [352, 362], [408, 372], [350, 204], [330, 250], [486, 246], [548, 240],
               [476, 164], [524, 100], [590, 240], [536, 372], [636, 372], [690, 346], [700, 222], [404, 130], [256, 196], [200, 100], [470, 64],
               [620, 100], [836, 148], [892, 214], [822, 250], [120, 122], [684, 282]];
const FLOWERS = [[140, 246, "red"], [276, 238, "amber"], [342, 222, "card"], [486, 176, "red"], [556, 252, "amber"], [612, 360, "card"],
                 [402, 350, "red"], [232, 318, "card"], [686, 236, "amber"], [880, 142, "red"], [828, 226, "card"], [164, 152, "amber"],
                 [380, 110, "card"], [604, 124, "red"]];
const WAVES = [[34, 100], [300, 20], [430, 16], [640, 26], [790, 66], [930, 76], [766, 150], [20, 330], [40, 420], [214, 428], [420, 430], [610, 426],
               [748, 362], [944, 332], [868, 428]];
const GLINTS = [[26, 160], [318, 30], [548, 22], [704, 46], [774, 112], [942, 110], [24, 388], [336, 432], [546, 432], [866, 356], [948, 288],
                [772, 254]];
const MOLEHILLS = [[926, 198], [846, 302], [892, 306]];
const FLOATS = [["scrap", 752, 394], ["scrap", 858, 380], ["scrap", 838, 428], ["buoy", 748, 84]];

// the parts that blink, flap or move: picture, x, y, tags
const FRAMES = [["fountain_a", 520, 301, "fountain_a"], ["fountain_b", 520, 301, "fountain_b"], ["flame_a", 361, 221, "flame_a"],
                ["flame_b", 361, 221, "flame_b"], ["flame_a", 366, 221, "flame_b"], ["flame_b", 366, 221, "flame_a"],
                ["flame_a", 371, 221, "flame_a"], ["flame_b", 371, 221, "flame_b"], ["puff1", 669, 103, "puff1"], ["puff2", 674, 93, "puff2"],
                ["puff3", 681, 81, "puff3"], ["lamp", 606, 260.5, "lamp"], ["sig1", 606, 312, "sig1"], ["sig2", 606, 312, "sig2"],
                ["sig3", 606, 312, "sig3"], ["hq_flag_a", 141, 258, "hq_flag_a"], ["hq_flag_b", 141, 258, "hq_flag_b"],
                ["hq_lit", 112, 297, "hq_lit"], ["mole_peek", 926, 198, "peek0"], ["mole_up", 926, 198, "mole0"], ["mole_peek", 846, 302, "peek1"],
                ["mole_up", 846, 302, "mole1"], ["mole_peek", 892, 306, "peek2"], ["mole_up", 892, 306, "mole2"], ["boat", 0, 0, "boat"],
                ["fin_r", 0, 0, "fin fin_r"], ["fin_l", 0, 0, "fin fin_l"]];
const SKY = [["gull_a", 0, 60, "gulls flap_a"], ["gull_b", 0, 60, "gulls flap_b"], ["gull_b", 26, 74, "gulls flap_a"],
             ["gull_a", 26, 74, "gulls flap_b"], ["gull_a", -22, 84, "gulls flap_a"], ["gull_b", -22, 84, "gulls flap_b"],
             ["plane_up", 0, 0, "plane plane_up"], ["plane_level", 0, 0, "plane plane_level"], ["plane_down", 0, 0, "plane plane_down"]];

// The pictures. Each one is a list of shapes drawn around its own (0, 0):
//   ["oval" or "box", x0, y0, x1, y1, fill, outline, width]
//   ["line", points, color, width]    ["poly", points, fill, outline, width]
//   ["text", x, y, words, color, size]
// Colors are names from mapColors(), so every look paints its own island.
const ART = {
  tree: [["oval", -9, -3, 9, 3, "shade", null, 0], ["box", -2, -11, 2, 0, "wood", null, 0], ["oval", -10, -30, 10, -9, "tree", "coast", 1.5],
         ["oval", -6, -26, -1, -21, "leaf", null, 0]],
  palm: [["oval", -8, -2, 9, 3, "shade", null, 0], ["line", [0, 0, 1, -7, 3, -13, 6, -18], "wood", 3]],
  palm_top: [["line", [6, -18, 0, -23, -7, -21], "tree", 3], ["line", [6, -18, 2, -26, -3, -30], "tree", 3],
             ["line", [6, -18, 9, -27, 14, -30], "tree", 3], ["line", [6, -18, 13, -22, 19, -19], "tree", 3],
             ["line", [6, -18, 11, -15, 14, -9], "tree", 3], ["line", [6, -18, 1, -16, -3, -11], "tree", 3],
             ["oval", 3.5, -19.5, 8.5, -14.5, "wood", null, 0]],
  bush: [["oval", -9, -2, 10, 3, "shade", null, 0], ["oval", -8, -9, 1, 1, "tree", "coast", 1.5], ["oval", -2, -12, 9, 1, "tree", "coast", 1.5],
         ["oval", 0, -9, 4, -6, "leaf", null, 0]],
  rock: [["poly", [-7, 1, -5, -5, 0, -7, 5, -4, 7, 1], "steel", "ink", 1.5], ["line", [-2, -4, 1, -5], "card", 1.5]],
  lily: [["oval", -4, -2, 4, 2, "tree", "coast", 1]],
  molehill: [["poly", [-11, 1, -9, -4, -5, -8, 0, -9, 5, -8, 9, -4, 11, 1], "dirt", "ink", 1.5], ["oval", -5, -10.5, 5, -6, "ink", null, 0]],
  mole_peek: [["oval", -4, -13, 4, -6.5, "fur", "ink", 1], ["oval", -2.6, -11.2, -1.2, -9.8, "card", null, 0],
              ["oval", 1.2, -11.2, 2.6, -9.8, "card", null, 0]],
  mole_up: [["oval", -5.5, -21, 5.5, -6.5, "fur", "ink", 1], ["oval", -3, -17.5, -1.2, -15.7, "card", null, 0],
            ["oval", 1.2, -17.5, 3, -15.7, "card", null, 0], ["oval", -2, -14.5, 2, -11.5, "pink", "ink", 1],
            ["oval", -8.5, -10.5, -4, -7, "pink", "ink", 1], ["oval", 4, -10.5, 8.5, -7, "pink", "ink", 1]],
  booth: [["oval", -20, -3, 20, 4, "shade", null, 0], ["box", -14, -24, 14, 0, "card", "ink", 1.5], ["box", -9, -18, 9, -8, "window", "ink", 1],
          ["poly", [-18, -24, 18, -24, 14, -32, -14, -32], "red", null, 0], ["poly", [-10, -24, -3.5, -24, -3, -32, -8, -32], "card", null, 0],
          ["poly", [3.5, -24, 10, -24, 8, -32, 3, -32], "card", null, 0], ["line", [-18, -24, 18, -24, 14, -32, -14, -32, -18, -24], "ink", 1.5],
          ["line", [0, -32, 0, -36], "ink", 2], ["oval", -8, -51, 8, -35, "amber", "ink", 1.5], ["text", 0, -43, "?", "ink", 8]],
  columns: [["oval", -24, -3, 24, 4, "shade", null, 0], ["box", -22, -4, 22, 0, "paper", "ink", 1.5], ["box", -18, -30, -10, -4, "card", "ink", 1.5],
            ["line", [-14, -27, -14, -7], "faded", 1], ["box", -20, -34, -8, -30, "green", "ink", 1.5], ["box", -4, -24, 4, -4, "card", "ink", 1.5],
            ["line", [0, -21, 0, -7], "faded", 1], ["box", -6, -28, 6, -24, "blue", "ink", 1.5], ["box", 10, -14, 18, -4, "card", "ink", 1.5],
            ["line", [14, -11, 14, -7], "faded", 1], ["poly", [8, -17, 19, -21, 21, -17, 10, -13], "red", "ink", 1.5]],
  cake: [["oval", -18, -3, 18, 4, "shade", null, 0], ["oval", -17, -5, 17, 3, "paper", "ink", 1.5], ["box", -13, -15, 13, -1, "pink", "ink", 1.5],
         ["box", -13, -15, 13, -11, "card", "ink", 1.5], ["box", -8, -25, 8, -15, "pink", "ink", 1.5], ["box", -8, -25, 8, -21, "card", "ink", 1.5],
         ["line", [-5, -25, -5, -31], "red", 2], ["line", [0, -25, 0, -31], "blue", 2], ["line", [5, -25, 5, -31], "red", 2],
         ["line", [15, -12, 19, -26], "ink", 1], ["box", 12, -38, 38, -26, "paper", "ink", 1], ["text", 25, -32, "9999", "red", 7]],
  flame_a: [["poly", [0, -7, 2.5, -2.5, 0, 0.5, -2.5, -2.5], "amber", "ink", 1]],
  flame_b: [["poly", [1, -6, 2.8, -2, 0, 0.5, -2, -2.5], "glow", "ink", 1]],
  buckets: [["oval", -26, -3, 26, 4, "shade", null, 0], ["line", [0, -14, 0, -24], "ink", 2], ["box", -17, -36, 17, -24, "paper", "ink", 1],
            ["text", 0, -30, "18-24", "ink", 7], ["line", [-23, -13, -21, -20, -13, -20, -11, -13], "ink", 1],
            ["poly", [-24, -13, -10, -13, -12, 0, -22, 0], "window", "ink", 1.5], ["oval", -24, -15.5, -10, -10.5, "card", "ink", 1.5],
            ["line", [-6, -13, -4, -20, 4, -20, 6, -13], "ink", 1], ["poly", [-7, -13, 7, -13, 5, 0, -5, 0], "window", "ink", 1.5],
            ["oval", -7, -15.5, 7, -10.5, "card", "ink", 1.5], ["line", [11, -13, 13, -20, 21, -20, 23, -13], "ink", 1],
            ["poly", [10, -13, 24, -13, 22, 0, 12, 0], "window", "ink", 1.5], ["oval", 10, -15.5, 24, -10.5, "card", "ink", 1.5]],
  cards: [["oval", -19, -3, 19, 4, "shade", null, 0], ["poly", [-17, -23, -4, -26, -1, -5, -14, -2], "card", "ink", 1.5],
          ["line", [-13, -19, -6.5, -20.5], "faded", 1.5], ["line", [-12.3, -14, -5.8, -15.5], "faded", 1.5],
          ["line", [-11.6, -9, -7, -10], "faded", 1.5], ["poly", [4, -26, 17, -23, 14, -2, 1, -5], "card", "ink", 1.5],
          ["line", [6.5, -20.5, 13, -19], "ink", 3], ["line", [5.8, -15.5, 12.3, -14], "ink", 3], ["line", [5.1, -10.5, 9.5, -9.5], "ink", 3]],
  mill: [["oval", -27, -3, 27, 5, "shade", null, 0], ["box", 13, -40, 21, 0, "red", "ink", 1.5], ["box", 11, -43, 23, -39, "ink", "ink", 1],
         ["box", -21, -22, 13, 0, "steel", "ink", 1.5],
         ["poly", [-21, -22, -21, -31, -12.5, -22, -12.5, -31, -4, -22, -4, -31, 4.5, -22, 4.5, -31, 13, -22], "paper", "ink", 1.5],
         ["box", -17, -16, 9, -12, "ink", null, 0], ["line", [-14, -12, -14, -4], "card", 2], ["line", [-10, -12, -10, -6], "card", 2],
         ["line", [-6, -12, -6, -3], "card", 2], ["line", [-2, -12, -2, -7], "card", 2], ["line", [2, -12, 2, -4], "card", 2],
         ["line", [6, -12, 6, -6], "card", 2]],
  puff1: [["oval", -3.5, -3.5, 3.5, 3.5, "smoke", null, 0]],
  puff2: [["oval", -5, -5, 5, 5, "smoke", null, 0]],
  puff3: [["oval", -6.5, -6.5, 6.5, 6.5, "haze", null, 0]],
  tower: [["oval", -14, -3, 14, 4, "shade", null, 0], ["line", [-8, -9, -2, -42], "ink", 2], ["line", [8, -9, 2, -42], "ink", 2],
          ["line", [-6.6, -17, 6.6, -17], "ink", 1], ["line", [-5.1, -25, 5.1, -25], "ink", 1], ["line", [-3.6, -33, 3.6, -33], "ink", 1],
          ["line", [-6.6, -17, 5.1, -25], "ink", 1], ["line", [6.6, -17, -5.1, -25], "ink", 1], ["line", [-5.1, -25, 3.6, -33], "ink", 1],
          ["line", [5.1, -25, -3.6, -33], "ink", 1], ["line", [0, -42, 0, -50], "ink", 2], ["oval", -2.5, -54, 2.5, -49, "wood", "ink", 1],
          ["box", -10, -10, 10, 0, "card", "ink", 1.5], ["box", -3, -7, 3, 0, "ink", null, 0]],
  lamp: [["oval", -3, -3, 3, 3, "red", "ink", 1]],
  sig1: [["line", [-7.1, -58.6, -8.9, -56, -9.9, -53.1, -9.9, -49.9, -8.9, -47, -7.1, -44.4], "red", 1.5],
         ["line", [7.1, -58.6, 8.9, -56, 9.9, -53.1, 9.9, -49.9, 8.9, -47, 7.1, -44.4], "red", 1.5]],
  sig2: [["line", [-10.6, -62.1, -13.4, -58.3, -14.8, -53.8, -14.8, -49.2, -13.4, -44.7, -10.6, -40.9], "red", 1.5],
         ["line", [10.6, -62.1, 13.4, -58.3, 14.8, -53.8, 14.8, -49.2, 13.4, -44.7, 10.6, -40.9], "red", 1.5]],
  sig3: [["line", [-14.1, -65.6, -17.8, -60.6, -19.8, -54.6, -19.8, -48.4, -17.8, -42.4, -14.1, -37.4], "red", 1.5],
         ["line", [14.1, -65.6, 17.8, -60.6, 19.8, -54.6, 19.8, -48.4, 17.8, -42.4, 14.1, -37.4], "red", 1.5]],
  hq: [["oval", -36, -5, 36, 7, "shade", null, 0], ["line", [22, -56, 22, -80], "ink", 2], ["box", -28, -48, 28, -2, "card", "ink", 2],
       ["box", -32, -56, 32, -46, "ink", "ink", 1], ["text", 0, -51, "HQ", "card", 7], ["box", -21, -41, -10, -33, "window", "ink", 1],
       ["box", -6, -41, 5, -33, "window", "ink", 1], ["box", 9, -41, 20, -33, "window", "ink", 1], ["box", -21, -28, -10, -20, "window", "ink", 1],
       ["box", -6, -28, 5, -20, "window", "ink", 1], ["box", 9, -28, 20, -20, "window", "ink", 1], ["box", -6, -15, 6, -2, "ink", null, 0]],
  hq_flag_a: [["poly", [0, 0, 14, 3.5, 0, 8], "blue", "ink", 1]],
  hq_flag_b: [["poly", [0, 0, 12, 5.5, 0, 8], "blue", "ink", 1]],
  hq_lit: [["box", 0, 0, 11, 8, "glow", "ink", 1]],
  vault: [["oval", -54, -6, 54, 9, "shade", null, 0], ["box", -46, -10, 46, 0, "paper", "ink", 2], ["box", -40, -60, 40, -10, "card", "ink", 2],
          ["box", -35, -56, -29, -13, "paper", "ink", 1], ["box", -26, -56, -20, -13, "paper", "ink", 1],
          ["box", 20, -56, 26, -13, "paper", "ink", 1], ["box", 29, -56, 35, -13, "paper", "ink", 1], ["oval", -15, -50, 15, -20, "steel", "ink", 2],
          ["oval", -9, -44, 9, -26, null, "ink", 1.5], ["line", [-8, -35, 8, -35], "ink", 2], ["line", [-4, -41.9, 4, -28.1], "ink", 2],
          ["line", [4, -41.9, -4, -28.1], "ink", 2], ["poly", [-48, -60, 0, -86, 48, -60], "red", "ink", 2], ["text", 0, -68, "VAULT", "card", 7],
          ["line", [0, -86, 0, -114], "ink", 2]],
  shadow: [["oval", -12, -3, 12, 4, "shade", null, 0]],
  analyst: [["box", -6, -9, -2, 0, "ink", null, 0], ["box", 2, -9, 6, 0, "ink", null, 0],
            ["poly", [-9, -26, 9, -26, 11, -8, -11, -8], "coat", "ink", 1.5], ["line", [0, -26, 0, -9], "ink", 1],
            ["line", [-10, -15, 10, -15], "ink", 2], ["box", 8, -22, 17, -11, "red", "ink", 1], ["oval", -7, -40, 7, -26, "skin", "ink", 1.5],
            ["oval", -4, -34, -2, -32, "ink", null, 0], ["oval", 2, -34, 4, -32, "ink", null, 0], ["box", -12, -40, 12, -37, "ink", null, 0],
            ["poly", [-8, -39, -6, -48, 6, -48, 8, -39], "ink", "ink", 1], ["box", -8, -42, 8, -39, "red", null, 0]],
  boat: [["line", [-18, 2, -12, 3], "foam", 1.5], ["line", [12, 3, 18, 2], "foam", 1.5], ["poly", [-6, -5, 0, -16, 6, -5], "card", "ink", 1.5],
         ["line", [0, -16, 0, -5], "faded", 1], ["poly", [-13, -5, 13, -5, 8, 2, -8, 2], "paper", "ink", 1.5]],
  fin_r: [["line", [-15, 1, -8, 1], "foam", 1.5], ["poly", [-6, 1, 3, -11, 7, 1], "fin", "ink", 1]],
  fin_l: [["line", [15, 1, 8, 1], "foam", 1.5], ["poly", [6, 1, -3, -11, -7, 1], "fin", "ink", 1]],
  gull_a: [["line", [-6, -3, -2, 0, 0, -1, 2, 0, 6, -3], "ink", 1.5]],
  gull_b: [["line", [-6, 1.5, -2, -0.5, 0, -1.5, 2, -0.5, 6, 1.5], "ink", 1.5]],
  plane_up: [["poly", [-11.2, -0.5, 8.7, -5, -7.5, 7.7, -5.7, 2], "card", "ink", 1.2], ["line", [-5.7, 2, 8.7, -5], "ink", 1]],
  plane_level: [["poly", [-10, -5, 10, -1, -10, 4, -6, -0.5], "card", "ink", 1.2], ["line", [-6, -0.5, 10, -1], "ink", 1]],
  plane_down: [["poly", [-7.1, -8.6, 9.5, 3.2, -10.8, -0.4, -5.3, -2.9], "card", "ink", 1.2], ["line", [-5.3, -2.9, 9.5, 3.2], "ink", 1]],
  fountain_a: [["line", [0, 0, 0, -18], "foam", 2], ["line", [0, -18, -6, -15, -9, -7, -10, 0], "foam", 1.5],
               ["line", [0, -18, 6, -15, 9, -7, 10, 0], "foam", 1.5]],
  fountain_b: [["line", [0, 0, 0, -14], "foam", 2], ["line", [0, -14, -4.5, -12, -6.5, -5.5, -7, 0], "foam", 1.5],
               ["line", [0, -14, 4.5, -12, 6.5, -5.5, 7, 0], "foam", 1.5], ["oval", -12, -10, -10, -8, "foam", null, 0],
               ["oval", 10, -10, 12, -8, "foam", null, 0]],
  glint: [["line", [-3, 0, 3, 0], "foam", 1.5], ["line", [0, -3, 0, 3], "foam", 1.5]],
  tuft: [["line", [0, 0, -3, -4], "grass", 1.5], ["line", [0, 0, 0, -5], "grass", 1.5], ["line", [0, 0, 3, -4], "grass", 1.5]],
  scrap: [["poly", [-5, -2, 4, -4, 5, 2, -4, 4], "card", "faded", 1], ["line", [-2, -1, 2, -2], "faded", 1], ["line", [-2, 1.5, 1.5, 0.7], "faded", 1]],
  buoy: [["oval", -6, -1, 6, 3, "foam", null, 0], ["poly", [-4, 1, -2.5, -7, 2.5, -7, 4, 1], "red", "ink", 1],
         ["line", [-3.2, -3, 3.2, -3], "card", 1.5], ["line", [0, -7, 0, -11], "ink", 1.5]],
};

const mapCurve = (p0, c, p1, steps = 48) => Array.from({ length: steps + 1 }, (_, i) => {   // points from p0 to p1, bending toward c
  const t = i / steps;
  return [(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]];
});
function mapSpaced(pts, gap, trimStart = 0, trimEnd = 0) {   // spots every `gap` pixels along a line (path dots, the walk)
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const out = [];
  let k = 0;
  for (let s = trimStart; s <= len[len.length - 1] - trimEnd + 0.001; s += gap) {
    while (k < len.length - 2 && len[k + 1] < s) k++;
    const f = (s - len[k]) / ((len[k + 1] - len[k]) || 1);
    out.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f, s]);
  }
  return out;
}
const mapLeg = i => mapCurve(MAP_NODES[i], MAP_BENDS[i], MAP_NODES[i + 1]);
const PLANE_PATH = mapCurve([118, 270], [470, 40], [858, 146], 110);   // the paper plane flies from HQ to the Vault
const mixHex = (a, b, t) => "#" + [1, 3, 5].map(i => {   // blend two #rrggbb colors, same as mix_hex in the app
  const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16);
  return Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
}).join("");
const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
function mapColors() {   // every map color is mixed from the current look, so all seven looks get their own island
  const v = Object.fromEntries(["desk", "paper", "card", "ink", "faded", "red", "green", "blue", "amber"].map(n => [n, cssVar(`--${n}`)]));
  const sea = save.theme === "win95" ? v.desk : v.blue, land = mixHex(v.green, v.card, 0.7);   // Windows 95 gets teal water
  return { ...v, water: mixHex(sea, v.card, 0.62), wave: mixHex(sea, v.card, 0.35), shallow: mixHex(sea, v.card, 0.74),
    foam: mixHex(sea, v.card, 0.93), lake: mixHex(sea, v.card, 0.48), fin: mixHex(v.ink, sea, 0.4),
    sand: mixHex(v.amber, v.card, 0.55), land, coast: mixHex(v.green, v.ink, 0.35),
    grass: mixHex(v.green, v.card, 0.35), hill: mixHex(v.green, v.card, 0.5), ridge: mixHex(v.green, v.ink, 0.45),
    crest: mixHex(v.green, v.card, 0.68), tree: v.green, leaf: mixHex(v.green, v.card, 0.42),
    wood: mixHex(v.amber, v.ink, 0.5), dirt: mixHex(v.amber, v.ink, 0.3), fur: mixHex(v.ink, v.amber, 0.3),
    shade: mixHex(v.ink, land, 0.72), faint: mixHex(v.ink, land, 0.62), skin: SKIN,
    coat: mixHex(v.amber, v.card, 0.35), steel: mixHex(v.faded, v.card, 0.45), window: mixHex(v.blue, v.card, 0.45),
    pink: mixHex(v.red, v.card, 0.6), glow: mixHex(v.amber, v.card, 0.55),
    smoke: mixHex(v.ink, v.card, 0.6), haze: mixHex(v.ink, v.card, 0.8) };
}

// small SVG writers, shaped like the tkinter canvas calls in the app
const r1 = v => Math.round(v * 10) / 10;
const svPts = pts => pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ");
const ink = (fill, stroke, w) => `fill="${fill || "none"}"` + (stroke ? ` stroke="${stroke}" stroke-width="${w}"` : "");
const pen = (color, w) => `stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const svOval = (x0, y0, x1, y1, a) => `<ellipse cx="${r1((x0 + x1) / 2)}" cy="${r1((y0 + y1) / 2)}" rx="${r1((x1 - x0) / 2)}" ry="${r1((y1 - y0) / 2)}" ${a}/>`;
const svBox = (x0, y0, x1, y1, a) => `<rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(x1 - x0)}" height="${r1(y1 - y0)}" ${a}/>`;
const svLine = (pts, a) => `<polyline points="${svPts(pts)}" fill="none" ${a}/>`;
const svPoly = (pts, a) => `<polygon points="${svPts(pts)}" stroke-linejoin="round" ${a}/>`;
const svText = (x, y, text, cls, fill, anchor = "middle") => `<text x="${r1(x)}" y="${r1(y)}" class="${cls}" fill="${fill}" text-anchor="${anchor}" dominant-baseline="central">${esc(text)}</text>`;
function svSmooth(pts) {   // the curve tkinter draws for smooth=True: every corner pulls, every edge midpoint touches
  const mid = (a, b) => [r1((a[0] + b[0]) / 2), r1((a[1] + b[1]) / 2)], n = pts.length;
  let d = `M${mid(pts[n - 1], pts[0])}`;
  pts.forEach((p, i) => { d += ` Q${p} ${mid(p, pts[(i + 1) % n])}`; });
  return d + "Z";
}
function mapArt(name, x, y, col, tags) {   // one picture from ART with its (0, 0) at x, y
  const at = pts => pts.reduce((out, v, i) => (i % 2 ? out[out.length - 1].push(y + v) : out.push([x + v]), out), []);
  const body = ART[name].map(([kind, ...a]) => {
    if (kind === "oval" || kind === "box") {
      const [x0, y0, x1, y1, fill, edge, w] = a;
      return (kind === "oval" ? svOval : svBox)(x + x0, y + y0, x + x1, y + y1, ink(col[fill], col[edge], w));
    }
    if (kind === "line") return svLine(at(a[0]), pen(col[a[1]], a[2]));
    if (kind === "poly") return svPoly(at(a[0]), ink(col[a[1]], col[a[2]], a[3]));
    const [tx, ty, words, color, size] = a;
    return svText(x + tx, y + ty, words, size === 7 ? "wm-mini" : "wm-n", col[color]);
  }).join("");
  return tags ? `<g class="${tags.split(" ").map(t => "wm-" + t).join(" ")}">${body}</g>` : body;
}

function worldSVG(current, col) {
  const px = save.theme === "8bit";   // the 8-Bit look keeps the coast blocky on purpose
  let s = `<svg viewBox="0 0 ${MAP_W} ${MAP_H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Story map of PII Island">`;
  s += svBox(0, 0, MAP_W, MAP_H, ink(col.water));
  // the sea
  GLINTS.forEach(([x, y], i) => { s += mapArt("glint", x, y, col, `glint${i}`); });
  WAVES.forEach(([x, y], i) => {
    s += `<path class="wm-waves_${i % 2 ? "a" : "b"}" d="M${x},${y} Q${x + 5},${y - 6} ${x + 10},${y} Q${x + 15},${y - 6} ${x + 20},${y}" fill="none" stroke="${col.wave}" stroke-width="2" stroke-linecap="round"/>`;
  });
  FLOATS.forEach(([name, x, y], i) => { s += mapArt(name, x, y, col, `waves_${i % 2 ? "a" : "b"}`); });   // these drift with the waves
  s += svText(806, 411, "BREACH BAY".split("").join("\u00a0"), "wm-n", col.wave);

  // both islands: shallow water first, then the beach, then the grass
  [[30, col.shallow, col.shallow], [12, col.sand, col.sand], [2, col.land, col.coast]].forEach(([w, fill, edge]) => {
    [ISLAND, VAULT_ISLAND].forEach(shape => {
      s += px ? `<polygon points="${svPts(shape)}" stroke-linejoin="miter" ${ink(fill, edge, w)}/>` : `<path d="${svSmooth(shape)}" stroke-linejoin="round" ${ink(fill, edge, w)}/>`;
    });
  });
  TUFTS.forEach(([x, y]) => { s += mapArt("tuft", x, y, col); });
  FLOWERS.forEach(([x, y, color]) => { s += svOval(x - 2, y - 2, x + 2, y + 2, ink(col[color], col.coast, 1)); });
  HILLS.forEach(([cx, base, w, h]) => {
    const pts = Array.from({ length: 17 }, (_, i) => [cx + w / 2 * Math.cos(Math.PI * i / 16), base - h * Math.sin(Math.PI * i / 16)]);
    s += svPoly(pts, ink(col.hill, col.ridge, 2)) + svOval(cx - w * 0.22, base - h * 0.82, cx - w * 0.02, base - h * 0.56, ink(col.crest));
  });

  // Lake Backup
  const [lx, ly, rx, ry] = LAKE;
  s += svOval(lx - rx - 4, ly - ry - 4, lx + rx + 4, ly + ry + 4, ink(col.sand)) + svOval(lx - rx, ly - ry, lx + rx, ly + ry, ink(col.lake, col.coast, 2)) +
       svLine([[lx - 30, ly - 10], [lx - 14, ly - 15]], pen(col.foam, 2)) + mapArt("lily", lx - 26, ly + 12, col) + mapArt("lily", lx + 30, ly - 8, col) +
       svOval(lx - 6, ly - 2, lx + 6, ly + 4, ink(col.steel, col.ink, 1)) + svText(lx, ly + ry + 13, "Lake Backup", "wm-lake", col.coast);

  // the sandy trail, the bridge and the path dots
  MAP_BENDS.forEach((_, i) => {
    const pts = mapLeg(i);
    (i === 7 ? [pts.slice(0, 21), pts.slice(35)] : [pts]).forEach(part => { s += svLine(part, pen(col.sand, 9)); });   // the last leg crosses the water
  });
  const [p0, c, p1] = [MAP_NODES[7], MAP_BENDS[7], MAP_NODES[8]], rails = [[], []];
  for (let i = 0; i <= 9; i++) {
    const t = BRIDGE[0] + (BRIDGE[1] - BRIDGE[0]) * i / 9;
    const x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0], y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1];
    const dx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]), dy = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]);
    const n = Math.hypot(dx, dy) || 1, nx = -dy / n * 11, ny = dx / n * 11;
    s += svLine([[x - nx, y - ny], [x + nx, y + ny]], `stroke="${col.wood}" stroke-width="5"`);
    rails[0].push([x - nx, y - ny]); rails[1].push([x + nx, y + ny]);
  }
  rails.forEach(rail => { s += svLine(rail, `stroke="${col.ink}" stroke-width="2"`); });
  MAP_BENDS.forEach((_, i) => {
    mapSpaced(mapLeg(i), 13, 21, i < 7 ? 21 : 12).forEach(([x, y]) => {
      const walked = i < current, r = walked ? 3.4 : 2.2, a = `class="wm-dot" data-leg="${i}" data-x="${r1(x)}" data-y="${r1(y)}" fill="${walked ? col.ink : col.faint}"`;
      s += px ? svBox(x - r, y - r, x + r, y + r, a) : svOval(x - r, y - r, x + r, y + r, a);
    });
  });

  // scenery, then a landmark for every level
  [["rock", ROCKS], ["bush", BUSHES], ["tree", TREES], ["molehill", MOLEHILLS]].forEach(([name, spots]) => {
    spots.forEach(([x, y]) => { s += mapArt(name, x, y, col); });
  });
  PALMS.forEach(([x, y], i) => { s += mapArt("palm", x, y, col) + mapArt("palm_top", x, y, col, `sway_${i % 2 ? "a" : "b"}`); });
  LANDMARKS.forEach(([name, x, y]) => { s += mapArt(name, x, y, col); });
  const ring = `<g id="wm-pulse"></g>`;   // the pulse ring sits under the level it circles
  s += mapArt("hq", ...MAP_NODES[0], col) + (current === 7 ? ring : "") + mapArt("vault", ...MAP_NODES[8], col) + `<polygon id="wm-flag" stroke-linejoin="round"/>`;
  [...FRAMES, ...SKY].forEach(([name, x, y, tags]) => { s += mapArt(name, x, y, col, tags); });
  s += current === 7 ? "" : ring;
  for (let i = 0; i <= 8; i++) s += `<g id="wm-node${i}"></g><g id="wm-tag${i}"></g>`;   // level spots and name plates go last, so nothing flies over a name

  // the title plate and a compass, like any proper map
  s += svBox(18, 18, 228, 82, ink(mixHex(col.ink, col.water, 0.55))) + svBox(14, 14, 224, 78, ink(col.card, col.ink, 2)) +
       svText(28, 28, "WORLD 1", "wm-world", col.red, "start") + svText(28, 48, "PII ISLAND", "wm-title", col.ink, "start") +
       svText(28, 68, "ZIP 32801, NOT TO SCALE", "wm-mini", col.faded, "start");
  const [cx, cy] = [912, 392];
  s += svOval(cx - 20, cy - 20, cx + 20, cy + 20, ink(col.card, col.ink, 1.5));
  [[1, 0], [0, 1], [-1, 0]].forEach(([dx, dy]) => { s += svLine([[cx + dx * 20, cy + dy * 20], [cx + dx * 25, cy + dy * 25]], `stroke="${col.ink}" stroke-width="1.5"`); });
  s += svPoly([[cx, cy - 17], [cx + 5, cy], [cx - 5, cy]], ink(col.red, col.ink, 1)) + svPoly([[cx, cy + 17], [cx + 5, cy], [cx - 5, cy]], ink(col.ink, col.ink, 1)) +
       svText(cx, cy - 29, "N", "wm-n", col.ink);
  if (!px && save.theme !== "win95") s += svBox(5, 5, MAP_W - 6, MAP_H - 6, ink(null, col.wave, 1));
  // the analyst: feet at 0,0, moved around with a transform
  s += `<g id="wm-shadow">${mapArt("shadow", 0, 0, col)}</g><g id="wm-hero">${mapArt("analyst", 0, 0, col)}</g>`;
  return s + "</svg>";
}
function mapFlag(svg, color, frame, col) {   // the flag on the Vault. It turns green when you clear the boss.
  const [x, y] = MAP_NODES[8], tip = frame % 2 === 0 ? [x + 22, y - 104] : [x + 20, y - 100], f = svg.querySelector("#wm-flag");
  f.setAttribute("points", svPts([[x + 1, y - 114], tip, [x + 1, y - 94]]));
  f.setAttribute("fill", color); f.setAttribute("stroke", col.ink); f.setAttribute("stroke-width", 1.5);
}
function mapTag(svg, i, state, col) {   // the little name plate next to a level
  const [x, y] = MAP_NODES[i], [dx, dy, anchor] = MAP_TAGS[i], g = svg.querySelector(`#wm-tag${i}`);
  const name = i === 0 ? "START" : i === 8 ? "BOSS: " + STORY_LEVELS[7][1] : STORY_LEVELS[i - 1][1];
  const [fill, ink2] = { done: [col.card, col.green], next: [col.amber, col.ink], locked: [col.card, col.faded] }[state];
  g.innerHTML = `<rect fill="${fill}" stroke="${mixHex(col.ink, col.card, 0.45)}" stroke-width="1"/>` + svText(x + dx, y + dy, name, "wm-tag", ink2, { c: "middle", w: "start", e: "end" }[anchor]);
  fitTag(g);
}
function fitTag(g) {
  const b = g.querySelector("text").getBBox(), r = g.querySelector("rect");
  [["x", b.x - 6], ["y", b.y - 2], ["width", b.width + 12], ["height", b.height + 4]].forEach(([k, v]) => r.setAttribute(k, r1(v)));
}
function mapNode(svg, i, state, col) {   // a level spot: done (green check), next (amber) or locked (faded)
  if (i === 0) return;
  if (i < 8) {
    const [x, y] = MAP_NODES[i], shape = save.theme === "8bit" ? svBox : svOval;
    const [fill, ring, txt] = { done: [col.green, col.ink, col.card], next: [col.amber, col.ink, col.ink], locked: [col.card, col.faded, col.faded] }[state];
    svg.querySelector(`#wm-node${i}`).innerHTML = shape(x - 15, y - 12, x + 15, y + 18, ink(col.shade)) + shape(x - 15, y - 15, x + 15, y + 15, ink(fill, ring, 2.5)) +
      (state === "done" ? svLine([[x - 7, y + 1], [x - 2, y + 6], [x + 7, y - 6]], pen(col.card, 3)) : svText(x, y + 1, String(i), "wm-num", txt));
  }
  mapTag(svg, i, state, col);   // the Vault is its own picture, only its name tag changes
}
function mapBanner(levelNo, name, note, total = 8) {   // the level card under the map: which level, its name, a note from your manager
  const pips = Array.from({ length: total }, (_, k) => `<i class="${k + 1 < levelNo ? "ok" : k + 1 === levelNo ? "now" : ""}"></i>`).join("");
  return el("div", "mapbar slide", `<div class="lvl"><span class="lvlno">${levelNo <= total ? `LEVEL ${levelNo} OF ${total}` : "WORLD 1"}</span>` +
    `<h2>${esc(name)}</h2><div class="mpips">${pips}</div></div><div class="mapnote"><span>NOTE FROM M.</span><p>${esc(note)}</p></div><div class="go"></div>`);
}
function drawWorld(doneUpto, current) {   // put the island on the stage. Levels 1..doneUpto show as cleared.
  const col = mapColors(), wrap = el("div", "worldmap slide", worldSVG(current, col));
  stage.appendChild(wrap);
  const svg = wrap.querySelector("svg");
  mapFlag(svg, col.red, 0, col);
  for (let i = 1; i <= 8; i++) mapNode(svg, i, i <= doneUpto ? "done" : "locked", col);
  mapTag(svg, 0, "done", col);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => svg.querySelectorAll("[id^=wm-tag]").forEach(g => g.firstChild && fitTag(g)));
  return { col, wrap, svg };
}
function animateWorld(svg, mole = true) {   // small loops that keep the island alive: the sea, palms, gulls, smoke, the fountain and the mole
  const found = {};
  const all = tag => found[tag] || (found[tag] = [...svg.querySelectorAll(".wm-" + tag)]);
  const shift = (tag, dx, dy) => all(tag).forEach(g => g.setAttribute("transform", `translate(${r1(dx)} ${r1(dy)})`));   // an offset from where it was drawn
  const show = (tag, on) => all(tag).forEach(g => { g.style.display = on ? "" : "none"; });
  const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;   // then the map holds still
  const tick = k => {
    const t = k / 20, every = n => Math.floor(k / n);   // 20 ticks a second
    if (k % 16 === 0) {   // the sea rocks back and forth
      shift("waves_a", 3 * (every(16) % 2), 0);
      shift("waves_b", 3 - 3 * (every(16) % 2), 0);
    }
    if (k % 18 === 0) {   // palms lean in the breeze
      const lean = [0, 1, 0, -1][every(18) % 4];
      shift("sway_a", lean, 0);
      shift("sway_b", -lean, 0);
    }
    if (k % 8 === 0) {   // sparkles on the water, and the fax tower sending
      GLINTS.forEach((_, i) => show(`glint${i}`, (every(8) + i * 5) % 9 === 0));
      const beat = every(8) % 5;
      [1, 2, 3].forEach(j => show(`sig${j}`, beat >= j));
      show("lamp", beat % 2 === 1);
    }
    if (k % 5 === 0) {   // gull wings and the fountain
      ["flap", "fountain"].forEach(name => { show(name + "_a", every(5) % 2 === 0); show(name + "_b", every(5) % 2 === 1); });
    }
    if (k % 3 === 0) {   // candles on the cake
      show("flame_a", every(3) % 2 === 0);
      show("flame_b", every(3) % 2 === 1);
    }
    if (k % 6 === 0) {   // the mill puffs and HQ's flag flaps
      const puff = every(6) % 5;
      show("puff1", puff === 0 || puff === 1);
      show("puff2", puff === 1 || puff === 2);
      show("puff3", puff === 2 || puff === 3);
      show("hq_flag_a", every(6) % 2 === 0);
      show("hq_flag_b", every(6) % 2 === 1);
    }
    if (k % 20 === 0) show("hq_lit", every(20) % 8 >= 6);   // somebody at HQ is working late
    if (k % 2 === 0) {   // the mole pops out of a different hill each time
      const beat = k % 80, hill = every(80) % 3;
      for (let i = 0; i < 3; i++) {
        show(`peek${i}`, mole && i === hill && ((beat >= 30 && beat < 34) || (beat >= 62 && beat < 66)));
        show(`mole${i}`, mole && i === hill && beat >= 34 && beat < 62);
      }
    }
    shift("gulls", 1010 - k * 1.6 % 1160, 6 * Math.sin(t * 1.1));
    shift("boat", 840 + 96 * Math.sin(t * 0.16), 40 + 1.5 * Math.sin(t * 2.1));
    const turn = t * 0.45, up = every(100) % 3 < 2;   // the fin circles Breach Bay and dives now and then
    shift("fin", 806 + 52 * Math.cos(turn), 386 + 10 * Math.sin(turn));
    show("fin_r", up && Math.sin(turn) < 0);
    show("fin_l", up && Math.sin(turn) >= 0);
    const step = k % 320 - 60, flying = step >= 0 && step <= 110;   // a paper plane leaves HQ for the Vault every 16 seconds
    if (flying) shift("plane", ...PLANE_PATH[step]);
    show("plane_up", flying && step < 34);
    show("plane_level", flying && step >= 34 && step < 78);
    show("plane_down", flying && step >= 78);
    if (!calm) later(50, () => tick(k + 1));
  };
  tick(0);
}
function heroMover(svg, x, y) {
  const hero = { x, y, lift: 0, walking: false }, g = svg.querySelector("#wm-hero"), sh = svg.querySelector("#wm-shadow");
  hero.place = (nx, ny, lift) => {
    Object.assign(hero, { x: nx, y: ny, lift });
    sh.setAttribute("transform", `translate(${r1(nx)} ${r1(ny)})`);
    g.setAttribute("transform", `translate(${r1(nx)} ${r1(ny - lift)})`);
  };
  hero.place(x, y, 0);
  return hero;
}
function mapScript(script, onEnd) {   // play [wait ms, action] steps in order. Returns a function that rushes to the end.
  let i = 0, fast = false, over = false;
  const step = () => {
    while (i < script.length && !over) {
      const [, action] = script[i++];
      action(fast);
      if (i < script.length && !fast && script[i][0]) { later(script[i][0], step); return; }
    }
    if (i >= script.length && !over) { over = true; onEnd(); }
  };
  if (script.length && script[0][0]) later(script[0][0], step); else step();
  return () => { if (!over) { fast = true; step(); } };
}
function mapFloat(svg, x, y, text, color) {   // "CLEAR!" floats up off a level you just beat
  const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
  [["x", x], ["y", y], ["text-anchor", "middle"], ["dominant-baseline", "central"], ["class", "wm-float"], ["fill", color]].forEach(([k, v]) => t.setAttribute(k, v));
  t.textContent = text; svg.appendChild(t); setTimeout(() => t.remove(), 700);
}
const worldMap = n => onDone => {   // the map before level n (1 to 8): clear the last spot, draw the path, hop over
  game.mapLevel = n;
  clearStage("WORLD MAP");
  const [, name, note] = STORY_LEVELS[n - 1], px = save.theme === "8bit";
  const { col, svg } = drawWorld(n - 2, n - 1);
  if (n > 1) mapNode(svg, n - 1, "next", col);   // the level you just beat, about to turn green
  mapNode(svg, n, "next", col);
  const bar = mapBanner(n, (n === 8 ? "BOSS: " : "") + name, note);
  stage.appendChild(bar);
  const go = bar.querySelector(".go");
  go.innerHTML = `<span class="skiphint">(enter to skip)</span>`;
  const hero = heroMover(svg, ...MAP_NODES[n - 1]);
  const bob = k => { if (!hero.walking) hero.place(hero.x, hero.y, k % 2 ? 2.5 : 0); later(420, () => bob(k + 1)); };   // bounce a little while standing
  const pulseG = svg.querySelector("#wm-pulse");
  const pulse = k => {   // the ring around the level you're headed to
    const [x, y] = MAP_NODES[n], g = k % 18, a = ink(null, mixHex(col.amber, col.land, g / 18), 3);
    pulseG.innerHTML = n === 8 ? svOval(x - 50 - g, y - 8 - g / 3, x + 50 + g, y + 10 + g / 3, a) : (px ? svBox : svOval)(x - 17 - g, y - 17 - g, x + 17 + g, y + 17 + g, a);
    later(55, () => pulse(k + 1));
  };
  const wave = k => { mapFlag(svg, col.red, k, col); later(300, () => wave(k + 1)); };
  const clearLast = fast => {
    mapNode(svg, n - 1, "done", col);
    if (!fast) { play("level"); mapFloat(svg, MAP_NODES[n - 1][0], MAP_NODES[n - 1][1] - 58, "CLEAR!", col.green); }
  };
  const reveal = (d, k, fast) => {
    const x = +d.dataset.x, y = +d.dataset.y;
    if (px) [["x", x - 3.4], ["y", y - 3.4], ["width", 6.8], ["height", 6.8]].forEach(([a, v]) => d.setAttribute(a, r1(v)));
    else { d.setAttribute("rx", 3.4); d.setAttribute("ry", 3.4); }
    d.setAttribute("fill", col.ink);
    if (!fast && k % 2 === 0) play("dot");
  };
  const walkTo = (x, y, lift, hop, fast) => { hero.walking = true; hero.place(x, y, lift); if (hop && !fast) play("hop"); };
  const arrive = fast => {
    hero.walking = false;
    hero.place(...MAP_NODES[n], 0);
    go.innerHTML = "";
    go.appendChild(stampButton(n < 8 ? "START LEVEL  >" : "FACE THE MOLE  >", "green", onDone, "enter", "card"));
    delete game.keys[" "];
    if (!fast) play("stamp");
  };
  const script = [];
  if (n > 1) script.push([420, clearLast]);
  svg.querySelectorAll(`.wm-dot[data-leg="${n - 1}"]`).forEach((d, k) => script.push([k === 0 ? 380 : 42, fast => reveal(d, k, fast)]));
  const path = mapSpaced(mapLeg(n - 1), 3.2);
  path.forEach(([x, y, s], k) => {
    const lift = Math.abs(Math.sin(Math.PI * s / 26)) * 8, hop = k > 0 && Math.floor(s / 26) !== Math.floor(path[k - 1][2] / 26);
    script.push([k === 0 ? 260 : 16, fast => walkTo(x, y, lift, hop, fast)]);
  });
  script.push([140, arrive]);
  const hurry = mapScript(script, () => {});
  game.keys.enter = hurry; game.keys[" "] = hurry;
  bob(0); pulse(0); if (n === 8) wave(0);
  animateWorld(svg);
  play("whoosh");
};
function worldClear(onDone) {   // after the boss: the Vault's flag goes green. That's the whole island done.
  game.mapLevel = 8;
  clearStage("WORLD CLEAR");
  const { col, wrap, svg } = drawWorld(7, 8);
  mapNode(svg, 8, "next", col);
  heroMover(svg, ...MAP_NODES[8]);
  const bar = mapBanner(9, "WORLD CLEAR!", "Every level done. The Vault is clean. Let's see your grade.");
  stage.appendChild(bar);
  const wave = k => { mapFlag(svg, col.green, k, col); later(300, () => wave(k + 1)); };
  animateWorld(svg, false);   // the mole is caught, so no more popping up
  later(500, () => {
    mapNode(svg, 8, "done", col);
    wave(0);
    play("fanfare");
    slamStamp(wrap, "CLEARED", "green", "right: 4%; top: 4%", 26);
    confetti(wrap, 70);
    bar.querySelector(".go").appendChild(stampButton("SEE YOUR GRADE  >", "green", onDone, "enter", "card"));
  });
}

// ---------- mode 1: Story ----------
function shieldsDown(n, retry, giveUp) {   // out of shields on a Story level: take the level again or call it game over
  clearStage("SHIELDS DOWN");
  const cracked = `<svg class="crack" viewBox="0 0 36 39"><polygon points="0,0 36,0 36,18 18,39 0,18"/><polyline points="21,0 14,13 23,20 17,32"/></svg>`;
  const card = el("div", "card howto down slide", `<small>LEVEL ${n} OF ${STORY_LEVELS.length} / ${esc(STORY_LEVELS[n - 1][1])}</small><h2>SHIELDS DOWN</h2>
    <div class="cracked">${cracked.repeat(level().shields)}</div><p class="what"><b>Too much got out on this level.</b></p><p class="what">Go again with fresh shields, or call it game over.</p>`);   // one cracked shield for each one you lost
  stage.appendChild(card);
  slamStamp(card, "LEAKED", "red", "", 24);                    // style.css places it: top right, or under the text on a phone
  play("paper");
  stage.appendChild(btnRow(stampButton(`RETRY LEVEL ${n}  >`, "green", retry, "enter"), stampButton("GAME OVER", "red", giveUp, null, null, true)));
  stage.appendChild(el("p", "hint small", "A retry starts this level's points over. The misses still count toward your grade.<br>Game over ends the shift, and Story begins again at level 1."));
}
const storyLevel = (n, key) => onDone => {   // one Story level. Intern gets the shields back after it. Intern and Professional can take it again
  const rules = level(), playIt = tut(key);
  const start = { score: game.score, bonus: game.bonus, bonusMax: game.bonusMax };   // a retry goes back to these
  const after = () => {
    if (game.shields <= 0 && rules.retry) return shieldsDown(n, retry, onDone);
    if (game.shields > 0 && game.shields < rules.shields && rules.refill && n < STORY_LEVELS.length) { game.shields = rules.shields; toast("SHIELDS REFILLED"); }
    onDone();                                                   // with no shields left, runSequence ends the shift here
  };
  const retry = () => { Object.assign(game, start, { shields: rules.shields, streak: 0, retries: game.retries + 1 }); playIt(after); };
  playIt(after);
};
function story() {
  beginRun("Story");
  const steps = [briefing];
  STORY_LEVELS.forEach(([key], i) => {
    if (key === "shredder") steps.push(cleaningLog);            // the real scrub runs between Mask Match and the Shredder Belt
    steps.push(worldMap(i + 1), storyLevel(i + 1, key));
  });
  steps.push(worldClear);
  runSequence(steps, won => results(won, game.retries ? `${game.retries} ${game.retries === 1 ? "retry" : "retries"}` : ""));
}

// ---------- mode 2: Academy ----------
function academy() {
  Object.assign(game, { mode: "Academy", training: true, score: 0, good: 0, total: 0, speed: 1, shields: 99 });
  clearStage("PICK A LESSON");
  stage.appendChild(el("p", "hint", "Eight short lessons. No clock, no shields, hints on. Pass them all to graduate."));
  const grid = el("div", "picker");
  MINIGAMES.forEach(([key, name, fn], i) => {
    const passed = save.lessons.includes(key);
    const b = el("button", "lesson", `<small>LESSON ${i + 1}</small><b>${name}</b><i>${passed ? "PASSED  -  play again anytime" : "click to start"}</i>${passed ? '<span class="ok">OK</span>' : ""}`);
    b.style.setProperty("--c", passed ? "var(--green)" : "var(--amber)");
    b.onclick = () => lesson(key, name, fn);
    game.keys[String(i + 1)] = b.onclick;
    grid.appendChild(b);
  });
  stage.appendChild(grid);
  if (save.lessons.length >= MINIGAMES.length) stage.appendChild(el("p", "hint", "<b style='color:var(--green)'>ACADEMY GRADUATE.</b> You know more about PII than most adults."));
  stage.appendChild(btnRow(stampButton("BACK TO MENU", "paper", menu, "escape", "desk", true)));
}
function lesson(key, name, playFn) {
  clearStage(`LESSON: ${name.toUpperCase()}`);
  stage.appendChild(el("div", "card lessonpaper slide", `<h2>${name}</h2><p>${LESSONS[key]}</p><p class="what">${TUTORIALS[key].what}</p><div class="pic">${howtoPic(key)}</div><p class="try">Now try it. Nothing bad can happen in here.</p>`));
  const after = () => {
    if (!save.lessons.includes(key)) { save.lessons.push(key); writeSave(); }
    award("teachers_pet");
    if (save.lessons.length >= MINIGAMES.length) award("graduate");
    clearStage("LESSON PASSED");
    const card = el("div", "card levelcard slide", `<h2>${name}</h2><p>Lesson passed. One more skill in the toolbox.</p>`);
    stage.appendChild(card); later(200, () => slamStamp(card, "PASSED", "green", "right: 40px; bottom: 10px", 36)); play("win");
    stage.appendChild(btnRow(stampButton("BACK TO LESSONS", "paper", academy, "enter", "desk")));
  };
  stage.appendChild(btnRow(stampButton("TRY IT  >", "green", () => { beginRun("Academy", true); playFn(after); }, "enter")));
}

// ---------- mode 3: Practice ----------
function practicePick() {
  Object.assign(game, { mode: "Practice", training: false, score: 0, shields: level().shields });
  clearStage("PICK A DRILL");
  stage.appendChild(el("p", "hint", `One minigame, scored, on ${game.difficulty}. Beat your best.`));
  const grid = el("div", "picker");
  MINIGAMES.forEach(([key, name, fn], i) => {
    const best = save.best[`${key}|${game.difficulty}`];
    const b = el("button", "lesson", `<small>DRILL ${i + 1}</small><b>${name}</b><i>${best !== undefined ? `best: ${best}` : "no best yet"}</i>`);
    b.style.setProperty("--c", "var(--blue)");
    b.onclick = () => practice(key, name, fn);
    game.keys[String(i + 1)] = b.onclick;
    grid.appendChild(b);
  });
  stage.appendChild(grid);
  stage.appendChild(btnRow(stampButton("BACK TO MENU", "paper", menu, "escape", "desk", true)));
}
function practice(key, name, fn) {
  beginRun("Practice");
  runSequence([tut(key)], won => {
    const tag = `${key}|${game.difficulty}`;
    if (save.best[tag] === undefined || game.score > save.best[tag]) { save.best[tag] = game.score; writeSave(); }
    if (new Set(Object.keys(save.best).map(k => k.split("|")[0])).size >= MINIGAMES.length) award("well_rounded");
    results(won, name);
  });
}

// ---------- mode 4: Daily Case ----------
const caseNumber = () => Math.floor((new Date() - new Date(2026, 0, 1)) / 86400000) + 1;
function dailyCase() {
  game.difficulty = "Professional";
  beginRun("Daily Case");
  rnd = seeded(`amakobe-${todayISO()}`);            // same case for everyone today
  const picks = sampleN(MINIGAMES.filter(m => m[0] !== "mole"), 3);
  const streak = updateStreak();
  if (streak >= 3) award("streak3");
  if (streak >= 7) award("regular");
  const names = picks.map(p => p[1]).join(", ") + ", then The Mole";
  runSequence([interlude(`<b>CASE #${caseNumber()}</b>Today's case for everyone:<br>${names}.<br><br>Streak: ${streak} day${streak === 1 ? "" : "s"}`, "OPEN CASE  >"), ...picks.map(p => tut(p[0])), tut("mole")],
    won => { rnd = Math.random; results(won, `Case #${caseNumber()}`); });
}

// ---------- mode 5: Overtime ----------
function overtime() {
  beginRun("Overtime");
  let lvl = 0;
  const next = () => {
    if (game.shields <= 0) { results(false, `Level ${lvl}`); return; }
    lvl += 1; game.level = lvl;
    game.speed = Math.max(0.35, 1 - 0.07 * (lvl - 1));     // clocks shrink 7% a level
    clearStage(`LEVEL ${lvl}`); play("level");
    stage.appendChild(el("div", "card levelcard slide", `<small>OVERTIME</small><h2>LEVEL ${lvl}</h2><p>clocks at ${Math.round(game.speed * 100)}%   -   ${Math.max(0, game.shields)} shields left</p>`));
    const [key] = pick(MINIGAMES);
    later(1400, () => tut(key)(next));
  };
  next();
}

// ---------- the desk (main menu), leaderboard, badges ----------
const MODES = [
  ["1", "STORY", "The full shift, eight rounds and a boss. Earn your rank.", story, "red"],
  ["2", "ACADEMY", "Eight lessons. No clock, no shields, hints on.", academy, "green"],
  ["3", "PRACTICE", "One minigame, scored. Beat your best.", practicePick, "blue"],
  ["4", "DAILY CASE", "Same case for everyone today. New one tomorrow.", dailyCase, "amber"],
  ["5", "OVERTIME", "Endless levels, shorter clocks. How far can you go?", overtime, "ink"],
];
// Desk props. Each one is a little SVG drawing so it looks the same in every browser
// and matches what the Python app draws on its canvas.
function stampDate() { return new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }).replace(",", "").toUpperCase(); }
function clipSVG() {            // a wire paper clip: inner loop, outer loop
  return `<svg class="clip" viewBox="0 0 28 66" aria-hidden="true"><path d="M9 16 V50 a5 5 0 0 0 10 0 V11 a7 7 0 0 0 -14 0 V52 a9 9 0 0 0 18 0 V22"
    fill="none" stroke="#9aa3ad" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M9 16 V50 a5 5 0 0 0 10 0 V11 a7 7 0 0 0 -14 0 V52 a9 9 0 0 0 18 0 V22" fill="none" stroke="#e3e7ea" stroke-width=".8" stroke-linecap="round" transform="translate(-.6,-.6)"/></svg>`;
}
function coffeeSVG() {          // the ring a mug leaves: two uneven rings, a gap, one drip
  return `<svg class="coffee" viewBox="0 0 124 124" aria-hidden="true"><g fill="none" stroke="#6b4a24" stroke-linecap="round">
    <circle cx="62" cy="62" r="50" stroke-width="7" stroke-opacity=".30" stroke-dasharray="212 26 46 14 20 8"/>
    <circle cx="62" cy="62" r="44" stroke-width="2.5" stroke-opacity=".26" stroke-dasharray="118 22 86 30 40 15" transform="rotate(40 62 62)"/>
    <circle cx="62" cy="62" r="53" stroke-width="1.6" stroke-opacity=".16" stroke-dasharray="38 84 58 30 70 20" transform="rotate(200 62 62)"/>
    <ellipse cx="108" cy="92" rx="5" ry="3.6" fill="#6b4a24" fill-opacity=".20" stroke="none"/>
    <circle cx="18" cy="30" r="2.2" fill="#6b4a24" fill-opacity=".16" stroke="none"/></g></svg>`;
}
// The desk pencil, a plain yellow No. 2. Tip on the left, eraser on the right.
// CSS tilts it and adds the shadow.
function pencilSVG() {
  return `<svg class="pencil" viewBox="0 0 232 44" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="pc-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f5f7"/><stop offset=".5" stop-color="#b9c0c7"/><stop offset="1" stop-color="#78818a"/></linearGradient>
      <linearGradient id="pc-eraser" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7c6c0"/><stop offset=".55" stop-color="#e8a5a0"/><stop offset="1" stop-color="#c7837d"/></linearGradient>
    </defs>
    <g stroke="#4f3810" stroke-opacity=".4" stroke-width=".9" stroke-linejoin="round">
      <polygon points="4,22 40,12 40,18.7" fill="#f2e2c3" stroke="none"/>
      <polygon points="4,22 40,18.7 40,25.3" fill="#e3c99a" stroke="none"/>
      <polygon points="4,22 40,25.3 40,32" fill="#c6a673" stroke="none"/>
      <polygon points="4,22 40,12 40,32" fill="none"/>
      <polygon points="4,22 15,18.9 15,25.1" fill="#333" stroke="none"/>
      <rect x="40" y="12" width="124" height="6.7" fill="#f8d57a" stroke="none"/>
      <rect x="40" y="18.7" width="124" height="6.6" fill="#e9b949" stroke="none"/>
      <rect x="40" y="25.3" width="124" height="6.7" fill="#c58e2a" stroke="none"/>
      <line x1="42" y1="13.6" x2="162" y2="13.6" stroke="#fde7a6" stroke-opacity=".9" stroke-width=".8"/>
      <rect x="40" y="12" width="124" height="20" fill="none"/>
      <text x="102" y="24.4" font-size="6" fill="#6a4a15" text-anchor="middle">AMAKOBE · No. 2</text>
      <rect x="164" y="11" width="22" height="22" fill="url(#pc-metal)"/>
      <rect x="170.5" y="11" width="1.3" height="22" fill="#5d656d" fill-opacity=".55" stroke="none"/>
      <rect x="178.5" y="11" width="1.3" height="22" fill="#5d656d" fill-opacity=".55" stroke="none"/>
      <path d="M186,12.5 H200 A9.5,9.5 0 0 1 200,31.5 H186 Z" fill="url(#pc-eraser)"/>
      <line x1="188" y1="15" x2="199" y2="15" stroke="#fbe0dd" stroke-opacity=".85" stroke-width="1.2" stroke-linecap="round"/>
    </g>
  </svg>`;
}

function menu() {
  Object.assign(game, { mode: "", training: false });
  clearStage("");
  const tips = ["Rule of thumb: could a stranger use it to find ONE person? Then it's PII.", "Collect less, leak less.", "Masking keeps the answer and loses the person.",
                "Always scan the clean file. Trust, but check.", `Today is Case #${caseNumber()}. Streak: ${save.daily.streak} day(s).`];
  stage.innerHTML = `<div class="desk">
    <div class="paper folder" id="folder">${clipSVG()}
      <div class="received"><small>RECEIVED</small><b>${stampDate()}</b><small>ORLANDO DATA ANALYTICS</small></div>
      <p class="logo-1">AMAKOBE</p><p class="logo-2">PII PATROL</p>
      <div class="subline">Orlando Data Analytics // Privacy Desk</div>
      <label for="name">ANALYST NAME:</label><input id="name" maxlength="14" autocomplete="off" value="${esc(game.name || save.name || "")}">
      <label>DIFFICULTY:</label><div class="pills" id="pills"></div><p class="blurb" id="blurb"></p>
      ${coffeeSVG()}
      <div class="sticky on-desk" style="--a:-5deg">${pick(tips)}</div>
    </div>
    <div class="tray" id="tray"></div>
    ${pencilSVG()}</div>`;
  const folder = document.getElementById("folder"), conf = el("div", "stamp conf", "CONFIDENTIAL"); conf.style.setProperty("--c", "var(--red)"); conf.style.setProperty("--a", "-14deg"); conf.style.animation = "none"; folder.appendChild(conf);
  const input = document.getElementById("name"), pills = document.getElementById("pills"), blurb = document.getElementById("blurb");
  Object.keys(DIFFICULTY).forEach(name => {
    const p = el("button", "pill" + (name === game.difficulty ? " on" : ""), name.toUpperCase());
    p.onclick = () => { game.difficulty = name; play("click"); pills.querySelectorAll(".pill").forEach(x => x.classList.toggle("on", x.textContent === name.toUpperCase())); blurb.textContent = DIFFICULTY[name].blurb; };
    pills.appendChild(p);
  });
  blurb.textContent = level().blurb;
  const start = fn => { game.name = input.value.trim().slice(0, 14) || "Rookie"; save.name = game.name; writeSave(); fn(); };
  const tray = document.getElementById("tray");
  MODES.forEach(([key, title, line, fn, color]) => {
    const b = el("button", "mode", `<b>${title}</b><span class="line">${line}</span>${title === "DAILY CASE" ? `<span class="streak">#${caseNumber()}  streak ${save.daily.streak}</span>` : ""}`);
    b.onclick = () => start(fn);
    game.keys[key] = b.onclick;
    tray.appendChild(b);
  });
  game.keys.enter = () => start(story);
  const row = el("div", "row");
  row.append(stampButton("[L] BOARD", "amber", leaderboardScreen, "l", "desk", true), stampButton("[B] BADGES", "amber", badgesScreen, "b", "desk", true),
             stampButton("[S] SETTINGS", "amber", settingsScreen, "s", "desk", true));
  tray.appendChild(row);
  const stats = el("p", "stats", `badges ${save.badges.length}/${Object.keys(BADGES).length}   lessons ${save.lessons.length}/${MINIGAMES.length}   shifts ${save.scores.length}<br>`);
  const snd = el("span", "toggle", `[M] SOUND ${save.muted ? "OFF" : "ON"}`);
  snd.onclick = () => { save.muted = !save.muted; writeSave(); play("click"); snd.textContent = `[M] SOUND ${save.muted ? "OFF" : "ON"}`; };
  stats.appendChild(snd);
  tray.appendChild(stats);
  input.addEventListener("keydown", e => { if (e.key === "Enter") start(story); });
  if (!("ontouchstart" in window)) input.focus();
}
function leaderboardScreen(mode = "Story") {
  clearStage("LEADERBOARD");
  const tabs = el("div", "tabs");
  ["Story", "Daily Case", "Overtime", "Practice"].forEach(m => tabs.appendChild(stampButton(m.toUpperCase(), m === mode ? "amber" : "faded", () => leaderboardScreen(m), null, "desk", true)));
  stage.appendChild(tabs);
  stage.insertAdjacentHTML("beforeend", boardHtml(mode, 10));
  stage.appendChild(btnRow(stampButton("BACK", "paper", menu, "escape", "desk", true)));
}
function badgesScreen() {
  clearStage("BADGE SHELF");
  const colors = ["red", "green", "blue", "amber", "ink", "blue", "green"];
  stage.insertAdjacentHTML("beforeend", `<div class="card shelf slide"><h2>BADGE SHELF <small>${save.badges.length} of ${Object.keys(BADGES).length} earned. Easy at the top, hard at the bottom.</small></h2><div class="badges">` +
    Object.entries(BADGES).map(([key, [name, how]], i) => { const got = save.badges.includes(key); return `<div class="badge ${got ? "" : "locked"}" style="--c:var(--${colors[i % colors.length]})"><div class="pin">${got ? "*" : "?"}</div><div><b>${name.toUpperCase()}</b><span>${how}</span></div></div>`; }).join("") + "</div></div>");
  stage.appendChild(btnRow(stampButton("BACK", "paper", menu, "escape", "desk", true)));
}

// ---------- settings: sound, tutorials, shake, the look, the data files ----------
function applyTheme() { document.documentElement.dataset.theme = save.theme || "classic"; }
function settingsScreen() {
  clearStage("SETTINGS");
  const card = el("div", "card settings slide", "<h2>SETTINGS</h2>");
  const row = (label, hint, on, flip, key) => {
    const r = el("div", "setrow", `<div><b>${label}</b><small>${hint}</small></div>`);
    r.appendChild(stampButton(on ? "ON" : "OFF", on ? "green" : "faded", () => { flip(); play("click"); settingsScreen(); }, key, "card", true));
    card.appendChild(r);
  };
  row("SOUND", "stamps, bleeps and the fuse ticking  [M]", !save.muted, () => { save.muted = !save.muted; writeSave(); }, "m");
  row("TUTORIALS", "a how-to card before every minigame  [T]", save.tutorials !== false, () => { save.tutorials = save.tutorials === false; writeSave(); }, "t");
  row("SCREEN SHAKE", "the screen rattle and red flash on mistakes  [K]", save.shake !== false, () => { save.shake = save.shake === false; writeSave(); }, "k");
  card.appendChild(el("h3", "", "LOOK"));
  const looks = el("div", "looks");
  LOOKS.forEach(([key, name, blurb, sw]) => {
    const b = el("button", "look" + ((save.theme || "classic") === key ? " on" : ""),
      `<span class="sw">${sw.map(c => `<i style="background:${c}"></i>`).join("")}</span><span><b>${name}</b><span>${blurb}</span></span>`);
    b.onclick = () => { save.theme = key; if (!save.looks.includes(key)) save.looks.push(key); writeSave(); applyTheme(); play("level"); if (save.looks.length >= 3) award("fashionista"); settingsScreen(); };
    looks.appendChild(b);
  });
  card.appendChild(looks);
  card.appendChild(el("h3", "", "DATA"));
  const data = el("div", "btns left");
  data.appendChild(stampButton("PEEK: RAW vs CLEAN", "blue", peekScreen, "p", "card", true));
  const link = (text, file) => { const a = el("a", "stamp-btn sm", text); a.href = file; a.setAttribute("download", ""); a.style.setProperty("--c", "var(--amber)"); a.style.setProperty("--bg", "var(--card)"); return a; };
  data.appendChild(link("DOWNLOAD THE FAKE DATASET (.CSV)", "FAKE-datasetPII.csv"));
  // the original Excel file sits next to this page on the real site. Only offer it when it is really there.
  fetch("FAKE-datasetPII.xlsx", { method: "HEAD" }).then(r => { if (r.ok && game.round === "SETTINGS") data.appendChild(link("ORIGINAL .XLSX", "FAKE-datasetPII.xlsx")); }).catch(() => {});
  card.appendChild(data);
  let armed = false;
  const wipe = stampButton("WIPE SAVE FILE", "red", () => {
    if (!armed) { armed = true; wipe.textContent = "SURE? PRESS AGAIN"; return; }
    save = structuredClone(EMPTY); writeSave(); applyTheme(); toast("Save file wiped. Fresh start."); menu();
  }, null, "card", true);
  const wiperow = el("div", "setrow", "<div><b>WIPE SAVE FILE</b><small>scores, badges, lessons and settings. Gone for good.</small></div>");
  wiperow.appendChild(wipe); card.appendChild(wiperow);
  stage.appendChild(card);
  stage.appendChild(btnRow(stampButton("BACK", "paper", menu, "escape", "desk", true)));
}
function peekScreen() {                        // eight raw rows next to eight clean rows: the whole project on one screen
  clearStage("THE FILES");
  award("curious");
  const table = (cols, rows, cls) => `<div class="card peek ${cls}"><table><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${
    rows.map(r => `<tr>${r.map(v => `<td>${esc(String(v).slice(0, 19))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  stage.insertAdjacentHTML("beforeend",
    `<p class="hint"><b style="color:var(--red)">BEFORE:</b> the raw file, ${DATA.rows.toLocaleString()} rows of fake people (names, SSNs, cards, phones...)</p>` +
    table(DATA.rawPeek.cols, DATA.rawPeek.rows, "raw") +
    `<p class="hint"><b style="color:var(--green)">AFTER:</b> what the game hands the manager. Nothing here points at one person.</p>` +
    table(["USER ID", "CARD TYPE", "ZIP CODE", "AGE RANGE"], DATA.cleanSample.slice(0, 8), "clean") +
    `<p class="hint small">All of this data is fake and was made for class.</p>`);
  stage.appendChild(btnRow(stampButton("BACK", "paper", settingsScreen, "escape", "desk", true)));
}

// ---------- boot ----------
{
  const boot = data => { if (data && data.name) game.name = data.name; if (data && DIFFICULTY[data.difficulty]) game.difficulty = data.difficulty; applyTheme(); menu(); };
  window.claude?.hot?.snapshot?.(() => ({ name: game.name, difficulty: game.difficulty }));
  window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot({});
}
