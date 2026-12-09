// The view from the monastery: an ink-wash painting, looking down a long
// valley from the mountain top, out over the plains to the sea. Everything is
// driven by elapsed monastery time. When time passes too fast to see
// individual days (or years), the cycle blurs into its average so the screen
// never strobes.
//
// Layers, back to front: sky (sun, moon, stars), the sea, the plains and river,
// the valley's flanks (far to near, ink dissolving into mist), the ledge with
// the Great Tower, then the monastery's own roof eave and a pine branch.

import { MIN_PER_DAY, MIN_PER_YEAR, START_HOUR, START_YEAR_FRAC } from '../engine/time.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const mixPair = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const css = (c, alpha = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${alpha})`;

// [top, horizon]: washes of colour on rice paper
const SKY = {
  night: [[20, 24, 40], [46, 52, 72]],
  dawn: [[176, 178, 196], [244, 210, 176]],
  day: [[200, 212, 216], [242, 236, 220]],
  blur: [[120, 126, 144], [196, 192, 188]],
  dying: [[60, 20, 18], [150, 70, 50]],
  void: [[2, 2, 5], [6, 6, 12]],
};

// Plains, pine needles, snow on the peaks (0–1), blossom.
const SEASON_LOOK = [
  { ground: [150, 186, 120], foliage: [62, 104, 60], snow: 0.3, blossom: 1 }, // spring
  { ground: [132, 172, 100], foliage: [46, 90, 48], snow: 0.15, blossom: 0 }, // summer
  { ground: [178, 170, 108], foliage: [88, 96, 52], snow: 0.25, blossom: 0 }, // autumn
  { ground: [210, 218, 214], foliage: [52, 70, 56], snow: 0.75, blossom: 0 }, // winter
];
const AVERAGE_SEASON = { ground: [160, 182, 124], foliage: [58, 92, 56], snow: 0.36, blossom: 0 };

// The valley's flanks, far to near. base: where the flank meets the valley
// floor (fraction of height). amp: height of the flank at the screen edge.
// reach: how far in from the edge the flank runs. ink: colour at the ridge.
// The far peaks are bare blue-grey rock; nearer, the slopes are forested and
// the greens deepen. trees: how many trees are dabbed along the flank.
const FLANKS = [
  { base: 0.47, amp: 0.2, reach: 0.5, ink: [146, 158, 164], fade: 0.12, trees: 0 },
  { base: 0.56, amp: 0.3, reach: 0.44, ink: [108, 136, 116], fade: 0.16, trees: 160 },
  { base: 0.7, amp: 0.42, reach: 0.38, ink: [66, 104, 74], fade: 0.22, trees: 200 },
  { base: 0.94, amp: 0.6, reach: 0.31, ink: [34, 66, 44], fade: 0.3, trees: 220 },
];

// Where the Great Tower stands, in fractions of the scene.
// x is the middle peg, as a fraction of the width; the app moves it to sit
// between the first two practice pegs, so the two towers never line up.
export const GREAT_TOWER = { x: 0.4, base: 0.53, height: 0.2, spacing: 0.034 };

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function noise(rand, points, roughness) {
  const out = [];
  for (let i = 0; i <= points; i++) out.push(rand() - 0.5);
  for (let pass = 0; pass < roughness; pass++) {
    for (let i = 1; i < out.length - 1; i++) out[i] = (out[i - 1] + out[i] * 2 + out[i + 1]) / 4;
  }
  return out;
}

const sample = (arr, t) => {
  const f = clamp(t) * (arr.length - 1);
  const i = Math.min(arr.length - 2, Math.floor(f));
  return arr[i] + (arr[i + 1] - arr[i]) * (f - i);
};

