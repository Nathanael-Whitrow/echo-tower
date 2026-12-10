// Engine tests. Run with:  ./tests/run.sh
// (uses macOS's built-in JavaScriptCore, or `node tests/engine.test.js` if Node is installed)

import { createTower, checkMove, applyMove } from '../src/engine/tower.js';
import { simulate, countMoves, rehearse, perform } from '../src/engine/rite.js';
import { optimalMoves, optimalMinutes, optimalStateAt, optimalStackAt } from '../src/engine/optimal.js';
import { formatDuration, formatCount, formatClock, bearers } from '../src/engine/time.js';
import { LEVELS, PEG_INDEX } from '../src/levels.js';
import { SOLUTIONS } from '../src/solutions.js';
import { buildProgram, parchmentUsed, scrollsUsed, trayStamps, wouldLoop } from '../src/program.js';

const log = globalThis.print ?? console.log;
let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (e) {
    failed++;
    log(`✗ ${name}\n    ${e.message}`);
  }
}

function eq(actual, expected, what = '') {
  const a = typeof actual === 'bigint' ? actual.toString() : JSON.stringify(actual);
  const b = typeof expected === 'bigint' ? expected.toString() : JSON.stringify(expected);
  if (a !== b) throw new Error(`${what} expected ${b}, got ${a}`);
}

const move = (from, to) => ({ t: 'move', from, to });
const call = (rite, from, to, n) => (n === undefined ? { t: 'call', rite, from, to } : { t: 'call', rite, n, from, to });

const R = {
  kind: 'general',
  base: [move('x', 'z')],
  step: [call('R', 'x', 'y', 'n-1'), move('x', 'z'), call('R', 'y', 'z', 'n-1')],
};

// ---------------------------------------------------------------- tower

test('legal and illegal moves', () => {
  const t = createTower(2);
  eq(checkMove(t, 0, 2), null);
  eq(checkMove(t, 1, 2).code, 'emptyPeg');
  eq(checkMove(t, 0, 0).code, 'samePeg');
  applyMove(t, 0, 1);
  eq(checkMove(t, 0, 1).code, 'bigOnSmall');
});

// ---------------------------------------------------------------- rites

test('hand-written three-disc rite', () => {
  const main = [move('A', 'C'), move('A', 'B'), move('C', 'B'), move('A', 'C'), move('B', 'A'), move('B', 'C'), move('A', 'C')];
  const r = simulate({ main, rites: {} }, createTower(3), 2);
  eq(r.ok && r.solved, true);
  eq(r.moves, 7);
  eq(r.minutes, 11);
});

test('illegal move reports the tile it came from', () => {
  const main = [move('A', 'C'), move('A', 'C')];
  const r = simulate({ main, rites: {} }, createTower(2), 2);
  eq(r.ok, false);
  eq(r.error.code, 'bigOnSmall');
  eq(r.error.ref, { scroll: 'main', index: 1 });
});

test('fixed sigils R₂ and R₃ with peg variables', () => {
  const rites = {
    'R₂': { kind: 'fixed', body: [move('x', 'y'), move('x', 'z'), move('y', 'z')] },
    'R₃': { kind: 'fixed', body: [call('R₂', 'x', 'y'), move('x', 'z'), call('R₂', 'y', 'z')] },
  };
  const main = [call('R₃', 'A', 'B'), move('A', 'C'), call('R₃', 'B', 'C')];
  const r = simulate({ main, rites }, createTower(4), 2);
  eq(r.ok && r.solved, true);
  eq(r.moves, 15);
});

test('general rite R solves 1..10 discs optimally', () => {
  for (let n = 1; n <= 10; n++) {
    const r = simulate({ main: [call('R', 'A', 'C', n)], rites: { R } }, createTower(n), 2);
    eq(r.ok && r.solved, true, `n=${n}`);
    eq(BigInt(r.moves), optimalMoves(n), `moves n=${n}`);
    eq(BigInt(r.minutes), optimalMinutes(n), `minutes n=${n}`);
  }
});

