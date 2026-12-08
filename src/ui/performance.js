// Runs a rite over time. Two kinds:
//
//  StepPerformance   — really performs every move, advancing a clock of
//                      monastery minutes at `rate` minutes per real ms.
//  EpochPerformance  — for towers far too tall to perform move by move.
//                      Uses the closed forms (only after the rite has been
//                      rehearsed and proven correct on small towers), with
//                      time racing ahead exponentially.

import { perform, RiteError } from '../engine/rite.js';
import { checkMove, applyMove, topDisc, isComplete, createTower } from '../engine/tower.js';
import { optimalMoves, optimalMinutes, optimalStateAt, optimalStackAt } from '../engine/optimal.js';

const MAX_MOVES_PER_FRAME = 4000;

export class StepPerformance {
  constructor({ program, tower, target, rate }) {
    this.gen = perform(program);
    this.tower = tower;
    this.target = target;
    this.rate = rate;
    this.clock = 0;
    this.moves = 0;
    this.minutes = 0;
    this.current = null;
    this.stack = [];
    this.stackVersion = 0;
    this.done = false;
    this.result = null;
    this.journey = [];
    this.discs = []; // the disc carried by each finished move
    this.lastFull = tower.pegs.findIndex((p) => p.length === tower.n);
  }

  finish(result) {
    this.done = true;
    this.current = null;
    this.result = { ...result, moves: BigInt(this.moves), minutes: BigInt(this.minutes), journey: this.journey };
  }

  nextMove() {
    for (;;) {
      let r;
      try {
        r = this.gen.next();
      } catch (e) {
        if (!(e instanceof RiteError)) throw e;
        this.finish({ ok: false, error: { code: e.code, message: e.message, ref: e.ref } });
        return null;
      }
      if (r.done) {
        this.finish({ ok: true, solved: isComplete(this.tower, this.target) });
        return null;
      }
      const ev = r.value;
      if (ev.type === 'enter') { this.stack.push(ev); this.stackVersion++; continue; }
      if (ev.type === 'exit') { this.stack.pop(); this.stackVersion++; continue; }
      const err = checkMove(this.tower, ev.from, ev.to);
      if (err) {
        this.finish({ ok: false, error: { ...err, ref: ev.ref, peg: ev.to } });
        return null;
      }
      const disc = topDisc(this.tower, ev.from);
      this.tower.pegs[ev.from].pop(); // in flight
      return { disc, from: ev.from, to: ev.to, ref: ev.ref, start: this.minutes, end: this.minutes + disc };
    }
  }

  step(dtMs) {
    if (this.done) return;
    this.clock += dtMs * this.rate;
    let budget = MAX_MOVES_PER_FRAME;
    while (!this.done) {
      if (!this.current) {
        this.current = this.nextMove();
        if (!this.current) break;
      }
      if (this.clock < this.current.end) break;
      const c = this.current;
      this.tower.pegs[c.to].push(c.disc);
      if (this.tower.pegs[c.to].length === this.tower.n && c.to !== this.lastFull) {
        this.journey.push(c.to);
        this.lastFull = c.to;
      }
      this.moves++;
      this.discs.push(c.disc);
      this.minutes = c.end;
      this.current = null;
      if (--budget <= 0) {
        this.clock = this.minutes; // can't keep up; slow down rather than freeze
        break;
      }
    }
  }

  get worldMinutes() {
    if (this.current) return Math.min(this.clock, this.current.end);
    return this.minutes;
  }

  // 0..1 progress of the move in flight, or null
  get flight() {
    const c = this.current;
    if (!c) return null;
    return { ...c, p: Math.max(0, Math.min(1, (this.clock - c.start) / (c.end - c.start))) };
  }

  // real milliseconds the current kind of move takes on screen
  msPerMinute() {
    return 1 / this.rate;
  }
}

export class EpochPerformance {
  constructor({ n, from, to, riteName, durationMs }) {
    this.n = n;
    this.from = from;
    this.to = to;
    this.riteName = riteName;
    this.durationMs = durationMs;
    this.totalMoves = optimalMoves(n);
    this.totalMinutes = optimalMinutes(n);
    this.totalMovesF = Number(this.totalMoves);
    this.totalMinutesF = Number(this.totalMinutes);
    this.t = 0;
    this.clock = 0;
    this.rate = 0;
    this.tower = createTower(n, from);
    this.stack = [];
    this.stackVersion = 0;
    this.done = false;
    this.result = null;
    this.moveIndex = 0n;
  }

  step(dtMs) {
    if (this.done) return;
    this.t += dtMs;
    const p = Math.min(1, this.t / this.durationMs);
    // Exponential: every tenfold jump in time gets an equal share of the run.
    const prev = this.clock;
    this.clock = Math.pow(this.totalMinutesF + 1, p) - 1;
    this.rate = dtMs > 0 ? (this.clock - prev) / dtMs : 0;
    if (p >= 1) {
      this.clock = this.totalMinutesF;
      this.moveIndex = this.totalMoves;
      this.tower = optimalStateAt(this.n, this.totalMoves, this.from, this.to);
      this.stack = [];
      this.stackVersion++;
      this.done = true;
      this.result = { ok: true, solved: true, moves: this.totalMoves, minutes: this.totalMinutes };
      return;
    }
    // Time isn't exactly proportional to moves, but close enough for a picture.
    let m = BigInt(Math.floor((this.totalMovesF * this.clock) / this.totalMinutesF));
    if (m >= this.totalMoves) m = this.totalMoves - 1n;
    this.moveIndex = m;
    this.tower = optimalStateAt(this.n, m, this.from, this.to);
    this.stack = optimalStackAt(this.n, m, this.from, this.to).map((f) => ({ rite: this.riteName, ...f }));
    this.stackVersion++;
  }

  get worldMinutes() {
    return this.clock;
  }

  get moves() {
    return this.moveIndex;
  }

  get flight() {
    return null;
  }
}