export function createSky(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = seeded(42);
  const stars = Array.from({ length: 160 }, () => ({
    x: rand(), y: rand() * 0.9, r: rand() * 1.3 + 0.3, vx: (rand() - 0.5) * 0.6, tw: rand() * 6,
  }));
  const flankNoise = FLANKS.map(() => [noise(rand, 22, 2), noise(rand, 22, 2)]);
  // Trees on each flank: x along the screen (0–1), how far down the slope
  // below the ridge (0–1), size, and shape (pointed fir or round broadleaf).
  const forests = FLANKS.map((f) => Array.from({ length: f.trees }, () => ({
    x: rand(), down: Math.pow(rand(), 2.4), size: 0.6 + rand() * 0.7, fir: rand() < 0.6, tone: rand(),
  })));
  const shimmer = Array.from({ length: 26 }, () => ({ x: rand(), y: rand(), len: 0.02 + rand() * 0.06 }));
  let width = 0;
  let height = 0;
  let towerX = GREAT_TOWER.x;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // minutes: elapsed monastery time. rate: monastery minutes per real millisecond.
  function render(minutes, rate = 0) {
    if (!width) resize();
    const w = width;
    const h = height;
    if (!w || !h) return { elev: 0, theta: 0, light: 1, blurDay: 0, sunGone: 0 };
    const horizon = h * 0.34;
    const years = minutes / MIN_PER_YEAR;
    const daysPerSec = (rate * 1000) / MIN_PER_DAY;
    const yearsPerSec = (rate * 1000) / MIN_PER_YEAR;

    // --- deep time
    const sunGiant = clamp((years - 5e9) / 2.5e9);
    const sunGone = clamp((years - 7.6e9) / 0.4e9);
    const starFade = clamp((Math.log10(Math.max(years, 1)) - 12) / 1.85);
    const erosion = clamp((Math.log10(Math.max(years, 1)) - 4) / 4);

    // --- time of day
    const dayFrac = ((minutes / MIN_PER_DAY + START_HOUR / 24) % 1 + 1) % 1;
    const theta = 2 * Math.PI * (dayFrac - 0.25);
    const elev = Math.sin(theta);
    const blurDay = clamp((daysPerSec - 0.4) / 1.6);

    let sky;
    if (elev > 0.2) sky = SKY.day;
    else if (elev < -0.25) sky = SKY.night;
    else {
      const t = (elev + 0.25) / 0.45;
      sky = t < 0.5 ? mixPair(SKY.night, SKY.dawn, t * 2) : mixPair(SKY.dawn, SKY.day, (t - 0.5) * 2);
    }
    sky = mixPair(sky, SKY.blur, blurDay);
    sky = mixPair(sky, SKY.dying, sunGiant * (1 - sunGone) * 0.75);
    sky = mixPair(sky, SKY.night, sunGone);
    sky = mixPair(sky, SKY.void, sunGone * starFade);

    let light = clamp((elev + 0.3) / 0.6, 0.28, 1);
    light = light * (1 - blurDay) + 0.68 * blurDay;
    light = light * (1 - sunGone) + 0.22 * sunGone;
    light *= 1 - 0.1 * starFade * sunGone;

    const mist = sky[1];
    const night = [18, 22, 36];
    // ink in this light: darker and bluer at night
    const shade = (c) => mix(c, night, (1 - light) * 0.75);

    // --- sky
    const grad = ctx.createLinearGradient(0, 0, 0, horizon);
    grad.addColorStop(0, css(sky[0]));
    grad.addColorStop(1, css(sky[1]));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // --- stars
    let starAlpha = clamp(-elev * 2.5) * (1 - blurDay) + blurDay * 0.3;
    starAlpha = Math.max(starAlpha, sunGone);
    starAlpha *= 1 - starFade * 0.97;
    if (starAlpha > 0.01) {
      const drift = years / 1e6;
      for (const s of stars) {
        const x = (((s.x + s.vx * drift) % 1) + 1) % 1;
        const twinkle = 0.75 + 0.25 * Math.sin(s.tw + minutes * 0.05);
        ctx.fillStyle = `rgba(255,248,230,${starAlpha * twinkle})`;
        ctx.fillRect(x * w, s.y * horizon, s.r, s.r);
      }
    }

    // --- sun (a vermilion seal on the sky) and moon
    const arcX = (t) => w * 0.5 - Math.cos(t) * w * 0.42;
    const arcY = (t) => horizon - Math.sin(t) * horizon * 0.8;
    if (blurDay > 0.05 && sunGone < 1) {
      ctx.strokeStyle = `rgba(214,96,60,${0.22 * blurDay * (1 - sunGone)})`;
      ctx.lineWidth = 10 + sunGiant * 40;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, horizon, w * 0.42, horizon * 0.8, 0, Math.PI, 2 * Math.PI);
      ctx.stroke();
    }
    if (blurDay < 0.95) {
      const a = 1 - blurDay;
      if (sunGone < 1) {
        const r = Math.max(11, Math.min(w, h) * 0.032) + sunGiant * 70;
        const sunColor = mix([206, 72, 46], [230, 60, 30], sunGiant);
        ctx.fillStyle = css(sunColor, a * (1 - sunGone) * 0.92);
        ctx.beginPath();
        ctx.arc(arcX(theta), arcY(theta), r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (sunGone < 0.5) {
        ctx.fillStyle = `rgba(240,236,222,${a * 0.85 * (1 - sunGone * 2)})`;
        ctx.beginPath();
        ctx.arc(arcX(theta + Math.PI), arcY(theta + Math.PI), Math.max(7, Math.min(w, h) * 0.02), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (sunGone > 0) {
      ctx.fillStyle = `rgba(220,225,255,${sunGone * (1 - starFade) * 0.8})`;
      ctx.beginPath();
      ctx.arc(w * 0.72, horizon * 0.35, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- seasons
    const blurYear = clamp((yearsPerSec - 0.3) / 1.2);
    const yearFrac = ((years + START_YEAR_FRAC) % 1 + 1) % 1;
    const s = yearFrac * 4 - 0.5;
    const i0 = ((Math.floor(s) % 4) + 4) % 4;
    const i1 = (i0 + 1) % 4;
    const ft = s - Math.floor(s);
    const A = SEASON_LOOK[i0];
    const B = SEASON_LOOK[i1];
    let look = {
      ground: mix(A.ground, B.ground, ft),
      foliage: mix(A.foliage, B.foliage, ft),
      snow: A.snow + (B.snow - A.snow) * ft,
      blossom: A.blossom * (1 - ft) + B.blossom * ft,
    };
    if (blurYear > 0) {
      look = {
        ground: mix(look.ground, AVERAGE_SEASON.ground, blurYear),
        foliage: mix(look.foliage, AVERAGE_SEASON.foliage, blurYear),
        snow: look.snow + (AVERAGE_SEASON.snow - look.snow) * blurYear,
        blossom: look.blossom * (1 - blurYear),
      };
    }
    if (sunGone > 0) {
      look.ground = mix(look.ground, [70, 74, 90], sunGone);
      look.foliage = mix(look.foliage, [40, 40, 44], sunGone);
      look.snow = look.snow + (0.9 - look.snow) * sunGone;
    }

    // --- the sea, a pale band on the horizon with glints of light
    const seaH = h * 0.03;
    const sea = shade(mix(mist, [150, 168, 180], 0.4));
    ctx.fillStyle = css(sea);
    ctx.fillRect(0, horizon, w, seaH);
    ctx.strokeStyle = css(mix(mist, [255, 250, 236], 0.6), 0.5 * light);
    ctx.lineWidth = 1;
    for (const g of shimmer) {
      const y = horizon + 2 + g.y * (seaH - 4);
      ctx.beginPath();
      ctx.moveTo(g.x * w, y);
      ctx.lineTo((g.x + g.len) * w, y);
      ctx.stroke();
    }

    // --- the plains, fading into mist toward the sea, and a river winding down to it
    const plainTop = horizon + seaH;
    const plains = ctx.createLinearGradient(0, plainTop, 0, h);
    plains.addColorStop(0, css(shade(mix(look.ground, mist, 0.75))));
    plains.addColorStop(0.5, css(shade(mix(look.ground, mist, 0.35))));
    plains.addColorStop(1, css(shade(look.ground)));
    ctx.fillStyle = plains;
    ctx.fillRect(0, plainTop, w, h - plainTop);
    ctx.strokeStyle = css(mix(sea, [235, 238, 236], 0.4), 0.85);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40; // 0 at the sea, 1 at the bottom
      const x = w * (0.5 + 0.07 * Math.sin(t * 9 + 1) * t + 0.02 * Math.sin(t * 23));
      const y = plainTop + (h - plainTop) * t * t;
      ctx.lineWidth = 1 + t * 6;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineWidth = 3;
    ctx.stroke();

    // --- the valley's flanks: ink at the ridge, dissolving into mist below.
    // They wear down over millions of years.
    const ridgeScale = 1 - 0.55 * erosion;
    const ridgeAt = (k, side, x) => {
      const f = FLANKS[k];
      const reach = f.reach * w;
      const d = side === 0 ? x : w - x; // distance from this flank's screen edge
      const t = clamp(1 - d / reach);
      const n = sample(flankNoise[k][side], d / reach);
      return f.base * h - f.amp * h * ridgeScale * (Math.pow(t, 1.5) + n * 0.35 * t);
    };
    // One layer is both flanks and the valley floor between them, brushed as a
    // single wash: dark ink along the ridge, fading to nothing below.
    const drawLayer = (k) => {
      const f = FLANKS[k];
      const pts = [];
      const steps = 96;
      for (let i = 0; i <= steps; i++) {
        const x = (i / steps) * w;
        pts.push([x, Math.min(ridgeAt(k, 0, x), ridgeAt(k, 1, x))]);
      }
      const top = Math.min(...pts.map((p) => p[1]));
      const floor = f.base * h;
      const ink = shade(f.ink);
      const g = ctx.createLinearGradient(0, top, 0, floor + h * f.fade);
      const reachTop = (floor - top) / (floor + h * f.fade - top);
      g.addColorStop(0, css(ink));
      g.addColorStop(reachTop * 0.7, css(mix(ink, mist, 0.35), 0.96));
      g.addColorStop(reachTop, css(mix(ink, mist, 0.7), 0.55));
      g.addColorStop(1, css(mix(ink, mist, 0.9), 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (const [x, y] of pts) ctx.lineTo(x, y);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      // the forest: dabs of green along the ridge and down the slope
      const trees = forests[k];
      if (trees.length) {
        const scale = h * (0.003 + k * 0.0035);
        const dark = shade(mix(look.foliage, f.ink, 0.35 + (3 - k) * 0.12));
        const pale = shade(mix(look.foliage, mist, 0.25 + (3 - k) * 0.15));
        for (const t of trees) {
          const x = t.x * w;
          const ridge = Math.min(ridgeAt(k, 0, x), ridgeAt(k, 1, x));
          if (ridge > floor - h * 0.01) continue; // only on the slopes
          const y = ridge + (floor - ridge) * t.down * 0.55 + scale * 0.8;
          const r = scale * t.size;
          ctx.fillStyle = css(mix(dark, pale, t.tone * 0.4 + t.down * 0.5), 0.75 - t.down * 0.45);
          ctx.beginPath();
          if (t.fir) {
            ctx.moveTo(x, y - r * 2.4);
            ctx.lineTo(x + r, y);
            ctx.lineTo(x - r, y);
            ctx.closePath();
          } else {
            ctx.ellipse(x, y - r * 0.9, r * 1.1, r, 0, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      }
      if (look.snow > 0.02 && k < 2) {
        // snow lies only on the high, bare peaks
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (const [x, y] of pts) ctx.lineTo(x, y);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.clip();
        const depth = (floor - top) * look.snow * (k === 0 ? 1 : 0.35);
        const sg = ctx.createLinearGradient(0, top, 0, top + depth);
        const snow = mix([246, 246, 244], night, (1 - light) * 0.6);
        sg.addColorStop(0, css(snow, 0.85));
        sg.addColorStop(1, css(snow, 0));
        ctx.fillStyle = sg;
        ctx.fillRect(0, top, w, depth);
        ctx.restore();
      }
    };
    for (let k = 0; k < FLANKS.length; k++) {
      drawLayer(k);
      if (k === 2) drawGreatTower(w, h, light, shade, mist, [92, 96, 94]);
    }

    // --- the monastery itself: a pine branch and the roof's eave frame the view
    drawPine(w, h, shade(look.foliage), look);
    drawEave(w, h, shade([34, 28, 26]), light);

    return { elev, theta, light, blurDay, sunGone };
  }

  // The Great Tower: sixty-four golden discs on the first of three tall pegs,
  // standing on a ledge further down the mountain.
  function drawGreatTower(w, h, light, shade, mist, rockInk) {
    const G = GREAT_TOWER;
    const unit = Math.min(w, h * 1.6);
    const baseY = G.base * h;
    const gap = G.spacing * unit;
    const x0 = towerX * w - gap * 1.05;
    const pegH = G.height * h;
    // a spire of rock rising out of the valley mist, cut flat on top
    const rock = shade(rockInk);
    const spire = ctx.createLinearGradient(0, baseY, 0, baseY + h * 0.34);
    spire.addColorStop(0, css(rock));
    spire.addColorStop(0.45, css(mix(rock, mist, 0.35), 0.95));
    spire.addColorStop(1, css(mix(rock, mist, 0.85), 0));
    ctx.fillStyle = spire;
    const left = x0 - gap * 1.3;
    const right = x0 + gap * 3.4;
    const jag = seeded(7);
    ctx.beginPath();
    ctx.moveTo(left, baseY);
    ctx.lineTo(right, baseY);
    for (let i = 1; i <= 8; i++) { // down the right side, narrowing
      const t = i / 8;
      ctx.lineTo(right - gap * (0.9 * t + (jag() - 0.3) * 0.5), baseY + h * 0.36 * t);
    }
    for (let i = 8; i >= 1; i--) { // back up the left side
      const t = i / 8;
      ctx.lineTo(left + gap * (0.7 * t + (jag() - 0.3) * 0.5), baseY + h * 0.36 * t);
    }
    ctx.closePath();
    ctx.fill();
    // a few brushed cracks down its face
    ctx.strokeStyle = css(mix(rock, [10, 10, 12], 0.4), 0.5);
    ctx.lineWidth = Math.max(1, gap * 0.05);
    for (const fx of [0.22, 0.55, 0.8]) {
      const x = left + (right - left) * fx;
      ctx.beginPath();
      ctx.moveTo(x, baseY + 3);
      ctx.quadraticCurveTo(x + gap * 0.25, baseY + h * 0.06, x - gap * 0.1, baseY + h * 0.13);
      ctx.stroke();
    }
    ctx.fillStyle = css(mix(rock, mist, 0.45));
    ctx.fillRect(left, baseY - 1.5, right - left, 3);

    // three pegs
    const pegW = Math.max(2, unit * 0.004);
    ctx.fillStyle = css(shade([40, 30, 26]));
    for (let p = 0; p < 3; p++) ctx.fillRect(x0 + gap * p * 1.05 - pegW / 2, baseY - pegH, pegW, pegH);

    // sixty-four discs, largest at the bottom
    const n = 64;
    const stackH = pegH * 0.86;
    const dh = stackH / n;
    const maxW = gap * 1.0;
    const minW = gap * 0.16;
    const gold = mix([168, 120, 30], [236, 190, 80], light);
    for (let i = 0; i < n; i++) {
      const dw = maxW - ((maxW - minW) * i) / (n - 1);
      const y = baseY - (i + 1) * dh;
      ctx.fillStyle = css(i % 2 ? gold : mix(gold, [120, 80, 20], 0.18));
      ctx.fillRect(x0 - dw / 2, y, dw, Math.max(1, dh - (dh > 3 ? 0.6 : 0)));
    }
    // a soft glint down one side
    ctx.fillStyle = `rgba(255,240,200,${0.25 * light})`;
    ctx.beginPath();
    ctx.moveTo(x0 - maxW * 0.32, baseY);
    ctx.lineTo(x0 - minW * 0.2, baseY - stackH);
    ctx.lineTo(x0 - minW * 0.05, baseY - stackH);
    ctx.lineTo(x0 - maxW * 0.18, baseY);
    ctx.fill();
  }

  // A pine branch reaching in from the top right, brushed in clusters of needles.
  function drawPine(w, h, foliage, look) {
    const s = Math.min(w, h) / 700;
    const ox = w;
    const oy = h * 0.04;
    ctx.strokeStyle = css(mix(foliage, [30, 24, 20], 0.6));
    ctx.lineCap = 'round';
    ctx.lineWidth = 9 * s;
    ctx.beginPath();
    ctx.moveTo(ox + 10, oy - 10 * s);
    ctx.bezierCurveTo(ox - 90 * s, oy + 20 * s, ox - 150 * s, oy + 10 * s, ox - 250 * s, oy + 60 * s);
    ctx.stroke();
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(ox - 120 * s, oy + 18 * s);
    ctx.quadraticCurveTo(ox - 150 * s, oy + 60 * s, ox - 140 * s, oy + 100 * s);
    ctx.stroke();
    const clusters = [[-40, 0, 1], [-95, 12, 1.1], [-160, 18, 1], [-215, 44, 0.9], [-260, 62, 0.75], [-140, 96, 0.85], [-150, 52, 0.8]];
    for (const [cx, cy, k] of clusters) {
      const x = ox + cx * s;
      const y = oy + cy * s;
      ctx.fillStyle = css(foliage, 0.9);
      ctx.beginPath();
      ctx.ellipse(x, y, 38 * s * k, 14 * s * k, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = css(mix(foliage, [20, 24, 18], 0.4), 0.8);
      ctx.lineWidth = 1.4 * s;
      for (let j = -5; j <= 5; j++) {
        ctx.beginPath();
        ctx.moveTo(x + j * 6 * s * k, y - 2 * s);
        ctx.lineTo(x + j * 8 * s * k, y + 16 * s * k);
        ctx.stroke();
      }
      if (look.snow > 0.55) {
        ctx.fillStyle = `rgba(248,248,246,${(look.snow - 0.55) * 2})`;
        ctx.beginPath();
        ctx.ellipse(x, y - 6 * s * k, 30 * s * k, 6 * s * k, -0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      if (look.blossom > 0.05) {
        ctx.fillStyle = `rgba(232,150,160,${look.blossom * 0.7})`;
        const br = seeded(Math.round(cx * 7 + 999));
        for (let b = 0; b < 4; b++) ctx.fillRect(x + (br() - 0.5) * 60 * s, y + (br() - 0.5) * 20 * s, 3 * s, 3 * s);
      }
    }
  }

  // The underside of the hall's roof, its corner turned up at the left.
  function drawEave(w, h, ink, light) {
    const depth = Math.max(22, h * 0.055);
    ctx.fillStyle = css(ink);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.62, 0);
    ctx.lineTo(w * 0.62, depth * 0.55);
    ctx.quadraticCurveTo(w * 0.3, depth * 1.05, w * 0.1, depth * 0.95);
    ctx.quadraticCurveTo(w * 0.03, depth * 0.9, 0, depth * 0.3);
    ctx.closePath();
    ctx.fill();
    // rafter ends along the edge
    ctx.fillStyle = css(mix(ink, [120, 50, 36], 0.4 * light));
    for (let x = w * 0.06; x < w * 0.6; x += Math.max(18, w * 0.026)) {
      const t = x / (w * 0.62);
      const y = depth * (0.95 - 0.38 * Math.pow(t, 1.6)) + (x < w * 0.1 ? -depth * 0.4 * (1 - x / (w * 0.1)) : 0);
      ctx.beginPath();
      ctx.arc(x, y - 4, Math.max(2.5, depth * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return { render, resize, setTowerX: (x) => { towerX = x; } };
}
