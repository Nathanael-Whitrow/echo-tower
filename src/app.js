import { LEVELS, PEG_INDEX } from './levels.js';
import { createTower, isComplete } from './engine/tower.js';
import { countMoves } from './engine/rite.js';
import { formatDuration, formatCount, formatClock, MIN_PER_YEAR } from './engine/time.js';
import { createSky } from './ui/sky.js';
import { createBoard } from './ui/board.js';
import { createDesk } from './ui/desk.js';
import { createIncense } from './ui/incense.js';
import { StepPerformance } from './ui/performance.js';
import { buildProgram, scrollsUsed } from './program.js';
import { SOLUTIONS } from './solutions.js';

const MS_PER_MINUTE = 420; // how long one monastery minute takes on screen, at most
const MAX_RUN_MS = 22000; // longest a performance should take at 1×
const SPEEDS = [0.25, 0.5, 1, 2, 4, 8, 16];
const STORE_KEY = 'echo-tower-v4';

const params = new URLSearchParams(location.search);
// ?level=<id>&solve loads a known solution into a throwaway library (never saved)
const EPHEMERAL = params.has('solve');

const $ = (id) => document.getElementById(id);
const els = {
  scene: $('scene'), sky: $('sky'), board: $('board'), caption: $('caption'),
  moves: $('moves'), elapsed: $('elapsed'), incense: $('incense'),
  stop: $('stopBtn'), reset: $('resetBtn'), slower: $('slowerBtn'), faster: $('fasterBtn'), speed: $('speedLabel'),
  banner: $('banner'),
  book: $('book'), title: $('levelTitle'), intro: $('intro'), goal: $('goal'), note: $('note'), hintBtn: $('hintBtn'), hint: $('hint'),
  seals: $('seals'), scrolls: $('scrolls'), tray: $('tray'),
  modal: $('modal'), levelsBtn: $('levelsBtn'), select: $('levelSelect'),
};

// ------------------------------------------------------------------ storage

function freshStore() {
  return { levels: {}, library: [], current: LEVELS[0].id };
}

function loadStore() {
  if (EPHEMERAL) return freshStore();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return { ...freshStore(), ...JSON.parse(raw) };
  } catch { /* private mode or blocked storage: play without saving */ }
  return freshStore();
}

function saveStore() {
  if (EPHEMERAL) return;
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* ignore */ }
}

const store = loadStore();
const record = (id) => (store.levels[id] ||= {});
const unlocked = (i) => i === 0 || !!store.levels[LEVELS[i - 1].id]?.done;

// ------------------------------------------------------------------ state

let level = null;
let tower = null;
let perf = null;
let speedIndex = SPEEDS.indexOf(1);
let worldMinutes = 0;
let rateNow = 0;
let dirty = true;
let lastStackVersion = -1;
// Everything since the tower was last reset: performances follow on from
// wherever the last one left the tower.
let baseMinutes = 0;
let baseMoves = 0;
let baseDiscs = []; // the disc carried by every move, for the incense
let journey = []; // pegs the whole tower has arrived on
let lastFull = 0; // the peg the whole tower last stood on
let performed = []; // scroll ids performed since the reset

const sky = createSky(els.sky);
const board = createBoard(els.board);
const desk = createDesk(els.scrolls, els.tray, {
  onChange: () => {
    saveStore();
    hideBanner();
    desk.clearMarks();
  },
  onPerform: (id) => startPerformance(id),
  onMessage: (text) => showBanner(text, 'info'),
  isReferenced: (id) => {
    const drafts = Object.values(store.levels).map((r) => r.draft || []);
    return [...store.library.map((s) => s.marks), ...drafts].some((list) => list.some((m) => m.t === 'call' && m.rite === id));
  },
});
const incense = createIncense(els.incense);

const draftOf = (lvl) => (record(lvl.id).draft ||= []);
const startPeg = () => PEG_INDEX[level.from];
const targetPeg = () => PEG_INDEX[level.to];

// ------------------------------------------------------------------ level screen

