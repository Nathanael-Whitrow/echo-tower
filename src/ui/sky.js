// The window: a painted landscape driven entirely by elapsed monastery time.
// When time passes too fast to see individual days (or years), the cycle
// blurs into its average so the screen never strobes.

import { MIN_PER_DAY, MIN_PER_YEAR, START_HOUR, START_YEAR_FRAC } from '../engine/time.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const mixPair = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const css = (c, alpha = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${alpha})`;

// [top, horizon]
const SKY = {
  night: [[8, 12, 34], [30, 40, 78]],
  dawn: [[78, 86, 150], [246, 166, 108]],
  day: [[92, 156, 218], [206, 230, 246]],
  blur: [[44, 62, 112], [150, 150, 170]],
  dying: [[30, 8, 10], [120, 40, 30]],
  void: [[1, 1, 4], [4, 4, 10]],
};

// Ground, foliage, snow cover (0–1), blossom.
const SEASON_LOOK = [
  { ground: [118, 158, 86], foliage: [128, 178, 92], snow: 0.25, blossom: 1 }, // spring
  { ground: [92, 138, 64], foliage: [58, 118, 52], snow: 0.12, blossom: 0 }, // summer
  { ground: [158, 128, 70], foliage: [206, 118, 46], snow: 0.2, blossom: 0 }, // autumn
  { ground: [226, 230, 238], foliage: [104, 96, 86], snow: 0.7, blossom: 0 }, // winter
];
const AVERAGE_SEASON = {
  ground: [148, 160, 120],
  foliage: [124, 128, 80],
  snow: 0.32,
  blossom: 0,
};

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function ridge(rand, points, roughness) {
  const out = [];
  for (let i = 0; i <= points; i++) out.push(rand());
  // smooth a little so the ridge looks like a mountain, not noise
  for (let pass = 0; pass < roughness; pass++) {
    for (let i = 1; i < out.length - 1; i++) out[i] = (out[i - 1] + out[i] * 2 + out[i + 1]) / 4;
  }
  return out;
}

