// The abbot's scripts, and a small director that runs one at a time.
//
// A script is an async function given a set of cues: say a line and wait for
// a tap, tell the player something and wait for them to *do* it, reveal a
// piece of the interface, and so on. Starting a new script cancels the one
// running; every cue then rejects with ABORT and the old script stops.
//
// Developer option: ?say=<n> fast-forwards through the first n lines with
// every pause and transition skipped, to look at a moment of the opening.

export const ABORT = Symbol('abort');

export function createDirector({ speaker, game }) {
  let current = null; // { live, cleanups, name }
  let fast = 0;

  const setInstant = () => document.body.classList.toggle('instant', fast > 0);

  // Wrap a cue so it rejects with ABORT if its script is cancelled.
  function cue(run, setup) {
    return new Promise((resolve, reject) => {
      if (!run.live) { reject(ABORT); return; }
      const abort = () => reject(ABORT);
      run.cleanups.add(abort);
      let undo = null;
      let settled = false;
      undo = setup((value) => {
        settled = true;
        run.cleanups.delete(abort);
        if (typeof undo === 'function') run.cleanups.delete(undo);
        if (run.live) resolve(value); else reject(ABORT);
      });
      if (!settled && typeof undo === 'function') run.cleanups.add(undo);
    });
  }

  function cuesFor(run) {
    return {
      wait: (ms) => cue(run, (done) => { const t = setTimeout(done, fast ? 0 : ms); return () => clearTimeout(t); }),
      // a line the player taps through
      say: (text) => {
        if (fast > 0) {
          fast--;
          speaker.show(text);
          if (!fast) requestAnimationFrame(setInstant);
          return cue(run, (done) => done());
        }
        return cue(run, (done) => { speaker.show(text, { tap: true }).then(done); });
      },
      // a line that stays up while the player does something
      tell: (text) => { speaker.show(text); },
      hush: () => speaker.hush(),
      until: (event) => cue(run, (done) => game.once(event, done)),
      // wait for whichever of several events happens first; resolves with
      // { event, detail }
      untilAny: (...events) => cue(run, (done) => {
        const offs = events.map((event) => game.once(event, (detail) => { offs.forEach((off) => off()); done({ event, detail }); }));
        return () => offs.forEach((off) => off());
      }),
      enter: () => cue(run, (done) => { speaker.enter().then(done); }),
      leave: () => cue(run, (done) => { speaker.leave().then(done); }),
      get abbotIn() { return speaker.inside; },
      reveal: (...names) => game.reveal(...names),
      // light up one thing on a darkened screen, the only thing that can be pressed
      point: (...selectors) => game.point(...selectors),
      // the same, but nothing lit can be pressed yet
      light: (...selectors) => game.light(...selectors),
      unpoint: () => game.unpoint(),
      curtainText: (text) => cue(run, (done) => { game.curtainText(text, fast > 0).then(done); }),
      curtainLift: (ms) => cue(run, (done) => { game.curtainLift(fast ? 0 : ms).then(done); }),
      dawn: (ms) => game.dawn(fast ? 0 : ms),
    };
  }

  return {
    get running() { return current?.name ?? null; },
    fastForward(n) { fast = n; setInstant(); },
    run(name, script, ...args) {
      this.cancel();
      const run = { live: true, cleanups: new Set(), name };
      current = run;
      return script(cuesFor(run), ...args)
        .then(() => true, (e) => {
          if (e !== ABORT) console.error(e);
          return false;
        })
        .finally(() => { if (current === run) current = null; });
    },
    cancel() {
      if (!current) return;
      const run = current;
      current = null;
      run.live = false;
      for (const c of [...run.cleanups]) c();
      speaker.hush();
    },
  };
}

// ------------------------------------------------------------------ scripts

