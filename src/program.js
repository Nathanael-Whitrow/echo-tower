// The library of scrolls, turned into programs the engine can perform.
//
// A scroll is { id, name, marks } and a mark is either
//   { t: 'move', from, to }   an instruction stamped onto parchment
//   { t: 'call', rite: id }   another scroll written in by its seal
// The unnamed sheet at the bottom of the desk has the id 'draft'.

export const ALL_MOVES = ['AB', 'AC', 'BA', 'BC', 'CA', 'CB'];
export const DRAFT = 'draft';

export function trayStamps(level) {
  return (level.moves ?? ALL_MOVES).map((m) => ({ t: 'move', from: m[0], to: m[1] }));
}

export function allScrolls(library, draft) {
  return [...library, { id: DRAFT, name: '', marks: draft }];
}

// Perform one scroll. The outermost call makes the performed scroll show up
// in the Echoes panel, and every error points at a real scroll and mark.
export function buildProgram(library, draft, performId) {
  const rites = {};
  for (const s of allScrolls(library, draft)) rites[s.id] = { kind: 'fixed', body: s.marks };
  return { main: [{ t: 'call', rite: performId }], rites };
}

// Every scroll a performance touches: the scroll itself and, recursively,
// the scrolls written into it.
export function scrollsUsed(library, draft, id) {
  const byId = new Map(allScrolls(library, draft).map((s) => [s.id, s]));
  const seen = new Set();
  const visit = (sid) => {
    if (seen.has(sid) || !byId.has(sid)) return;
    seen.add(sid);
    for (const m of byId.get(sid).marks) if (m.t === 'call') visit(m.rite);
  };
  visit(id);
  return [...seen].map((sid) => byId.get(sid));
}

// Would tucking scroll `inner` into scroll `outer` make a scroll contain itself?
export function wouldLoop(library, draft, inner, outer) {
  if (inner === outer) return true;
  return scrollsUsed(library, draft, inner).some((s) => s.id === outer);
}

export function parchmentUsed(library, draft, id) {
  return scrollsUsed(library, draft, id).reduce((sum, s) => sum + s.marks.length, 0);
}

export function newScrollId() {
  return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