function openLevel(id) {
  if (perf) { perf = null; setRunning(false); }
  level = LEVELS.find((l) => l.id === id) || LEVELS[0];
  store.current = level.id;
  saveStore();
  desk.load(level, store.library, draftOf(level));
  els.book.textContent = level.book;
  els.title.textContent = level.title;
  els.intro.innerHTML = level.intro.map((p) => `<p>${p}</p>`).join('');
  els.goal.innerHTML = `<span class="goal-label">Goal</span> ${level.goal}`;
  els.note.innerHTML = level.note || '';
  els.note.hidden = !level.note;
  els.hint.hidden = true;
  els.hint.textContent = level.hint;
  els.hintBtn.hidden = !level.hint;
  hideBanner();
  resetScene();
  renderSeals();
  closeSelect();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetScene() {
  tower = createTower(level.n, startPeg());
  board.setTower(tower);
  worldMinutes = 0;
  rateNow = 0;
  baseMinutes = 0;
  baseMoves = 0;
  baseDiscs = [];
  journey = [];
  lastFull = startPeg();
  performed = [];
  desk.clearMarks();
  incense.reset(level.seals?.minutes ?? 2 ** (level.n + 1) - level.n - 2);
  updateStats(0);
  dirty = true;
}

function renderSeals() {
  const s = level.seals || {};
  const rec = record(level.id);
  const parts = [];
  if (s.parchment) parts.push(`<span class="seal-goal ${rec.parchment ? 'earned' : ''}"><span class="seal-icon">✒</span> Parchment: ${s.parchment} mark${s.parchment === 1 ? '' : 's'} or fewer</span>`);
  if (s.minutes) parts.push(`<span class="seal-goal ${rec.incense ? 'earned' : ''}"><span class="seal-icon">♨</span> Incense: ${s.minutes} minute${s.minutes === 1 ? '' : 's'} or less</span>`);
  els.seals.innerHTML = parts.join('');
}

function updateStats(moves) {
  els.moves.textContent = formatCount(moves);
  els.elapsed.textContent = formatDuration(worldMinutes);
}

// ------------------------------------------------------------------ banner & modal

function showBanner(message, kind = 'info') {
  els.banner.className = `banner ${kind}`;
  els.banner.innerHTML = `<p>${message}</p>`;
  els.banner.hidden = false;
}

function hideBanner() {
  els.banner.hidden = true;
}

function showModal(html) {
  els.modal.querySelector('.modal-card').innerHTML = html;
  els.modal.hidden = false;
  els.modal.querySelector('button.primary')?.focus();
}

function closeModal() {
  els.modal.hidden = true;
}

els.modal.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (e.target === els.modal || act === 'stay') closeModal();
  if (act === 'next') {
    closeModal();
    const i = LEVELS.indexOf(level);
    if (i < LEVELS.length - 1) openLevel(LEVELS[i + 1].id);
    else openSelect();
  }
});

// ------------------------------------------------------------------ performing

function setRunning(running) {
  els.stop.hidden = !running;
  desk.setDisabled(running);
}

function startPerformance(scrollId) {
  if (perf) return;
  hideBanner();
  desk.clearMarks();
  const library = store.library;
  const draft = draftOf(level);
  const used = scrollsUsed(library, draft, scrollId);
  if (level.capacity) {
    const long = used.find((s) => s.marks.length > level.capacity);
    if (long) {
      showBanner(`“${desk.nameOf(long.id)}” is ${long.marks.length} marks long, but today’s strips only hold ${level.capacity}.`, 'warn');
      return;
    }
  }
  // A finished commission starts again from the beginning.
  if (baseMoves && isComplete(tower, targetPeg()) && (!level.route || journey.length >= level.route.length)) resetScene();
  const program = buildProgram(library, draft, scrollId);
  const total = countMoves(program);
  const estimate = total === null ? 60 : Number(total) * 2;
  const natural = estimate * MS_PER_MINUTE;
  const rate = (natural > MAX_RUN_MS ? estimate / MAX_RUN_MS : 1 / MS_PER_MINUTE) * SPEEDS[speedIndex];
  perf = new StepPerformance({ program, tower, target: targetPeg(), rate });
  perf.lastFull = lastFull;
  performed.push(scrollId);
  lastStackVersion = -1;
  setRunning(true);
  desk.setPerforming(used.length > 1 ? used.map((s) => s.id) : []);
}

// Stopping keeps the tower as it is; a disc in the monks' hands goes back.
function stopPerformance() {
  if (!perf) return;
  const stopped = perf;
  perf = null;
  if (stopped.current) stopped.tower.pegs[stopped.current.from].push(stopped.current.disc);
  absorb(stopped);
  tower = stopped.tower;
  board.setTower(tower);
  setRunning(false);
  desk.setPerforming(null);
  desk.mark('current', null);
  updateStats(baseMoves);
  incense.update(baseDiscs, null);
  dirty = true;
}

function absorb(p) {
  baseMinutes += p.minutes;
  baseMoves += p.moves;
  baseDiscs = baseDiscs.concat(p.discs);
  journey.push(...p.journey.map((k) => 'ABC'[k]));
  lastFull = p.lastFull;
  worldMinutes = baseMinutes;
}

const RESET_TIP = 'Press <b>Reset tower</b> to start over.';

