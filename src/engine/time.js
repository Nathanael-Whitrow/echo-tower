// Monastery time. Disc k takes k minutes to carry, borne by a few monks:
// one for the smallest disc, ten for the sixty-fourth.

export const MIN_PER_DAY = 1440;
export const MIN_PER_YEAR = 525960; // 365.25 days
export const START_HOUR = 7; // the first bell rings after morning prayers
export const START_YEAR_FRAC = 0.1; // early spring (0 = start of spring)

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

export function discMinutes(disc) {
  return disc;
}

export function bearers(disc) {
  return 1 + Math.floor(1.5 * Math.log2(disc));
}

const plural = (n, word) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

function trimDecimal(x) {
  const s = x.toFixed(1);
  return s.endsWith('.0') ? s.slice(0, -2) : s;
}

function roundSig(x, digits) {
  if (x === 0) return 0;
  const p = 10 ** (Math.floor(Math.log10(Math.abs(x))) - digits + 1);
  return Math.round(x / p) * p;
}

const BIG_WORDS = [
  [1e15, 'quadrillion'],
  [1e12, 'trillion'],
  [1e9, 'billion'],
  [1e6, 'million'],
];

// Human-friendly duration for a number (or BigInt) of minutes.
export function formatDuration(minutesIn) {
  const m = Number(minutesIn);
  if (m < 0.5) return '0 minutes';
  if (m < 59.5) return plural(Math.round(m), 'minute');
  if (m < MIN_PER_DAY) {
    const total = Math.round(m);
    const h = Math.floor(total / 60);
    const r = total % 60;
    return r ? `${plural(h, 'hour')} ${plural(r, 'minute')}` : plural(h, 'hour');
  }
  const days = m / MIN_PER_DAY;
  if (days < 14) {
    const s = trimDecimal(days);
    return `${s} day${s === '1' ? '' : 's'}`;
  }
  if (days < 61) return plural(Math.round(days / 7), 'week');
  const years = m / MIN_PER_YEAR;
  if (years < 2) return plural(Math.round(days / 30.44), 'month');
  if (years < 1e4) return plural(Math.round(years), 'year');
  if (years < 1e6) return `${roundSig(years, 2).toLocaleString('en-US')} years`;
  for (const [value, word] of BIG_WORDS) {
    if (years >= value) {
      const x = years / value;
      return `${x < 10 ? trimDecimal(x) : Math.round(x).toLocaleString('en-US')} ${word} years`;
    }
  }
  return `${years} years`;
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

// Whole numbers (number or BigInt) with grouping; very large ones in powers of ten.
export function formatCount(value) {
  const big = typeof value === 'bigint' ? value : BigInt(Math.round(value));
  if (big < 1_000_000_000_000_000n) return big.toLocaleString('en-US');
  const digits = big.toString();
  const exp = digits.length - 1;
  const mantissa = `${digits[0]}.${digits[1]}`;
  const sup = String(exp).split('').map((c) => SUPERSCRIPT[+c]).join('');
  return `${mantissa} × 10${sup}`;
}

export function seasonAt(minutes) {
  const frac = (((minutes / MIN_PER_YEAR) + START_YEAR_FRAC) % 1 + 1) % 1;
  return SEASONS[Math.floor(frac * 4) % 4];
}

// Short caption for the window: the most natural unit for the elapsed time.
export function formatClock(minutes, yearsPerSecond = 0) {
  const m = Number(minutes);
  const days = m / MIN_PER_DAY;
  if (days < 2) {
    const t = Math.floor(m + START_HOUR * 60);
    const hh = String(Math.floor(t / 60) % 24).padStart(2, '0');
    const mm = String(t % 60).padStart(2, '0');
    return `Day ${Math.floor(t / MIN_PER_DAY) + 1} · ${hh}:${mm}`;
  }
  const years = m / MIN_PER_YEAR;
  if (years < 2) return `Day ${Math.floor(days) + 1} · ${seasonAt(m)}`;
  if (years < 1e5) {
    const season = yearsPerSecond < 1 ? ` · ${seasonAt(m)}` : '';
    return `Year ${(Math.floor(years) + 1).toLocaleString('en-US')}${season}`;
  }
  return `${formatDuration(m)} later`;
}
