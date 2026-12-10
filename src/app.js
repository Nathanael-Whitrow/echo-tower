import { LEVELS, PEG_INDEX } from './levels.js';
import { createTower, isComplete } from './engine/tower.js';
import { countMoves } from './engine/rite.js';
import { createSky } from './ui/sky.js';
import { createBoard, BURNERS } from './ui/board.js';
import { createDesk } from './ui/desk.js';
import { StepPerformance } from './ui/performance.js';
import { createSpeaker } from './ui/speaker.js';
import { buildProgram, scrollsUsed } from './program.js';
import { SOLUTIONS } from './solutions.js';
import { createDirector, opening, firstLesson, levelIntro, setback, praise, shownBy } from './story.js';

const MS_PER_MINUTE = 420; // how long one monastery minute takes on screen, at most
const MAX_RUN_MS = 22000; // longest a performance should take at 1×
const STORE_KEY = 'echo-tower-v4';
const DAWN_FROM = -75; // the opening starts before sunrise, this many minutes before the first bell

const params = new URLSearchParams(location.search);
// ?level=<id>&solve loads a known solution into a throwaway library (never saved).
// ?fresh plays as a newcomer, without touching saved progress.
const SOLVE = params.has('solve');
const EPHEMERAL = SOLVE || params.has('fresh');

const $ = (id) => document.getElementById(id);
const els = {
  stage: $('stage'), sky: $('sky'), board: $('board'),
  stop: $('stopBtn'), reset: $('resetBtn'), next: $('nextBtn'), look: $('lookBtn'),
  banner: $('banner'),
  title: $('levelTitle'), goal: $('goal'), againBtn: $('againBtn'), hintBtn: $('hintBtn'), hint: $('hint'),
  seals: $('seals'), scrolls: $('scrolls'), tray: $('tray'), levelsBtn: $('levelsBtn'), select: $('levelSelect'),
  speaker: $('speaker'), curtain: $('curtain'), curtainText: $('curtainText'), skip: $('skipBtn'),
};

// ------------------------------------------------------------------ storage

function freshStore() {
  // seen: the opening, the first lesson, and pieces of the interface met by chance
  return { levels: {}, library: [], current: LEVELS[0].id, seen: {} };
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
store.seen ||= {};
// when the first incense was lit: the burners' one clock
if (!store.incenseLit) {
  store.incenseLit = Date.now();
  saveStore();
}
// ?burnt=<ms> winds the incense clock forward, to look at the burners or the refill
if (params.has('burnt')) store.incenseLit = Date.now() - Number(params.get('burnt'));
const record = (id) => (store.levels[id] ||= {});
const unlocked = (i) => i === 0 || !!store.levels[LEVELS[i - 1].id]?.done || !!store.levels[LEVELS[i].id]?.done;

// ------------------------------------------------------------------ state

let level = null;
let tower = null;
let perf = null;
let worldMinutes = 0;
let dawnAnim = null; // the sun rising during the opening
// The incense burners on the terrace burn in real time, all the time, on one
// clock that carries across lessons and visits. When the last one burns
// out, a monk walks along the row and sets out fresh sticks.
const BURN_MS = 40000; // one burner
const REFILL_MS = 9000; // the monk's walk along the row
const BURN_CYCLE = BURNERS * BURN_MS + REFILL_MS;
let rateNow = 0;
let dirty = true;
let lastStackVersion = -1;
// The current performance's totals. Every performance starts from a fresh
// tower: if the tower has moved, Perform restacks it first.
let baseMinutes = 0;
let baseMoves = 0;
let baseDiscs = []; // the disc carried by every move
let journey = []; // pegs the whole tower has arrived on
let lastFull = 0; // the peg the whole tower last stood on
let performed = []; // scroll ids performed since the reset
let restackTimer = null; // a fresh tower is being set out before a performance

// ------------------------------------------------------------------ events
// The abbot's scripts wait on these: 'stamped', 'perform', 'solved'.

const listeners = new Map();
function emit(event, value) {
  for (const fn of [...(listeners.get(event) || [])]) fn(value);
}
function once(event, fn) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  const set = listeners.get(event);
  const handler = (value) => { set.delete(handler); fn(value); };
  set.add(handler);
  return () => set.delete(handler);
}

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
  onStamp: () => emit('stamped'),
  isReferenced: (id) => {
    const drafts = Object.values(store.levels).map((r) => r.draft || []);
    return [...store.library.map((s) => s.marks), ...drafts].some((list) => list.some((m) => m.t === 'call' && m.rite === id));
  },
});
const speaker = createSpeaker({ root: els.speaker });
const director = createDirector({
  speaker,
  game: {
    once,
    reveal: (...names) => reveal(...names),
    point,
    light,
    unpoint,
    curtainText,
    curtainLift,
    dawn,
  },
});

