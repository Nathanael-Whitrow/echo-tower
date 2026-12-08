// Closed forms for the optimal solution, used when a tower is far too tall to
// perform move by move (the monks would need trillions of years; so would we).

export function optimalMoves(n) {
  return (1n << BigInt(n)) - 1n;
}

// Disc k takes k minutes, and moves 2^(n−k) times.
// Sum over k of k·2^(n−k) = 2^(n+1) − n − 2.
export function optimalMinutes(n) {
  return (1n << BigInt(n + 1)) - BigInt(n) - 2n;
}

// Tower state after m moves (BigInt) of the optimal n-disc solution.
// Disc d has moved floor((m + 2^(d−1)) / 2^d) times, always cycling in the
// same direction: start → end → spare when n − d is even, otherwise
// start → spare → end.
export function optimalStateAt(n, m, from = 0, to = 2) {
  const spare = 3 - from - to;
  const label = [from, spare, to];
  const pegs = [[], [], []];
  for (let d = n; d >= 1; d--) {
    const D = BigInt(d);
    const times = (m + (1n << (D - 1n))) >> D;
    const step = (n - d) % 2 === 0 ? 2n : 1n;
    pegs[label[Number((times * step) % 3n)]].push(d);
  }
  return { n, pegs };
}

// The chain of rite calls (outermost first) that is active while move m
// (0-based, BigInt) is being made.
export function optimalStackAt(n, m, from = 0, to = 2) {
  const frames = [];
  if (m < 0n || m >= optimalMoves(n)) return frames;
  let idx = m;
  let f = from;
  let t = to;
  for (let k = n; k >= 1; k--) {
    frames.push({ n: k, from: f, to: t });
    if (k === 1) break;
    const half = (1n << BigInt(k - 1)) - 1n;
    const s = 3 - f - t;
    if (idx < half) {
      t = s;
    } else if (idx === half) {
      break;
    } else {
      idx -= half + 1n;
      f = s;
    }
  }
  return frames;
}
