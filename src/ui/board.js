// The pegs, discs and monks, drawn in SVG over the window.

import { bearers } from '../engine/time.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 600;
const H = 300;
const PEG_X = [130, 300, 470];
const FLOOR_Y = 248;
const PEG_TOP = 76;
const STACK_SPACE = 168;
const LIFT_Y = 52;
const MAX_MONKS_DRAWN = 10;

const el = (name, attrs = {}, parent = null) => {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
};

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);


export function createBoard(svg) {
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax meet');

  const defs = el('defs', {}, svg);
  const glow = el('radialGradient', { id: 'lantern' }, defs);
  el('stop', { offset: '0%', 'stop-color': 'rgb(255,196,110)', 'stop-opacity': '0.55' }, glow);
  el('stop', { offset: '100%', 'stop-color': 'rgb(255,196,110)', 'stop-opacity': '0' }, glow);
  const gold = el('linearGradient', { id: 'gold', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: '0%', 'stop-color': '#fff1b8' }, gold);
  el('stop', { offset: '30%', 'stop-color': '#f1c94f' }, gold);
  el('stop', { offset: '70%', 'stop-color': '#d39f2a' }, gold);
  el('stop', { offset: '100%', 'stop-color': '#9c6f16' }, gold);

  const glowLayer = el('g', {}, svg);
  const lanterns = PEG_X.map((x) => el('circle', { cx: x, cy: FLOOR_Y - 70, r: 120, fill: 'url(#lantern)', opacity: 0 }, glowLayer));
  el('rect', { x: 40, y: FLOOR_Y, width: W - 80, height: 14, rx: 4, class: 'platform' }, svg);
  el('rect', { x: 52, y: FLOOR_Y + 14, width: W - 104, height: 8, class: 'platform-shadow' }, svg);
  const pegs = PEG_X.map((x, i) => {
    const g = el('g', { class: 'peg' }, svg);
    el('rect', { x: x - 5, y: PEG_TOP, width: 10, height: FLOOR_Y - PEG_TOP, rx: 4 }, g);
    const label = el('text', { x, y: FLOOR_Y + 32, 'text-anchor': 'middle', class: 'peg-label' }, g);
    label.textContent = 'ABC'[i];
    return g;
  });


  const discLayer = el('g', {}, svg);
  const monkLayer = el('g', {}, svg);
  const monkCount = el('text', { class: 'monk-count', 'text-anchor': 'middle' }, monkLayer);
  // how long this carry takes, floating above the disc
  const cost = el('text', { class: 'carry-cost', 'text-anchor': 'middle' }, monkLayer);
  cost.style.display = 'none';
  const monks = Array.from({ length: MAX_MONKS_DRAWN }, () => {
    const g = el('g', { class: 'monk' }, monkLayer);
    el('path', { d: 'M -5 0 L 5 0 L 3 -13 L -3 -13 Z', class: 'monk-robe' }, g);
    el('circle', { cx: 0, cy: -16, r: 3.6, class: 'monk-head' }, g);
    g.style.display = 'none';
    return g;
  });

  let n = 0;
  let discs = new Map(); // disc number -> { rect, label }
  let tower = null;
  let moving = null;
  let discH = 20;

  const discWidth = (d) => (n === 1 ? 120 : 40 + ((d - 1) / (n - 1)) * 110);

  function build(newN) {
    n = newN;
    discLayer.textContent = '';
    discs = new Map();
    discH = Math.min(22, STACK_SPACE / Math.max(n, 1));
    for (let d = n; d >= 1; d--) {
      const g = el('g', { class: 'disc' }, discLayer);
      const w = discWidth(d);
      const rect = el('rect', { width: w, height: Math.max(discH - (discH > 6 ? 2 : 0.4), 1), rx: Math.min(discH / 2, 8), fill: 'url(#gold)' }, g);
      let label = null;
      if (discH >= 14) {
        label = el('text', { x: w / 2, y: discH / 2 + 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle', class: 'disc-label' }, g);
        label.textContent = d;
      }
      discs.set(d, { g, w, rect, label });
    }
  }

  function place(d, x, yTop) {
    const info = discs.get(d);
    if (info) info.g.setAttribute('transform', `translate(${(x - info.w / 2).toFixed(2)},${yTop.toFixed(2)})`);
  }

  const restY = (level) => FLOOR_Y - (level + 1) * discH;

  function layout() {
    if (!tower) return;
    tower.pegs.forEach((stack, p) => {
      stack.forEach((d, level) => {
        if (moving && moving.disc === d) return;
        place(d, PEG_X[p], restY(level));
      });
    });
    if (moving) {
      const { disc, from, to, p } = moving;
      const startY = restY(tower.pegs[from].length); // disc already popped
      const endY = restY(tower.pegs[to].length);
      const liftY = Math.min(LIFT_Y, startY, endY);
      let x;
      let y;
      if (p < 0.25) {
        const t = ease(p / 0.25);
        x = PEG_X[from];
        y = startY + (liftY - startY) * t;
      } else if (p < 0.75) {
        const t = ease((p - 0.25) / 0.5);
        x = PEG_X[from] + (PEG_X[to] - PEG_X[from]) * t;
        y = liftY;
      } else {
        const t = ease((p - 0.75) / 0.25);
        x = PEG_X[to];
        y = liftY + (endY - liftY) * t;
      }
      place(disc, x, y);
      showMonks(disc, x);
      cost.textContent = `+${disc} min`;
      cost.setAttribute('x', x.toFixed(1));
      cost.setAttribute('y', (y - 8).toFixed(1));
      cost.setAttribute('opacity', Math.min(1, Math.sin(Math.PI * p) * 2.5).toFixed(2));
      cost.style.display = '';
    } else {
      hideMonks();
      cost.style.display = 'none';
    }
  }

  function showMonks(disc, x) {
    const count = Math.min(bearers(disc), MAX_MONKS_DRAWN);
    const spread = Math.min(discWidth(disc), 16 * count);
    monks.forEach((g, i) => {
      if (i >= count) { g.style.display = 'none'; return; }
      const mx = count === 1 ? x : x - spread / 2 + (spread * i) / (count - 1);
      g.style.display = '';
      g.setAttribute('transform', `translate(${mx.toFixed(1)},${FLOOR_Y})`);
    });
    if (bearers(disc) > MAX_MONKS_DRAWN) {
      monkCount.textContent = `${bearers(disc)} monks`;
      monkCount.setAttribute('x', x);
      monkCount.setAttribute('y', FLOOR_Y - 26);
      monkCount.style.display = '';
    } else {
      monkCount.style.display = 'none';
    }
  }

  function hideMonks() {
    monks.forEach((g) => { g.style.display = 'none'; });
    monkCount.style.display = 'none';
  }

  return {
    // Show a tower at rest. The same object may be passed again after it changes.
    setTower(t) {
      if (!tower || t.n !== n) build(t.n);
      tower = t;
      moving = null;
      layout();
    },
    // A disc in flight. The disc must already have been removed from `from`
    // in the tower state (it is drawn separately).
    setMoving(disc, from, to, p) {
      moving = { disc, from, to, p };
      layout();
    },
    clearMoving() {
      moving = null;
      layout();
    },
    // The tower has just been set back on its starting peg: let it settle in.
    restack() {
      discLayer.classList.remove('restack');
      void discLayer.getBBox();
      discLayer.classList.add('restack');
    },
    flashPeg(p) {
      const g = pegs[p];
      g.classList.remove('flash');
      void g.getBBox();
      g.classList.add('flash');
    },
    setTime(minutes, sky) {
      const brightness = 0.5 + 0.5 * sky.light;
      svg.style.filter = `brightness(${brightness.toFixed(3)})`;
      const night = Math.max(0, 0.75 - sky.light);
      lanterns.forEach((l) => l.setAttribute('opacity', (night * 1.3).toFixed(3)));
    },
  };
}