const draftOf = (lvl) => (record(lvl.id).draft ||= []);
const startPeg = () => PEG_INDEX[level.from];
const targetPeg = () => PEG_INDEX[level.to];

// ------------------------------------------------------------------ level screen

function openLevel(id) {
  director.cancel();
  unpoint();
  speaker.clear();
  els.skip.hidden = true;
  cancelRestack();
  if (perf) { perf = null; setRunning(false); }
  level = LEVELS.find((l) => l.id === id) || LEVELS[0];
  store.current = level.id;
  saveStore();
  desk.load(level, store.library, draftOf(level));
  els.title.textContent = level.title;
  els.goal.innerHTML = level.goal;
  els.hint.hidden = true;
  els.hint.textContent = level.hint;
  els.hintBtn.hidden = !level.hint;
  hideBanner();
  resetScene();
  revealed = baseReveals();
  renderSeals();
  closeSelect();
}

// Open a lesson because the player chose it: the abbot explains it.
function goTo(id) {
  openLevel(id);
  greet();
}

// What the abbot says on arriving at the current lesson, if anything.
function greet() {
  const rec = record(level.id);
  if (level === LEVELS[0] && !store.seen.lesson) {
    director.run('lesson', firstLesson).then((done) => {
      if (!done) return;
      store.seen.lesson = true;
      rec.heard = true;
      saveStore();
    });
    return;
  }
  if (!rec.done && !rec.heard) playIntro();
}

function playIntro() {
  if (director.running) return;
  els.skip.hidden = false;
  director.run('intro', levelIntro, level).then((done) => {
    els.skip.hidden = true;
    if (done) markHeard();
  });
}

function markHeard() {
  record(level.id).heard = true;
  saveStore();
}

// ------------------------------------------------------------------ revealing
// Each piece of the interface appears once the abbot has introduced it.

const LESSON_UI = ['board', 'goal', 'desk', 'parchment', 'stamps', 'perform'];
const BOOK_UI = [...LESSON_UI, 'lessons', 'next', 'seals', 'hint'];
const ALL_UI = [...BOOK_UI, 'reset'];
let revealed = new Set();

// What a player arriving at the current lesson has already been shown: the
// first lesson's pieces, then whatever each lesson's intro introduced, for
// every lesson before this one, and this one too once its intro is heard.
function baseReveals() {
  const set = new Set();
  const add = (list) => list.forEach((n) => set.add(n));
  const at = LEVELS.indexOf(level);
  if (SOLVE) add(BOOK_UI);
  else if (at > 0 || store.seen.lesson) add([...LESSON_UI, 'lessons', 'next']);
  LEVELS.forEach((l, i) => {
    const rec = store.levels[l.id];
    if (i < at || (i === at && (rec?.heard || rec?.done))) add(shownBy(l));
  });
  if (store.seen.reset || SOLVE) set.add('reset');
  if (Object.values(store.levels).some((r) => r.done)) set.add('lessons');
  return set;
}

