// The practice pegs, discs and monks on the monastery terrace, drawn in SVG
// over the view. The pegs are full size: far taller than the monks who carry
// the discs between them. The terrace runs off both sides of the picture.

import { bearers } from '../engine/time.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 600;
const H = 300;
const PEG_X = [185, 350, 515]; // set right of centre, leaving the abbot room on the left
const FLOOR_Y = 248;
const PEG_TOP = 76;
const STACK_SPACE = 168;
const LIFT_Y = 52;
const MAX_MONKS_DRAWN = 10;
const MONK_SCALE = 1.7;
const BACK_Y = FLOOR_Y - 26; // the far edge of the terrace
const BURNERS = 18;
const STICK = 14;

const el = (name, attrs = {}, parent = null) => {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
};

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);


export { BURNERS };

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

  // The terrace: packed earth with grass and moss, a low wooden railing along
  // its far edge with vines climbing over it, and plants in the corners.
  const earth = el('linearGradient', { id: 'terrace', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: '0%', 'stop-color': '#9c8a5e' }, earth);
  el('stop', { offset: '45%', 'stop-color': '#8a7650' }, earth);
  el('stop', { offset: '100%', 'stop-color': '#6c5a3c' }, earth);
  const moss = el('linearGradient', { id: 'moss', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: '0%', 'stop-color': 'rgb(88,124,64)', 'stop-opacity': '0.85' }, moss);
  el('stop', { offset: '100%', 'stop-color': 'rgb(88,124,64)', 'stop-opacity': '0' }, moss);

  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const LEFT = -400;
  const RIGHT = 1000;

  const terrace = el('g', { class: 'terrace' }, svg);
  el('rect', { x: -2000, y: BACK_Y, width: 4600, height: 400, fill: 'url(#terrace)' }, terrace);
  // moss creeping out from under the railing
  el('rect', { x: -2000, y: BACK_Y, width: 4600, height: 16, fill: 'url(#moss)' }, terrace);
  // The courtyard is laid out in bands, back to front: a planted strip along
  // the railing (where the incense burns), a stone kerb, raked gravel with
  // the dais standing in it, another kerb, then a garden strip in front with
  // a flagstone path leading in.
  const KERB_TOP = BACK_Y + 13;
  const KERB_BOT = FLOOR_Y + 46;
  const PATH_X = 300;
  const gravel = el('linearGradient', { id: 'gravel', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: '0%', 'stop-color': '#d6ccb4' }, gravel);
  el('stop', { offset: '100%', 'stop-color': '#bfb398' }, gravel);
  el('rect', { x: -2000, y: KERB_TOP, width: 4600, height: KERB_BOT - KERB_TOP, fill: 'url(#gravel)' }, terrace);
  // raked lines, gently waving
  let rake = '';
  for (let y = KERB_TOP + 5; y < KERB_BOT - 2; y += 4) {
    rake += `M ${LEFT} ${y}`;
    for (let x = LEFT; x < RIGHT; x += 40) rake += ` q 10 ${(Math.sin(x * 0.05 + y) * 0.8).toFixed(2)} 20 0 t 20 0`;
    rake += ' ';
  }
  el('path', { d: rake, class: 'rake' }, terrace);
  // mossy rocks, each ringed by raked circles
  const rock = (x, y, size) => {
    for (let r = size * 2.8; r > size * 1.05; r -= 4) {
      el('ellipse', { cx: x, cy: y, rx: r, ry: r * 0.32, class: 'rake-ring' }, terrace);
    }
    el('path', { d: `M ${x - size} ${y + size * 0.2} q ${size * 0.2} ${-size * 1.1} ${size} ${-size * 1.05} q ${size * 0.9} ${size * 0.1} ${size * 1.05} ${size * 1.05} Z`, class: 'rock' }, terrace);
    el('path', { d: `M ${x - size * 0.6} ${y - size * 0.55} q ${size * 0.5} ${-size * 0.4} ${size} ${-size * 0.15}`, class: 'rock-moss' }, terrace);
  };
  rock(266, KERB_BOT - 13, 10);
  rock(585, KERB_BOT - 14, 13);
  rock(40, KERB_BOT - 14, 12);
  // stone kerbs: a row of dressed blocks along each edge of the gravel
  const kerb = (y, height) => {
    for (let x = LEFT; x < RIGHT; x += 24) {
      el('rect', { x: x + rnd() * 1.5, y, width: 22 + rnd() * 1.5, height, rx: 1, class: 'kerb' }, terrace);
    }
  };
  kerb(KERB_TOP - 1, 4);
  kerb(KERB_BOT, 6);
  // the garden strip in front: soft soil, and flagstones leading to the gravel
  for (let i = 0; i < 40; i++) {
    const x = LEFT + rnd() * (RIGHT - LEFT);
    const y = KERB_BOT + 12 + rnd() * 70;
    el('ellipse', { cx: x, cy: y, rx: 8 + rnd() * 26, ry: 2 + rnd() * 4, class: rnd() < 0.5 ? 'soil-dark' : 'soil-light' }, terrace);
  }
  for (let i = 0, y = KERB_BOT + 9; i < 6; i++, y += 15 + i * 2) {
    const wobble = (rnd() - 0.5) * 6;
    const wide = 22 + i * 3;
    el('path', {
      d: `M ${PATH_X + wobble - wide / 2} ${y} q ${wide / 2} ${-4 - rnd() * 2} ${wide} ${rnd() * 2} q 2 ${5 + i} ${-3} ${8 + i} q ${-wide / 2} ${3} ${-wide + 4} 0 q -4 ${-4 - i / 2} 2 ${-8 - i}`,
      class: 'flagstone',
    }, terrace);
  }
  // tufts of grass: in the planted strip and the garden, never on the gravel or path
  const tuft = (x, y, size) => {
    let d = '';
    const blades = 4 + Math.floor(rnd() * 4);
    for (let j = 0; j < blades; j++) {
      const lean = (rnd() - 0.5) * size * 1.4;
      const tall = size * (0.6 + rnd() * 0.7);
      const bx = x + (rnd() - 0.5) * size * 0.8;
      d += `M ${bx.toFixed(1)} ${y.toFixed(1)} q ${(lean * 0.3).toFixed(1)} ${(-tall * 0.6).toFixed(1)} ${lean.toFixed(1)} ${(-tall).toFixed(1)} `;
    }
    el('path', { d, class: rnd() < 0.5 ? 'grass' : 'grass light' }, terrace);
  };
  for (let i = 0; i < 110; i++) {
    const x = LEFT + rnd() * (RIGHT - LEFT);
    if (rnd() < 0.4) tuft(x, BACK_Y + 4 + rnd() * 8, 5);
    else if (Math.abs(x - PATH_X) > 26) tuft(x, KERB_BOT + 14 + rnd() * 70, 9);
  }

  // the railing, with vines along its rails and up its posts
  el('rect', { x: -2000, y: BACK_Y - 30, width: 4600, height: 5, class: 'rail' }, terrace);
  el('rect', { x: -2000, y: BACK_Y - 8, width: 4600, height: 4, class: 'rail' }, terrace);
  for (let x = -2000; x <= 2600; x += 34) el('rect', { x, y: BACK_Y - 30, width: 4, height: 30, class: 'rail' }, terrace);
  el('rect', { x: -2000, y: BACK_Y - 2, width: 4600, height: 3, class: 'rail-shadow' }, terrace);
  const vines = el('g', { class: 'vines' }, terrace);
  const leaf = (x, y, size, angle) => el('ellipse', {
    cx: x, cy: y, rx: size, ry: size * 0.5, transform: `rotate(${angle.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})`,
    class: rnd() < 0.3 ? 'leaf light' : 'leaf',
  }, vines);
  // a few long runs of vine draped along the top rail
  for (const [from, to] of [[LEFT, 40], [110, 330], [420, 520], [600, RIGHT]]) {
    let d = `M ${from} ${BACK_Y - 27}`;
    for (let x = from; x < to; x += 24) {
      const sag = 4 + rnd() * 7;
      d += ` Q ${x + 12} ${BACK_Y - 27 + sag} ${x + 24} ${BACK_Y - 27 + (rnd() - 0.5) * 3}`;
    }
    el('path', { d, class: 'vine' }, vines);
    for (let x = from; x < to; x += 5 + rnd() * 6) leaf(x, BACK_Y - 27 + rnd() * 8, 2.4 + rnd() * 1.8, rnd() * 360);
    // tendrils hanging down
    for (let x = from + 10; x < to; x += 30 + rnd() * 40) {
      const len = 8 + rnd() * 16;
      el('path', { d: `M ${x} ${BACK_Y - 24} q ${(rnd() - 0.5) * 6} ${len / 2} ${(rnd() - 0.5) * 4} ${len}`, class: 'vine thin' }, vines);
      for (let t = 4; t < len; t += 4) leaf(x + (rnd() - 0.5) * 3, BACK_Y - 24 + t, 1.8 + rnd(), rnd() * 360);
    }
  }

  // shrubs and potted plants in the corners of the terrace
  const plants = el('g', { class: 'plants' }, terrace);
  const shrub = (x, y, size) => {
    for (let j = 0; j < 7; j++) {
      const cx = x + (rnd() - 0.5) * size * 1.4;
      const cy = y - size * 0.4 - rnd() * size * 0.7;
      el('circle', { cx, cy, r: size * (0.35 + rnd() * 0.25), class: j % 3 === 0 ? 'shrub light' : 'shrub' }, plants);
    }
  };
  const pot = (x, y, size) => {
    el('path', { d: `M ${x - size * 0.6} ${y - size * 0.8} L ${x + size * 0.6} ${y - size * 0.8} L ${x + size * 0.45} ${y} L ${x - size * 0.45} ${y} Z`, class: 'pot' }, plants);
    el('rect', { x: x - size * 0.68, y: y - size * 0.92, width: size * 1.36, height: size * 0.18, rx: 1, class: 'pot rim' }, plants);
    for (let j = 0; j < 9; j++) {
      const a = -Math.PI / 2 + (rnd() - 0.5) * 2.2;
      const len = size * (0.9 + rnd() * 0.9);
      const bx = x + (rnd() - 0.5) * size * 0.5;
      const by = y - size * 0.9;
      el('path', { d: `M ${bx} ${by} q ${Math.cos(a) * len * 0.3} ${Math.sin(a) * len * 0.7} ${Math.cos(a) * len} ${Math.sin(a) * len}`, class: 'frond' }, plants);
    }
  };
  // the planted strip: shrubs and pots at either end of the row of incense
  shrub(-40, BACK_Y + 8, 22);
  shrub(28, BACK_Y + 9, 17);
  pot(78, BACK_Y + 12, 12);
  pot(572, BACK_Y + 12, 12);
  shrub(612, BACK_Y + 9, 18);
  shrub(660, BACK_Y + 8, 22);
  // the garden strip: low shrubs either side of the path
  shrub(PATH_X - 70, KERB_BOT + 30, 12);
  shrub(PATH_X + 80, KERB_BOT + 34, 14);
  shrub(-20, KERB_BOT + 30, 24);
  shrub(630, KERB_BOT + 30, 24);
  // small flowers in the garden strip
  for (let i = 0; i < 46; i++) {
    const x = LEFT + rnd() * (RIGHT - LEFT);
    if (Math.abs(x - PATH_X) < 24) continue;
    const y = KERB_BOT + 12 + rnd() * 60;
    el('circle', { cx: x, cy: y, r: 1.2 + rnd() * 0.8, class: ['flower', 'flower white', 'flower gold'][Math.floor(rnd() * 3)] }, plants);
  }

  // A row of small incense jars at the foot of the railing, each holding a
  // stick at its own slant. One burns at a time, in real time, whatever the
  // monks are doing.
  const burners = [];
  const burnerLayer = el('g', { class: 'burners' }, terrace);
  const slant = (i) => ((((i * 7919) % 13) / 12) - 0.5) * 44; // degrees, -22..22, fixed per jar
  for (let i = 0; i < BURNERS; i++) {
    const x = 105 + (i * (W - 210)) / (BURNERS - 1); // between the potted plants
    const foot = BACK_Y + 3; // the jar stands against the bottom rail
    const mouth = foot - 8;
    const g = el('g', { class: 'burner' }, burnerLayer);
    el('path', { d: `M ${x - 3} ${mouth} Q ${x - 5.5} ${foot - 4} ${x - 4} ${foot} L ${x + 4} ${foot} Q ${x + 5.5} ${foot - 4} ${x + 3} ${mouth} Z`, class: 'burner-bowl' }, g);
    el('ellipse', { cx: x, cy: mouth, rx: 3.2, ry: 1.1, class: 'burner-rim' }, g);
    const angle = slant(i);
    const tilt = el('g', { transform: `rotate(${angle.toFixed(1)} ${x} ${mouth})` }, g);
    const stick = el('rect', { x: x - 0.7, y: mouth - STICK, width: 1.4, height: STICK, class: 'burner-stick' }, tilt);
    const ember = el('circle', { cx: x, cy: mouth - STICK, r: 1.3, class: 'burner-ember' }, tilt);
    ember.style.display = 'none';
    burners.push({ x, y: mouth, rad: (angle * Math.PI) / 180, stick, ember });
  }
  const smoke = el('path', { d: 'M 0 0 q -3 -6 0 -12 q 3 -6 0 -12 q -3 -6 0 -12', class: 'burner-smoke' }, burnerLayer);
  // the monk who sets out a fresh row once the last stick burns out
  const refiller = el('g', { class: 'monk refiller' }, burnerLayer);
  el('path', { d: 'M -5 0 L 5 0 L 3 -13 L -3 -13 Z', class: 'monk-robe' }, refiller);
  el('circle', { cx: 0, cy: -16, r: 3.6, class: 'monk-head' }, refiller);
  el('rect', { x: 3, y: -11, width: 6, height: 3, rx: 1, class: 'refill-bundle' }, refiller);
  refiller.style.display = 'none';
  let burnShown = '';

  const glowLayer = el('g', {}, svg);
  const lanterns = PEG_X.map((x) => el('circle', { cx: x, cy: FLOOR_Y - 70, r: 120, fill: 'url(#lantern)', opacity: 0 }, glowLayer));
  el('rect', { x: PEG_X[0] - 95, y: FLOOR_Y, width: PEG_X[2] - PEG_X[0] + 190, height: 14, rx: 4, class: 'platform' }, svg);
  el('rect', { x: PEG_X[0] - 83, y: FLOOR_Y + 14, width: PEG_X[2] - PEG_X[0] + 166, height: 8, class: 'platform-shadow' }, svg);
  const pegs = PEG_X.map((x, i) => {
    const g = el('g', { class: 'peg' }, svg);
    el('rect', { x: x - 5, y: PEG_TOP, width: 10, height: FLOOR_Y - PEG_TOP, rx: 4 }, g);
    el('circle', { cx: x, cy: FLOOR_Y + 30, r: 11, class: 'peg-plaque' }, g);
    el('rect', { x: x - 9, y: PEG_TOP - 6, width: 18, height: 8, rx: 3, class: 'peg-cap' }, g);
    const label = el('text', { x, y: FLOOR_Y + 35.5, 'text-anchor': 'middle', class: 'peg-label' }, g);
    label.textContent = 'ABC'[i];
    return g;
  });

  // Cloth banners tied near the top of the pegs, naming each peg's job in
  // this lesson: where the tower starts and where it must end up. The jobs
  // move from lesson to lesson; the letters never do.
  const bannerLayer = el('g', { class: 'banners' }, svg);
  function drawBanner(p, text, kind) {
    const x = PEG_X[p] + 5;
    const y = PEG_TOP + 10;
    const w = 16 + text.length * 7.4;
    const h = 17;
    const g = el('g', { class: `peg-flag flag-${kind}` }, bannerLayer);
    g.style.transformOrigin = `${x}px ${y}px`;
    el('path', { d: `M ${x} ${y} L ${x + w} ${y} L ${x + w - 6} ${y + h / 2} L ${x + w} ${y + h} L ${x} ${y + h} Z`, class: 'flag-cloth' }, g);
    el('line', { x1: x - 6, y1: y, x2: x + 1, y2: y, class: 'flag-tie' }, g);
    el('line', { x1: x - 6, y1: y + h, x2: x + 1, y2: y + h, class: 'flag-tie' }, g);
    const t = el('text', { x: x + 6, y: y + h / 2 + 4, class: 'flag-text' }, g);
    t.textContent = text;
  }


  const discLayer = el('g', {}, svg);
  const monkLayer = el('g', {}, svg);
  const monkCount = el('text', { class: 'monk-count', 'text-anchor': 'middle' }, monkLayer);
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
    } else {
      hideMonks();
    }
  }

  function showMonks(disc, x) {
    const count = Math.min(bearers(disc), MAX_MONKS_DRAWN);
    const spread = Math.min(discWidth(disc) + 20, 26 * count);
    monks.forEach((g, i) => {
      if (i >= count) { g.style.display = 'none'; return; }
      const mx = count === 1 ? x : x - spread / 2 + (spread * i) / (count - 1);
      g.style.display = '';
      g.setAttribute('transform', `translate(${mx.toFixed(1)},${FLOOR_Y}) scale(${MONK_SCALE})`);
    });
    if (bearers(disc) > MAX_MONKS_DRAWN) {
      monkCount.textContent = `${bearers(disc)} monks`;
      monkCount.setAttribute('x', x);
      monkCount.setAttribute('y', FLOOR_Y - 44);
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
    // burnt: how many burners' worth of incense has burned (0 to BURNERS).
    // refill: null, or 0–1 as a monk walks along the spent row setting out
    // fresh sticks.
    setIncense(burnt, refill = null) {
      const active = refill === null ? Math.min(BURNERS, Math.floor(burnt)) : BURNERS;
      const left = 1 - (burnt - Math.floor(burnt));
      const monkX = refill === null ? null : -30 + (W + 60) * refill;
      const key = refill === null ? `${active}:${Math.round(left * 200)}` : `r${Math.round(monkX)}`;
      if (key === burnShown) return;
      burnShown = key;
      smoke.style.display = active < BURNERS ? '' : 'none';
      burners.forEach((b, i) => {
        const fresh = monkX !== null && b.x < monkX - 4;
        const spent = !fresh && i < active;
        const len = spent ? 0.6 : i === active ? Math.max(0.6, STICK * left) : STICK;
        b.stick.setAttribute('y', (b.y - len).toFixed(2));
        b.stick.setAttribute('height', len.toFixed(2));
        b.stick.classList.toggle('spent', spent);
        b.ember.style.display = i === active ? '' : 'none';
        if (i === active) {
          b.ember.setAttribute('cy', (b.y - len).toFixed(2));
          // smoke rises straight up from the tip, however the stick leans
          const tipX = b.x + Math.sin(b.rad) * len;
          const tipY = b.y - Math.cos(b.rad) * len;
          smoke.setAttribute('transform', `translate(${tipX.toFixed(2)},${(tipY - 1).toFixed(2)})`);
        }
      });
      refiller.style.display = monkX === null ? 'none' : '';
      if (monkX !== null) {
        const bob = Math.abs(Math.sin(refill * 60)) * 1.2;
        refiller.setAttribute('transform', `translate(${monkX.toFixed(1)},${(BACK_Y + 12 - bob).toFixed(1)}) scale(${MONK_SCALE * 0.8})`);
      }
    },
    // from, to: peg indices, or null for no banners.
    setRoles(from, to) {
      bannerLayer.replaceChildren();
      if (from === null || from === undefined) return;
      if (from === to) drawBanner(from, 'start & end', 'start');
      else {
        drawBanner(from, 'start', 'start');
        drawBanner(to, 'end', 'end');
      }
    },
    // Where a peg stands on screen, in pixels from the left of the svg.
    pegScreenX(p) {
      const r = svg.getBoundingClientRect();
      const scale = Math.min(r.width / W, r.height / H);
      return (r.width - W * scale) / 2 + PEG_X[p] * scale;
    },
    setTime(minutes, sky) {
      const brightness = 0.5 + 0.5 * sky.light;
      svg.style.filter = `brightness(${brightness.toFixed(3)})`;
      const night = Math.max(0, 0.75 - sky.light);
      lanterns.forEach((l) => l.setAttribute('opacity', (night * 1.3).toFixed(3)));
    },
  };
}
