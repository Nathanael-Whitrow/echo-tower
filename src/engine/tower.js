// The physical tower: three pegs, discs numbered 1 (smallest) to n (largest).

export const PEG_NAMES = ['A', 'B', 'C'];

export function createTower(n, start = 0) {
  const pegs = [[], [], []];
  for (let d = n; d >= 1; d--) pegs[start].push(d);
  return { n, pegs };
}

export function cloneTower(tower) {
  return { n: tower.n, pegs: tower.pegs.map((p) => p.slice()) };
}

export function topDisc(tower, peg) {
  const p = tower.pegs[peg];
  return p.length ? p[p.length - 1] : 0;
}

// Returns null when the move is legal, otherwise { code, message }.
export function checkMove(tower, from, to) {
  if (from === to) {
    return { code: 'samePeg', message: `The monks lift the disc from peg ${PEG_NAMES[from]}… and put it straight back down. It was already there.` };
  }
  const disc = topDisc(tower, from);
  if (!disc) {
    return { code: 'emptyPeg', message: `The monks reach for peg ${PEG_NAMES[from]}, but it is empty. There is nothing to carry.` };
  }
  const under = topDisc(tower, to);
  if (under && under < disc) {
    return { code: 'bigOnSmall', message: `The monks stop. Disc ${disc} may not rest on the smaller disc ${under} on peg ${PEG_NAMES[to]}.` };
  }
  return null;
}

export function applyMove(tower, from, to) {
  const disc = tower.pegs[from].pop();
  tower.pegs[to].push(disc);
  return disc;
}

export function isComplete(tower, target) {
  return tower.pegs[target].length === tower.n;
}