// The first time anyone opens the game.
export async function opening(c) {
  await c.curtainText('Welcome to the monastery.');
  c.dawn(7000);
  await c.curtainLift(3000);
  await c.wait(1400);
  await c.enter();
  await c.say('Welcome, apprentice.');
  await c.say('On the spire of rock below us stands the Great Tower: sixty-four golden discs.');
  await c.say('Our order exists to move it, one disc at a time, from the first peg to the last. Every monk who has ever lived here has served that work.');
  await c.say('None of us will see it finished, and none of us minds. The work is what matters.');
  await c.say('No one could remember so many moves, so we never carry a disc from memory. We write instructions, and the monks follow them exactly.');
  await c.say('Writing them is what you’re here to learn. Let’s begin with something smaller.');
}

// The first lesson, taught one piece at a time.
export async function firstLesson(c) {
  if (!c.abbotIn) await c.enter();
  c.reveal('board');
  await c.wait(500);
  await c.say('The monks have set out a practice tower: one disc, and three pegs, <b>A</b>, <b>B</b> and <b>C</b>.');
  c.reveal('goal');
  await c.say('Your first lesson: move the disc from peg <b>A</b> to peg <b>B</b>.');
  c.reveal('desk', 'parchment');
  await c.say('We never move the discs with our own hands. We write on parchment, and the monks do exactly what is written.');
  c.reveal('stamps');
  await c.say('Each instruction is carved on a stamp. This one says <b>A→B</b>: “carry the top disc from peg A to peg B.”');
  c.tell('Press the stamp onto the parchment. Drag it there, or simply tap it.');
  await c.until('stamped');
  c.reveal('perform');
  c.tell('Good. Now press <b>Perform</b>, and the monks will carry out what you’ve written.');
  await c.until('perform');
  c.hush();
  // A setback here is handled without ending the lesson.
  for (;;) {
    const { event, detail } = await c.untilAny('solved', 'setback');
    if (event === 'solved') break;
    await setbackCues(c, detail, { stay: true });
    c.hush();
  }
  await c.say('One monk, one disc, carried with care. Well done.');
  // Walk the player through the book of lessons: point at it, and wait
  // for them to open it. The book explains itself and offers the next one.
  c.reveal('lessons');
  c.point('#levelsBtn');
  c.tell('Every lesson I give you is kept in this book. Open it.');
  await c.until('book');
  c.unpoint();
  c.reveal('next');
  await c.leave();
}

// A performance that didn't finish the lesson. The abbot says what went
// wrong. Only Reset tower and Look at the tower can be pressed until the
// player chooses one.
async function setbackCues(c, { heading, message }, { stay = false } = {}) {
  if (!c.abbotIn) await c.enter();
  c.point('#resetBtn', '#lookBtn');
  c.tell(`<b>${heading}.</b> ${message}`);
  await c.untilAny('reset', 'look');
  c.unpoint();
  if (!stay) await c.leave();
}

export async function setback(c, detail) {
  await setbackCues(c, detail);
}

// A lesson finished: one line from the abbot, with the Next lesson button
// lit beside it. Pressing Next moves on (and ends this script); tapping the
// line instead means staying here.
export async function praise(c, line, { next = true } = {}) {
  if (!c.abbotIn) await c.enter();
  if (next) c.point('#nextBtn');
  await c.say(line);
  c.unpoint();
  await c.leave();
}

// Any other lesson: the abbot explains it, then steps aside. A line may
// introduce a piece of the interface, pointing at it while it's explained.
export async function levelIntro(c, level) {
  await c.enter();
  for (const line of level.intro) {
    if (typeof line === 'string') { await c.say(line); continue; }
    if (line.show) c.reveal(...line.show);
    if (line.point) c.light(...line.point);
    await c.say(line.say);
    if (line.point) c.unpoint();
  }
  if (level.note) await c.say(level.note);
  await c.leave();
}

// The pieces of the interface a lesson's intro introduces.
export const shownBy = (level) => level.intro.flatMap((line) => line.show || []);
