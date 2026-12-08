// The rite language.
//
// A term is either
//   { t: 'move', from, to }              one disc carried between pegs
//   { t: 'call', rite, n?, from, to }    perform a named rite on a tower
//
// Peg symbols are concrete ('A', 'B', 'C') on the main scroll and variables
// ('x' = start, 'y' = spare, 'z' = end) inside a rite. A call only names the
// start and end pegs; the spare is whichever peg is left over.
//
// The n slot of a call is a number, 'n' or 'n-1'.
//
// A call with no from/to performs a rite written with real pegs (A, B, C),
// such as the festival rites P and Q.
//
// A program is { main: Term[], rites: { [name]: Rite } } where a Rite is
//   { kind: 'fixed', body: Term[] }                  e.g. R₂, or P
//   { kind: 'general', base: Term[], step: Term[] }  R(n): base used when n = 1

import { PEG_NAMES, checkMove, applyMove, topDisc, isComplete, createTower } from './tower.js';

const CONCRETE = { A: 0, B: 1, C: 2 };

export class RiteError extends Error {
  constructor(code, message, ref = null) {
    super(message);
    this.code = code;
    this.ref = ref;
  }
}

export function nLabel(n) {
  if (n === 'n') return 'n';
  if (n === 'n-1') return 'n−1';
  return String(n);
}

export function frameLabel(frame) {
  if (frame.from === undefined) return frame.rite;
  const pegs = `${PEG_NAMES[frame.from]}→${PEG_NAMES[frame.to]}`;
  return frame.n === undefined ? `${frame.rite}(${pegs})` : `${frame.rite}(${frame.n}, ${pegs})`;
}

function resolvePeg(sym, env, ref) {
  if (sym in CONCRETE) return CONCRETE[sym];
  if (env && typeof env[sym] === 'number') return env[sym];
  throw new RiteError('unboundPeg', `The monks don't know which peg “${sym}” means here.`, ref);
}

function evalN(expr, env, ref) {
  if (typeof expr === 'number') return expr;
  if (env && typeof env.n === 'number') {
    if (expr === 'n') return env.n;
    if (expr === 'n-1') return env.n - 1;
  }
  throw new RiteError('noN', 'The monks ask: “How many discs?” Only a rite that was given a number knows what n means.', ref);
}

function chooseBody(rite, name, n) {
  // The base case applies to n = 1, but only if it has been written.
  if (n === 1 && rite.base.length > 0) return { body: rite.base, scroll: `${name}.base` };
  return { body: rite.step, scroll: `${name}.step` };
}

// Yields { type: 'enter' | 'exit' | 'move', ... } events. Throws RiteError.
export function* perform(program, { maxDepth = 60 } = {}) {
  yield* runTerms(program.main, 'main', null, program, maxDepth, 0);
}

function* runTerms(terms, scroll, env, program, maxDepth, depth) {
  for (let i = 0; i < terms.length; i++) {
    const term = terms[i];
    const ref = { scroll, index: i };
    if (term.t === 'move') {
      yield { type: 'move', from: resolvePeg(term.from, env, ref), to: resolvePeg(term.to, env, ref), ref, depth };
    } else {
      yield* runCall(term, ref, env, program, maxDepth, depth + 1);
    }
  }
}

