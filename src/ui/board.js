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

  const stone = el('linearGradient', { id: 'terrace', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: '0%', 'stop-color': '#b9b2a4' }, stone);
  el('stop', { offset: '100%', 'stop-color': '#8e877a' }, stone);

  // the terrace: paving, and a low railing along its far edge
  const terrace = el('g', { class: 'terrace' }, svg);
  el('rect', { x: -2000, y: BACK_Y, width: 4600, height: 400, fill: 'url(#terrace)' }, terrace);
  for (let x = -2000; x <= 2600; x += 60) {
    el('line', { x1: x, y1: BACK_Y, x2: 300 + (x - 300) * 2.2, y2: BACK_Y + 120, class: 'paving' }, terrace);
  }
  for (const y of [BACK_Y + 12, FLOOR_Y + 8, FLOOR_Y + 30]) el('line', { x1: -2000, y1: y, x2: 2600, y2: y, class: 'paving' }, terrace);
  el('rect', { x: -2000, y: BACK_Y - 30, width: 4600, height: 5, class: 'rail' }, terrace);
  el('rect', { x: -2000, y: BACK_Y - 8, width: 4600, height: 4, class: 'rail' }, terrace);
  for (let x = -2000; x <= 2600; x += 34) el('rect', { x, y: BACK_Y - 30, width: 4, height: 30, class: 'rail' }, terrace);
  el('rect', { x: -2000, y: BACK_Y - 2, width: 4600, height: 3, class: 'rail-shadow' }, terrace);

  // A row of small incense jars at the foot of the railing, each holding a
  // stick at its own slant. One burns at a time, in real time, whatever the
  // monks are doing.
  const burners = [];
  const burnerLayer = el('g', { class: 'burners' }, terrace);
  const slant = (i) => ((((i * 7919) % 13) / 12) - 0.5) * 44; // degrees, -22..22, fixed per jar
  for (let i = 0; i < BURNERS; i++) {
    const x = 30 + (i * (W - 60)) / (BURNERS - 1);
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