test('missing base case unrolls forever', () => {
  const broken = { ...R, base: [] };
  const r = simulate({ main: [call('R', 'A', 'C', 3)], rites: { R: broken } }, createTower(3), 2);
  eq(r.ok, false);
  eq(r.error.code, 'tooDeep');
  eq(countMoves({ main: [call('R', 'A', 'C', 3)], rites: { R: broken } }), null);
});

test('rite calling itself with n never ends', () => {
  const loop = { ...R, step: [call('R', 'x', 'y', 'n')] };
  const r = simulate({ main: [call('R', 'A', 'C', 3)], rites: { R: loop } }, createTower(3), 2);
  eq(r.error.code, 'tooDeep');
});

test('countMoves is exact for 64 discs', () => {
  eq(countMoves({ main: [call('R', 'A', 'C', 64)], rites: { R } }), optimalMoves(64));
  eq(optimalMoves(64), 18446744073709551615n);
});

test('rehearsal accepts R and rejects swapped pegs', () => {
  eq(rehearse({ main: [], rites: { R } }, 'R').ok, true);
  const swapped = { ...R, step: [call('R', 'x', 'z', 'n-1'), move('x', 'z'), call('R', 'y', 'z', 'n-1')] };
  eq(rehearse({ main: [], rites: { R: swapped } }, 'R').ok, false);
});

test('rites with real pegs, and the journey a tower takes', () => {
  const rites = {
    P: { kind: 'fixed', body: [move('A', 'B'), move('A', 'C'), move('B', 'C')] },
    Q: { kind: 'fixed', body: [move('C', 'B'), move('C', 'A'), move('B', 'A')] },
  };
  const main = [{ t: 'call', rite: 'P' }, { t: 'call', rite: 'Q' }, { t: 'call', rite: 'P' }];
  const r = simulate({ main, rites }, createTower(2), 2);
  eq(r.ok && r.solved, true);
  eq(r.journey, [2, 0, 2]);
});

test('bearers: one monk for the smallest disc, ten for the sixty-fourth', () => {
  eq([1, 2, 3, 8, 64].map(bearers), [1, 2, 3, 5, 10]);
});

// ---------------------------------------------------------------- closed forms

test('optimalStateAt matches real performance at every step', () => {
  for (const [n, from, to] of [[5, 0, 2], [6, 0, 2], [4, 1, 0]]) {
    const names = ['A', 'B', 'C'];
    const tower = createTower(n, from);
    let m = 0n;
    eq(optimalStateAt(n, m, from, to).pegs, tower.pegs, `n=${n} start`);
    const program = { main: [call('R', names[from], names[to], n)], rites: { R } };
    const t2 = createTower(n, from);
    for (const ev of perform(program)) {
      if (ev.type !== 'move') continue;
      applyMove(t2, ev.from, ev.to);
      m++;
      eq(optimalStateAt(n, m, from, to).pegs, t2.pegs, `n=${n} m=${m}`);
    }
  }
});

test('optimalStackAt depth and labels', () => {
  eq(optimalStackAt(3, 0n).map((f) => [f.n, f.from, f.to]), [[3, 0, 2], [2, 0, 1], [1, 0, 2]]);
  eq(optimalStackAt(3, 3n).map((f) => f.n), [3]); // the big disc's move
  eq(optimalStackAt(3, 7n), []);
});

// ---------------------------------------------------------------- formatting

test('durations read naturally', () => {
  eq(formatDuration(11), '11 minutes');
  eq(formatDuration(57), '57 minutes');
  eq(formatDuration(502), '8 hours 22 minutes');
  eq(formatDuration(2036), '1.4 days');
  eq(formatDuration(131054), '3 months');
  eq(formatDuration(2097130), '4 years');
  eq(formatDuration(33554406), '64 years');
  eq(formatDuration(8589934558), '16,000 years');
  eq(formatDuration(Number(optimalMinutes(40))), '4.2 million years');
  eq(formatDuration(Number(optimalMinutes(64))), '70 trillion years');
});