function reveal(...names) {
  for (const n of names) revealed.add(n);
  if (names.includes('reset') && !store.seen.reset) {
    store.seen.reset = true;
    saveStore();
  }
  applyReveals();
}

// Darken everything but one element, which glows and is the only thing that
// can be pressed (the abbot is pointing at it).
function point(...selectors) {
  unpoint();
  if (selectors.includes('#lookBtn')) els.look.hidden = false;
  for (const s of selectors) document.querySelectorAll(s).forEach((el) => el.classList.add('spotlit'));
  document.body.classList.add('dimmed', 'pointing');
}

// The same, but only to look at: nothing lit can be pressed yet.
function light(...selectors) {
  point(...selectors);
  document.body.classList.add('look-only');
}

function unpoint() {
  document.querySelectorAll('.spotlit').forEach((el) => el.classList.remove('spotlit'));
  els.look.hidden = true;
  document.body.classList.remove('dimmed', 'pointing', 'look-only');
}

function applyReveals() {
  document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.toggle('shown', revealed.has(el.dataset.reveal)));
  for (const n of ALL_UI) document.body.classList.toggle(`show-${n}`, revealed.has(n));
  // Once a lesson is finished, the way on stays open.
  els.next.hidden = !record(level.id).done || LEVELS.indexOf(level) === LEVELS.length - 1;
}

// ------------------------------------------------------------------ the opening

function playOpening() {
  revealed = new Set();
  applyReveals();
  dawnAnim = null;
  worldMinutes = DAWN_FROM;
  dirty = true;
  els.curtain.hidden = false;
  els.skip.hidden = false;
  director.run('opening', opening).then((done) => { if (done) afterOpening(); });
}

function afterOpening() {
  els.skip.hidden = true;
  els.curtain.hidden = true;
  els.curtain.classList.remove('lifting');
  els.curtainText.classList.remove('on');
  dawnAnim = null;
  worldMinutes = 0;
  dirty = true;
  store.seen.opening = true;
  saveStore();
  revealed = baseReveals();
  applyReveals();
  greet();
}

function curtainText(text, instant) {
  els.curtain.hidden = false;
  els.curtain.classList.remove('lifting');
  els.curtainText.textContent = text;
  if (instant) return Promise.resolve();
  requestAnimationFrame(() => requestAnimationFrame(() => els.curtainText.classList.add('on')));
  return new Promise((resolve) => {
    setTimeout(() => els.curtainText.classList.remove('on'), 3600);
    setTimeout(resolve, 5200);
  });
}

function curtainLift(ms) {
  els.curtain.style.setProperty('--lift', `${ms}ms`);
  els.curtain.classList.add('lifting');
  return new Promise((resolve) => {
    setTimeout(() => {
      els.curtain.hidden = true;
      els.curtain.classList.remove('lifting');
      resolve();
    }, ms);
  });
}

// The sun comes up over the sea while the curtain lifts.
function dawn(ms) {
  if (!ms) { dawnAnim = null; worldMinutes = 0; dirty = true; return; }
  dawnAnim = { t0: performance.now(), ms, from: worldMinutes };
}

els.skip.addEventListener('click', () => {
  const running = director.running;
  director.cancel();
  els.skip.hidden = true;
  if (running === 'opening') {
    speaker.clear();
    afterOpening();
  } else if (running === 'intro') {
    speaker.leave();
    unpoint();
    reveal(...shownBy(level));
    markHeard();
  }
});

function resetScene() {
  board.setRoles('ABC'.indexOf(level.from), 'ABC'.indexOf(level.to));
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
  setResetPulse(false);
  desk.clearMarks();
  dirty = true;
}

function renderSeals() {
  const s = level.seals || {};
  const rec = record(level.id);
  const parts = [];
  if (s.parchment) parts.push(`<span class="seal-goal ${rec.parchment ? 'earned' : ''}"><span class="seal-icon">✒</span> Parchment: ${s.parchment} mark${s.parchment === 1 ? '' : 's'} or fewer</span>`);
  if (s.moves) parts.push(`<span class="seal-goal ${rec.moves ? 'earned' : ''}"><span class="seal-icon">⚬</span> Moves: ${s.moves} or fewer</span>`);
  els.seals.innerHTML = parts.join('');
  applyReveals();
}