export function createSky(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = seeded(42);
  const stars = Array.from({ length: 140 }, () => ({
    x: rand(), y: rand() * 0.62, r: rand() * 1.3 + 0.3, vx: (rand() - 0.5) * 0.6, tw: rand() * 6,
  }));
  const far = ridge(rand, 24, 2);
  const near = ridge(rand, 16, 3);
  let width = 0;
  let height = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // minutes: elapsed monastery time. rate: monastery minutes per real millisecond.
  function render(minutes, rate = 0) {
    if (!width) resize();
    const w = width;
    const h = height;
    const horizon = h * 0.7;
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

    let light = clamp((elev + 0.3) / 0.6, 0.3, 1);
    light = light * (1 - blurDay) + 0.68 * blurDay;
    light = light * (1 - sunGone) + 0.22 * sunGone;
    light *= 1 - 0.1 * starFade * sunGone;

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

    // --- sun and moon
    const arcX = (t) => w * 0.5 - Math.cos(t) * w * 0.46;
    const arcY = (t) => horizon - Math.sin(t) * horizon * 0.82;
    if (blurDay > 0.05 && sunGone < 1) {
      ctx.strokeStyle = `rgba(255,230,170,${0.28 * blurDay * (1 - sunGone)})`;
      ctx.lineWidth = 10 + sunGiant * 40;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, horizon, w * 0.46, horizon * 0.82, 0, Math.PI, 2 * Math.PI);
      ctx.stroke();
    }
    if (blurDay < 0.95) {
      const a = 1 - blurDay;
      if (sunGone < 1) {
        const r = 13 + sunGiant * 70;
        const sunColor = mix([255, 228, 150], [230, 70, 40], sunGiant);
        ctx.fillStyle = css(sunColor, a * (1 - sunGone));
        ctx.shadowColor = css(sunColor, 0.8);
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(arcX(theta), arcY(theta), r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      if (sunGone < 0.5) {
        ctx.fillStyle = `rgba(236,236,226,${a * 0.9 * (1 - sunGone * 2)})`;
        ctx.beginPath();
        ctx.arc(arcX(theta + Math.PI), arcY(theta + Math.PI), 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (sunGone > 0) {
      // the sun's leftover white dwarf, slowly cooling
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

    const shade = (c) => c.map((v) => v * light);
    const haze = (c, t) => mix(shade(c), sky[1], t);

    // --- mountains (they wear down over millions of years)
    const drawRidge = (profile, baseY, amp, color, snowColor, snowAmount) => {
      const pts = profile.map((v, i) => [(i / (profile.length - 1)) * w, baseY - v * amp]);
      ctx.fillStyle = css(color);
      ctx.beginPath();
      ctx.moveTo(0, horizon + 2);
      for (const [x, y] of pts) ctx.lineTo(x, y);
      ctx.lineTo(w, horizon + 2);
      ctx.closePath();
      ctx.fill();
      if (snowAmount > 0.02) {
        const top = Math.min(...pts.map((p) => p[1]));
        const line = top + (baseY - top) * snowAmount;
        ctx.save();
        ctx.clip();
        ctx.fillStyle = css(snowColor, 0.9);
        ctx.fillRect(0, 0, w, line);
        ctx.restore();
      }
    };
    const ridgeScale = 1 - 0.55 * erosion;
    drawRidge(far, horizon, h * 0.42 * ridgeScale, haze([96, 104, 128], 0.45), haze([240, 244, 250], 0.35), look.snow * 0.8);
    drawRidge(near, horizon, h * 0.3 * ridgeScale, haze([70, 82, 76], 0.18), haze([236, 240, 246], 0.15), look.snow * 0.55);

    // --- the monastery on the near ridge (rebuilt, enlarged and ruined over the centuries)
    if (years < 1e6) {
      const peak = near.indexOf(Math.max(...near.slice(4, 12)));
      const bx = (peak / (near.length - 1)) * w;
      const by = horizon - near[peak] * h * 0.3 * ridgeScale;
      const era = years < 300 ? 0 : (Math.floor(years / 250) * 2654435761) % 3;
      ctx.fillStyle = css(shade([60, 40, 36]));
      if (era === 2) {
        ctx.fillRect(bx - 10, by - 6, 4, 6);
        ctx.fillRect(bx + 2, by - 9, 3, 9);
        ctx.fillRect(bx - 12, by - 2, 24, 2);
      } else {
        const big = era === 1 ? 1.5 : 1;
        ctx.fillRect(bx - 9 * big, by - 8 * big, 18 * big, 8 * big);
        ctx.beginPath();
        ctx.moveTo(bx - 13 * big, by - 8 * big);
        ctx.lineTo(bx, by - 15 * big);
        ctx.lineTo(bx + 13 * big, by - 8 * big);
        ctx.fill();
        if (light < 0.6) {
          ctx.fillStyle = `rgba(255,190,90,${(0.6 - light) * 1.6})`;
          ctx.fillRect(bx - 2, by - 5 * big, 4, 3);
        }
      }
    }

    // --- foreground ground and trees
    ctx.fillStyle = css(shade(look.ground));
    ctx.fillRect(0, horizon, w, h - horizon);
    const tree = (x, scale) => {
      const baseY = horizon + 6;
      ctx.fillStyle = css(shade([84, 60, 44]));
      ctx.fillRect(x - 3 * scale, baseY - 34 * scale, 6 * scale, 34 * scale);
      const fol = css(shade(look.foliage), 1 - (look.snow > 0.6 ? 0.55 : 0));
      ctx.fillStyle = fol;
      for (const [dx, dy, r] of [[0, -46, 20], [-14, -36, 15], [14, -36, 15], [0, -30, 16]]) {
        ctx.beginPath();
        ctx.arc(x + dx * scale, baseY + dy * scale, r * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      if (look.blossom > 0.05) {
        ctx.fillStyle = `rgba(250,190,205,${look.blossom * light})`;
        const br = seeded(Math.round(x));
        for (let k = 0; k < 14; k++) {
          ctx.fillRect(x + (br() - 0.5) * 44 * scale, baseY + (-60 + br() * 40) * scale, 3, 3);
        }
      }
    };
    tree(w * 0.06, Math.max(0.7, h / 320));
    tree(w * 0.95, Math.max(0.6, h / 360));

    return { elev, theta, light, blurDay, sunGone };
  }

  return { render, resize };
}