test('counts and clock', () => {
  eq(formatCount(65535), '65,535');
  eq(formatCount(optimalMoves(64)), '1.8 × 10¹⁹');
  eq(formatClock(0), 'Day 1 · 07:00');
  eq(formatClock(11), 'Day 1 · 07:11');
});


// ---------------------------------------------------------------- levels

test('every level has a solution that earns its seals', () => {
  for (const level of LEVELS) {
    const sol = SOLUTIONS[level.id];
    if (!sol) throw new Error(`no solution for ${level.id}`);
    const { library, draft } = sol;
    if (level.singleScroll && sol.perform.length !== 1) throw new Error(`${level.id}: must be one performance`);
    const tower = createTower(level.n, PEG_INDEX[level.from]);
    let moves = 0;
    let minutes = 0;
    const journey = [];
    for (const id of sol.perform) {
      const r = simulate(buildProgram(library, draft, id), tower, PEG_INDEX[level.to]);
      eq(r.ok, true, `${level.id} performing ${id}`);
      moves += r.moves;
      minutes += r.minutes;
      journey.push(...r.journey);
    }
    eq(tower.pegs[PEG_INDEX[level.to]].length, level.n, `${level.id} solved`);
    if (level.kept && sol.perform.includes('draft')) throw new Error(`${level.id}: must perform a kept scroll`);
    if (level.route) eq(journey.map((p) => 'ABC'[p]), level.route, `${level.id} route`);
    if (level.seals?.minutes && minutes > level.seals.minutes) throw new Error(`${level.id}: ${minutes} minutes > ${level.seals.minutes}`);
    const performed = sol.perform[sol.perform.length - 1];
    if (level.seals?.parchment) {
      const used = parchmentUsed(library, draft, performed);
      if (used > level.seals.parchment) throw new Error(`${level.id}: ${used} parchment > ${level.seals.parchment}`);
    }
    const used = scrollsUsed(library, draft, performed);
    if (level.capacity) {
      for (const sc of used) if (sc.marks.length > level.capacity) throw new Error(`${level.id}: ${sc.id} too long`);
    }
    // the sheet written in this level only uses stones from this level's tray
    const tray = trayStamps(level).map((t) => t.from + t.to);
    for (const mk of draft) {
      if (mk.t === 'move' && !tray.includes(mk.from + mk.to)) throw new Error(`${level.id}: stone ${mk.from}→${mk.to} not in tray`);
      if (mk.t === 'call' && !level.references) throw new Error(`${level.id}: tucks in a scroll before that's allowed`);
    }
    if (!level.naming && library.length) throw new Error(`${level.id}: uses the library before naming is taught`);
  }
});

test('a scroll can never end up containing itself', () => {
  const lib = [{ id: 'a', name: 'a', marks: [] }, { id: 'b', name: 'b', marks: [{ t: 'call', rite: 'a' }] }];
  eq(wouldLoop(lib, [], 'a', 'a'), true);
  eq(wouldLoop(lib, [], 'b', 'a'), true); // b already uses a, so a can't use b
  eq(wouldLoop(lib, [], 'a', 'b'), false);
  eq(wouldLoop(lib, [], 'a', 'draft'), false);
});

test('levels without references never tuck scrolls in', () => {
  for (const level of LEVELS.filter((l) => !l.references)) {
    for (const sc of SOLUTIONS[level.id].library) {
      if (sc.marks.some((mk) => mk.t === 'call')) throw new Error(`${level.id}: library scroll uses a seal`);
    }
  }
});

log(`${passed} passed, ${failed} failed`);
if (failed) throw new Error('tests failed');