// ------------------------------------------------------------------ banner

function showBanner(message, kind = 'info') {
  els.banner.className = `banner ${kind}`;
  els.banner.innerHTML = `<p>${message}</p>`;
  els.banner.hidden = false;
}

function hideBanner() {
  els.banner.hidden = true;
}

// ------------------------------------------------------------------ performing

function setRunning(running) {
  els.stop.hidden = !running || !revealed.has('reset');
  desk.setDisabled(running);
}

function setResetPulse(on) {
  els.reset.classList.toggle('pulse', on);
}

function cancelRestack() {
  if (restackTimer === null) return;
  clearTimeout(restackTimer);
  restackTimer = null;
  setRunning(false);
}

function startPerformance(scrollId) {
  if (perf || restackTimer !== null) return;
  hideBanner();
  desk.clearMarks();
  const library = store.library;
  const draft = draftOf(level);
  const used = scrollsUsed(library, draft, scrollId);
  if (level.capacity) {
    const long = used.find((s) => s.marks.length > level.capacity);
    if (long) {
      showBanner(`“${desk.nameOf(long.id)}” is ${long.marks.length} marks long, but today a scroll only holds ${level.capacity}.`, 'warn');
      return;
    }
  }
  // A scroll is always read from the top, on a fresh tower. If the tower has
  // moved, the monks visibly set it back on its starting peg first.
  if (baseMoves) {
    resetScene();
    board.restack();
    showBanner(`The monks return the tower to peg ${level.from}, then begin the scroll from the top.`, 'info');
    setRunning(true);
    restackTimer = setTimeout(() => {
      restackTimer = null;
      setRunning(false);
      beginPerformance(scrollId, used);
    }, 900);
    return;
  }
  beginPerformance(scrollId, used);
}

function beginPerformance(scrollId, used) {
  const library = store.library;
  const draft = draftOf(level);
  const program = buildProgram(library, draft, scrollId);
  const total = countMoves(program);
  const estimate = total === null ? 60 : Number(total) * 2;
  const natural = estimate * MS_PER_MINUTE;
  const rate = natural > MAX_RUN_MS ? estimate / MAX_RUN_MS : 1 / MS_PER_MINUTE;
  perf = new StepPerformance({ program, tower, target: targetPeg(), rate });
  perf.lastFull = lastFull;
  performed.push(scrollId);
  lastStackVersion = -1;
  setRunning(true);
  desk.setPerforming(used.length > 1 ? used.map((s) => s.id) : []);
  emit('perform');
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
  if (baseMoves) setResetPulse(true);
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

// A performance that didn't finish the lesson. The card is the only
// thing the player can use until they choose: look at the tower as it stands,
// or reset it.
function showSetback(heading, message) {
  reveal('reset');
  setResetPulse(true);
  const detail = { heading, message };
  // The first lesson's script deals with it itself, so the lesson carries on.
  if (director.running === 'lesson') emit('setback', detail);
  else director.run('setback', setback, detail);
}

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

  if (!r.ok) {
    if (r.error.ref) desk.mark('error', r.error.ref);
    if (r.error.peg !== undefined) board.flashPeg(r.error.peg);
    // A lone stamp that can't be carried out: they're working a stamp at a time.
    const tip = draftOf(level).length === 1 && level.shortTip;
    showSetback('The monks stop', `${r.error.message} ${tip || 'The monks put down their work and wait.'}`);
    return;
  }

  if (level.route) {
    const route = level.route;
    const onTrack = journey.every((p, i) => p === route[i]) && journey.length <= route.length;
    if (!onTrack) {
      showSetback('Off the route', `The tower should go to ${route.join(', ')}, but it went to ${journey.join(', ')}.`);
      return;
    }
    if (journey.length < route.length) {
      const done = journey.length ? `The tower has been to ${journey.join(', ')}.` : 'The tower didn’t finish a single journey.';
      showSetback('Not all the way round', `The scroll is finished. ${done} Still to come: ${route.slice(journey.length).join(', ')}.`);
      return;
    }
  } else if (!isComplete(tower, targetPeg())) {
    const tip = draftOf(level).length < level.seals?.parchment && level.shortTip;
    showSetback('Not there yet', tip || `The scroll is finished, but the tower isn’t standing on peg ${level.to}.`);
    return;
  }
  if (level.kept && performed[performed.length - 1] === 'draft') {
    showSetback('Not on the shelf yet', 'That works. Now write a name at the top of your scroll, so the librarian can keep it, and perform it from the shelf.');
    return;
  }
  // In the first lesson the abbot does the congratulating.
  const quietly = director.running === 'lesson';
  celebrate(quietly);
  emit('solved');
}