function* runCall(term, ref, env, program, maxDepth, depth) {
  const rite = program.rites[term.rite];
  if (!rite) throw new RiteError('unknownRite', `Nobody in the monastery knows a rite called ${term.rite}.`, ref);
  if (term.from === undefined) {
    // a rite written with real pegs
    if (depth > maxDepth) throw new RiteError('tooDeep', `Rite ${term.rite} keeps calling itself, and the hall fills with Echoes. It never reaches an end.`, ref);
    yield { type: 'enter', rite: term.rite, ref, depth };
    yield* runTerms(rite.body, term.rite, null, program, maxDepth, depth);
    yield { type: 'exit', rite: term.rite, depth };
    return;
  }
  const from = resolvePeg(term.from, env, ref);
  const to = resolvePeg(term.to, env, ref);
  if (from === to) {
    throw new RiteError('samePegs', `${term.rite} is asked to carry a tower from peg ${PEG_NAMES[from]} to peg ${PEG_NAMES[to]}. The monks are confused: it's already there.`, ref);
  }
  const childEnv = { x: from, y: 3 - from - to, z: to };
  let n;
  if (rite.kind === 'general') {
    n = evalN(term.n, env, ref);
    childEnv.n = n;
  }
  if (depth > maxDepth) {
    const message = rite.kind === 'general' && n < 1
      ? `The scroll keeps unrolling down the hall and out of the door. The Echoes are now waiting for a tower of ${n} discs, which nobody has ever seen. When should they stop?`
      : `Echoes keep summoning Echoes, and the hall is full of ghosts. The rite never reaches an end.`;
    throw new RiteError('tooDeep', message, ref);
  }
  yield { type: 'enter', rite: term.rite, n, from, to, ref, depth };
  if (rite.kind === 'general') {
    const { body, scroll } = chooseBody(rite, term.rite, n);
    yield* runTerms(body, scroll, childEnv, program, maxDepth, depth);
  } else {
    yield* runTerms(rite.body, term.rite, childEnv, program, maxDepth, depth);
  }
  yield { type: 'exit', rite: term.rite, n, depth };
}

// Exact number of moves the main scroll makes, as a BigInt, without
// performing it. Returns null if the rite never ends or cannot be read.
// (The number of moves a call makes depends only on the rite and n, not on
// which pegs it is pointed at, so this can be memoised.)
export function countMoves(program, maxDepth = 200) {
  const memo = new Map();
  const terms = (list, env, depth) => {
    let sum = 0n;
    for (const term of list) {
      if (term.t === 'move') { sum += 1n; continue; }
      const c = call(term, env, depth + 1);
      if (c === null) return null;
      sum += c;
    }
    return sum;
  };
  const call = (term, env, depth) => {
    if (depth > maxDepth) return null;
    const rite = program.rites[term.rite];
    if (!rite) return null;
    let n;
    if (rite.kind === 'general') {
      try { n = evalN(term.n, env); } catch { return null; }
    }
    const key = `${term.rite}:${n}`;
    if (memo.has(key)) return memo.get(key);
    let result;
    if (rite.kind === 'general') result = terms(chooseBody(rite, term.rite, n).body, { n }, depth);
    else result = terms(rite.body, {}, depth);
    memo.set(key, result);
    return result;
  };
  return terms(program.main, null, 0);
}

// Run a program on a tower without animation.
// `journey` lists each peg the whole tower arrives on, in order.
export function simulate(program, tower, target, { maxMoves = 2_000_000 } = {}) {
  let moves = 0;
  let minutes = 0;
  const journey = [];
  let lastFull = tower.pegs.findIndex((p) => p.length === tower.n);
  try {
    for (const ev of perform(program)) {
      if (ev.type !== 'move') continue;
      const err = checkMove(tower, ev.from, ev.to);
      if (err) return { ok: false, error: { ...err, ref: ev.ref }, moves, minutes };
      const disc = applyMove(tower, ev.from, ev.to);
      moves++;
      minutes += disc;
      if (tower.pegs[ev.to].length === tower.n && ev.to !== lastFull) {
        journey.push(ev.to);
        lastFull = ev.to;
      }
      if (moves > maxMoves) return { ok: false, error: { code: 'tooLong', message: 'The monks give up counting.' }, moves, minutes };
    }
  } catch (e) {
    if (e instanceof RiteError) return { ok: false, error: { code: e.code, message: e.message, ref: e.ref }, moves, minutes };
    throw e;
  }
  return { ok: true, solved: isComplete(tower, target), moves, minutes, journey };
}

// Rehearse a general rite on small towers. If it solves every tower from 1
// to `upTo` discs in exactly 2^k − 1 moves, it performs the (unique) optimal
// solution, and by induction it will do so for any height.
export function rehearse(program, riteName, upTo = 8) {
  for (let k = 1; k <= upTo; k++) {
    const trial = { ...program, main: [{ t: 'call', rite: riteName, n: k, from: 'A', to: 'C' }] };
    const result = simulate(trial, createTower(k, 0), 2, { maxMoves: 4 * 2 ** k });
    if (!result.ok || !result.solved || result.moves !== 2 ** k - 1) return { ok: false, k, result };
  }
  return { ok: true };
}

export { topDisc };