function finishPerformance() {
  const r = perf.result;
  const finished = perf;
  perf = null;
  setRunning(false);
  desk.setPerforming(null);
  desk.mark('current', null);
  absorb(finished);
  tower = finished.tower;
  board.setTower(tower);
  updateStats(baseMoves);
  incense.update(baseDiscs, null);

  if (!r.ok) {
    if (r.error.ref) desk.mark('error', r.error.ref);
    if (r.error.peg !== undefined) board.flashPeg(r.error.peg);
    showBanner(`${r.error.message} The monks stop and wait.`, 'warn');
    return;
  }

  if (level.route) {
    const route = level.route;
    const onTrack = journey.every((p, i) => p === route[i]) && journey.length <= route.length;
    if (!onTrack) {
      showBanner(`The festival route is ${route.join(', ')}, but the tower went to ${journey.join(', ')}. ${RESET_TIP}`, 'warn');
      return;
    }
    if (journey.length < route.length) {
      const done = journey.length ? `The tower has been to ${journey.join(', ')}.` : 'The tower hasn’t finished a journey yet.';
      showBanner(`${done} Still to come: ${route.slice(journey.length).join(', ')}.`, 'info');
      return;
    }
  } else if (!isComplete(tower, targetPeg())) {
    showBanner(`The scroll is finished, but the tower isn’t standing on peg ${level.to} yet. You can perform another scroll from here, or reset the tower.`, 'info');
    return;
  }
  if (level.singleScroll && performed.length > 1) {
    showBanner(`The tower made it, but it took ${performed.length} performances. The abbot wants <b>one scroll</b> the monks can follow from beginning to end. ${RESET_TIP}`, 'info');
    return;
  }
  celebrate();
}

function celebrate() {
  const rec = record(level.id);
  const firstTime = !rec.done;
  rec.done = true;
  const s = level.seals || {};
  const results = [];
  if (s.parchment) {
    const ids = new Set(performed.flatMap((id) => scrollsUsed(store.library, draftOf(level), id).map((x) => x.id)));
    const used = [...ids].reduce((sum, id) => sum + (id === 'draft' ? draftOf(level) : store.library.find((x) => x.id === id)?.marks ?? []).length, 0);
    const ok = used <= s.parchment;
    rec.parchment = rec.parchment || ok;
    results.push(`<li class="${ok ? 'earned' : ''}"><span class="seal-icon">✒</span> Seal of Parchment: ${used} mark${used === 1 ? '' : 's'} <small>(aim: ${s.parchment} or fewer)</small></li>`);
  }
  if (s.minutes) {
    const ok = baseMinutes <= s.minutes;
    rec.incense = rec.incense || ok;
    results.push(`<li class="${ok ? 'earned' : ''}"><span class="seal-icon">♨</span> Seal of Incense: ${formatDuration(baseMinutes)} <small>(aim: ${s.minutes} or less)</small></li>`);
  }
  saveStore();
  renderSeals();

  const i = LEVELS.indexOf(level);
  const last = i === LEVELS.length - 1;
  showModal(`
    <p class="modal-kicker">${level.book}</p>
    <h2>${level.title}</h2>
    <p class="modal-stats">${formatCount(baseMoves)} move${baseMoves === 1 ? '' : 's'} · ${formatDuration(baseMinutes)}</p>
    <p>${level.success}</p>
    ${results.length ? `<ul class="seal-results">${results.join('')}</ul>` : ''}
    ${firstTime && !last ? `<p class="unlocked">Unlocked: <b>${LEVELS[i + 1].title}</b></p>` : ''}
    ${last ? '<p class="unlocked">That’s every commission so far. More are being written.</p>' : ''}
    <div class="modal-actions">
      <button data-act="stay" class="secondary">Stay here</button>
      <button data-act="next" class="primary">${last ? 'All commissions' : 'Next commission →'}</button>
    </div>`);
}

// ------------------------------------------------------------------ frame loop

function tick(dt) {
  if (!perf) return;
  perf.step(dt);
  worldMinutes = baseMinutes + perf.worldMinutes;
  rateNow = perf.rate;
  board.setTower(perf.tower);
  const f = perf.flight;
  if (f) board.setMoving(f.disc, f.from, f.to, f.p);
  incense.update(perf.discs.length ? baseDiscs.concat(perf.discs) : baseDiscs, f ? { disc: f.disc, p: f.p } : null);
  if (perf.stackVersion !== lastStackVersion) {
    lastStackVersion = perf.stackVersion;
    desk.showStack(perf.stack.length > 1 ? [...perf.stack] : []);
  }
  if (f && perf.msPerMinute() >= 120) desk.mark('current', f.ref);
  else desk.mark('current', null);
  updateStats(baseMoves + perf.moves);
  if (perf.done) finishPerformance();
  dirty = true;
}