function celebrate(quietly = false) {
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
  if (s.moves) {
    const ok = baseMoves <= s.moves;
    rec.moves = rec.moves || ok;
    results.push(`<li class="${ok ? 'earned' : ''}"><span class="seal-icon">⚬</span> Seal of the Bell: ${baseMoves} move${baseMoves === 1 ? '' : 's'} <small>(aim: ${s.moves} or fewer)</small></li>`);
  }
  saveStore();
  renderSeals();
  if (quietly) return;

  const i = LEVELS.indexOf(level);
  const last = i === LEVELS.length - 1;
  // seals are only talked about once the abbot has introduced them
  const sealed = results.length && revealed.has('seals');
  let line = level.success + (sealed ? `<ul class="seal-results">${results.join('')}</ul>` : '');
  if (!last) line += `<p class="praise-next">${firstTime ? 'Your next lesson is ready' : 'The next lesson'}: <b>${LEVELS[i + 1].title}</b>.</p>`;
  else line += '<p class="praise-next">That’s every lesson so far. More are being written.</p>';
  director.run('praise', praise, line, { next: !last });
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
  if (perf.stackVersion !== lastStackVersion) {
    lastStackVersion = perf.stackVersion;
    desk.showStack(perf.stack.length > 1 ? [...perf.stack] : []);
  }
  if (f && perf.msPerMinute() >= 120) desk.mark('current', f.ref);
  else desk.mark('current', null);
  if (perf.done) finishPerformance();
  dirty = true;
}

function paint() {
  const info = sky.render(worldMinutes, perf ? rateNow : 0);
  board.setTime(worldMinutes, info);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(64, now - last);
  last = now;
  if (dawnAnim && !perf) {
    const p = Math.min(1, (now - dawnAnim.t0) / dawnAnim.ms);
    worldMinutes = dawnAnim.from * (1 - (1 - (1 - p) ** 3));
    if (p >= 1) dawnAnim = null;
    dirty = true;
  }
  tick(dt);
  const burnt = (Date.now() - store.incenseLit) % BURN_CYCLE;
  if (burnt < BURNERS * BURN_MS) board.setIncense(burnt / BURN_MS);
  else board.setIncense(BURNERS, (burnt - BURNERS * BURN_MS) / REFILL_MS);
  if (dirty) {
    paint();
    dirty = !!perf;
  }
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------------ controls

els.stop.addEventListener('click', () => { cancelRestack(); stopPerformance(); });
els.look.addEventListener('click', () => {
  els.look.hidden = true;
  emit('look');
});

els.reset.addEventListener('click', () => {
  emit('reset');
  cancelRestack();
  if (perf) { perf = null; setRunning(false); desk.setPerforming(null); }
  hideBanner();
  resetScene();
});

els.next.addEventListener('click', () => goTo(LEVELS[LEVELS.indexOf(level) + 1].id));
els.hintBtn.addEventListener('click', () => { els.hint.hidden = !els.hint.hidden; });
els.againBtn.addEventListener('click', () => { if (!director.running) playIntro(); });

// ------------------------------------------------------------------ level select

function renderSelect() {
  let html = '<div class="select-card"><div class="select-head"><h2>Lessons</h2><button data-act="close" class="icon" aria-label="Close">✕</button></div>'
    + '<p class="select-intro">Every lesson the abbot has given you. Choose the next one when you’re ready, or return to any you’ve finished and try it again.</p>';
  let book = '';
  LEVELS.forEach((l, i) => {
    if (l.book !== book) {
      if (book) html += '</div>';
      book = l.book;
      html += `<h3>${book}</h3><div class="level-grid">`;
    }
    const rec = store.levels[l.id] || {};
    const open = unlocked(i);
    const badges = (rec.parchment ? '<span title="Seal of Parchment">✒</span>' : '') + (rec.moves ? '<span title="Seal of the Bell">⚬</span>' : '');
    html += `
      <button class="level-card${open ? '' : ' locked'}${rec.done ? ' done' : ''}${l.id === level?.id ? ' current' : ''}" ${open ? `data-level="${l.id}"` : 'disabled'} aria-label="${open ? '' : 'Locked: '}${l.title}">
        <span class="level-num">${open ? i + 1 : '🔒'}</span>
        <span class="level-title">${l.title}</span>
        <span class="level-state">${rec.done ? `<span class="done-mark">✓</span>${badges}` : open ? 'Not yet performed' : 'Locked'}</span>
      </button>`;
  });
  html += '</div><p class="select-foot"><button data-act="opening" class="link">Watch the opening again</button><button data-act="reset-progress" class="link forget">Forget all progress and scrolls</button></p></div>';
  els.select.innerHTML = html;
}

function openSelect() {
  renderSelect();
  els.select.hidden = false;
  emit('book');
}

function closeSelect() {
  els.select.hidden = true;
}

els.levelsBtn.addEventListener('click', openSelect);
els.select.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (e.target === els.select || button?.dataset.act === 'close') closeSelect();
  if (button?.dataset.level) goTo(button.dataset.level);
  if (button?.dataset.act === 'opening') {
    openLevel(LEVELS[0].id);
    playOpening();
  }
  // Forgetting everything asks first, in place in the book's footer.
  if (button?.dataset.act === 'reset-progress') {
    button.closest('.select-foot').innerHTML = '<span class="ask-text">Forget every lesson, seal and scroll?</span><button data-act="keep-progress" class="secondary">Keep them</button><button data-act="forget-progress" class="primary">Forget everything</button>';
  }
  if (button?.dataset.act === 'keep-progress') renderSelect();
  if (button?.dataset.act === 'forget-progress') {
    Object.assign(store, freshStore());
    store.library.length = 0;
    saveStore();
    openLevel(LEVELS[0].id);
    playOpening();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  closeSelect();
});

// Resizing the canvas wipes it, and this runs after the frame has painted, so
// repaint at once. Otherwise the sky is blank for every frame the stage is
// changing size (the desk sliding in or out).
new ResizeObserver(() => {
  sky.resize();
  const w = els.stage.clientWidth;
  if (w) sky.setTowerX((board.pegScreenX(0) + board.pegScreenX(1)) / 2 / w);
  paint();
}).observe(els.stage);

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
// ?say=<n> skips the first n of the abbot's lines, to look at a moment of the
// opening or the first lesson.
const requested = params.get('level');
if (params.has('say')) director.fastForward(Number(params.get('say')) || 0);
if (requested && LEVELS.some((l) => l.id === requested)) {
  openLevel(requested);
  if (!SOLVE) greet();
} else if (!store.seen.opening) {
  openLevel(LEVELS[0].id);
  playOpening();
} else {
  openLevel(firstLevel());
  greet();
}
if (SOLVE && SOLUTIONS[level.id]) {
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