function paint() {
  const info = sky.render(worldMinutes, perf ? rateNow : 0);
  board.setTime(worldMinutes, info);
  els.caption.textContent = formatClock(worldMinutes, (rateNow * 1000) / MIN_PER_YEAR);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(64, now - last);
  last = now;
  tick(dt);
  if (dirty) {
    paint();
    dirty = !!perf;
  }
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------------ controls

els.stop.addEventListener('click', stopPerformance);
els.reset.addEventListener('click', () => {
  if (perf) { perf = null; setRunning(false); desk.setPerforming(null); }
  hideBanner();
  resetScene();
});

function setSpeed(i) {
  const next = Math.max(0, Math.min(SPEEDS.length - 1, i));
  const factor = SPEEDS[next] / SPEEDS[speedIndex];
  speedIndex = next;
  els.speed.textContent = `${SPEEDS[speedIndex]}×`;
  if (perf) perf.rate *= factor;
}
els.slower.addEventListener('click', () => setSpeed(speedIndex - 1));
els.faster.addEventListener('click', () => setSpeed(speedIndex + 1));
els.hintBtn.addEventListener('click', () => { els.hint.hidden = !els.hint.hidden; });

// ------------------------------------------------------------------ level select

function renderSelect() {
  let html = '<div class="select-card"><div class="select-head"><h2>Commissions</h2><button data-act="close" class="icon" aria-label="Close">✕</button></div>';
  let book = '';
  LEVELS.forEach((l, i) => {
    if (l.book !== book) {
      if (book) html += '</div>';
      book = l.book;
      html += `<h3>${book}</h3><div class="level-grid">`;
    }
    const rec = store.levels[l.id] || {};
    const open = unlocked(i);
    const badges = [rec.parchment ? '<span title="Seal of Parchment">✒</span>' : '', rec.incense ? '<span title="Seal of Incense">♨</span>' : ''].join('');
    html += `
      <button class="level-card${open ? '' : ' locked'}${rec.done ? ' done' : ''}${l.id === level?.id ? ' current' : ''}" ${open ? `data-level="${l.id}"` : 'disabled'} aria-label="${open ? '' : 'Locked: '}${l.title}">
        <span class="level-num">${open ? i + 1 : '🔒'}</span>
        <span class="level-title">${l.title}</span>
        <span class="level-state">${rec.done ? `<span class="done-mark">✓</span>${badges}` : open ? 'Not yet performed' : 'Locked'}</span>
      </button>`;
  });
  html += '</div><button data-act="reset-progress" class="link forget">Forget all progress and scrolls</button></div>';
  els.select.innerHTML = html;
}

function openSelect() {
  renderSelect();
  els.select.hidden = false;
}

function closeSelect() {
  els.select.hidden = true;
}

els.levelsBtn.addEventListener('click', openSelect);
els.select.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (e.target === els.select || button?.dataset.act === 'close') closeSelect();
  if (button?.dataset.level) openLevel(button.dataset.level);
  if (button?.dataset.act === 'reset-progress' && confirm('Forget every commission, seal and scroll in the library?')) {
    Object.assign(store, freshStore());
    store.library.length = 0;
    saveStore();
    openLevel(LEVELS[0].id);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeModal(); closeSelect(); }
});

new ResizeObserver(() => {
  sky.resize();
  dirty = true;
}).observe(els.scene);

// ------------------------------------------------------------------ start

function firstLevel() {
  const i = LEVELS.findIndex((l) => l.id === store.current);
  if (i >= 0 && unlocked(i)) return store.current;
  const next = LEVELS.findIndex((l, k) => unlocked(k) && !store.levels[l.id]?.done);
  return LEVELS[next >= 0 ? next : 0].id;
}

// Developer options: ?level=<id> opens any level (even a locked one);
// adding &solve loads its known solution into a throwaway library, performs
// it, and fast-forwards &at=<ms> of real time.
const requested = params.get('level');
openLevel(requested && LEVELS.some((l) => l.id === requested) ? requested : firstLevel());
if (EPHEMERAL && SOLUTIONS[level.id]) {
  const sol = JSON.parse(JSON.stringify(SOLUTIONS[level.id]));
  store.library.push(...sol.library);
  draftOf(level).push(...sol.draft);
  desk.load(level, store.library, draftOf(level));
  const at = Number(params.get('at') || 0);
  let t = 0;
  for (const id of sol.perform) {
    startPerformance(id);
    while (perf && t < at) { tick(16); t += 16; }
    if (perf || t >= at) break;
  }
  paint();
}
window.echoTower = { LEVELS, store };
requestAnimationFrame(frame);
