// The incense stick under the window: the monastery's clock.
//
// One notch is one minute. Every move burns a segment of the stick as long as
// that disc takes to carry (disc 1 one minute, disc 2 two minutes...), marked
// with the disc's number, so players can see where the time goes.

const NS = 'http://www.w3.org/2000/svg';
const W = 600;
const H = 66;
const X0 = 12;
const X1 = W - 34;
const Y = 34;
const THICK = 15;

const el = (name, attrs = {}, parent = null) => {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
};

export function createIncense(svg) {
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  let length = 10; // minutes the stick can show
  let moves = []; // disc numbers of finished moves, in order
  let burning = null; // { disc, p }
  let lastKey = '';

  function draw() {
    const key = `${length}|${moves.join(',')}|${burning ? `${burning.disc}:${burning.p.toFixed(3)}` : ''}`;
    if (key === lastKey) return;
    lastKey = key;
    svg.textContent = '';
    const per = (X1 - X0) / length;
    // holder
    el('rect', { x: X1, y: Y - 13, width: 26, height: 26, rx: 5, class: 'incense-holder' }, svg);
    const cap = el('text', { x: X0, y: 10, class: 'incense-caption' }, svg);
    cap.textContent = 'Incense · each notch is one minute';
    // unburnt stick
    el('rect', { x: X0, y: Y - THICK / 2, width: X1 - X0, height: THICK, rx: THICK / 2, class: 'incense-stick' }, svg);
    // burnt segments, from the left end
    let x = X0;
    moves.forEach((disc, i) => {
      const w = disc * per;
      el('rect', { x: x + 0.5, y: Y - THICK / 2, width: Math.max(0.5, w - 1), height: THICK, class: `incense-ash ${i % 2 ? 'odd' : ''}` }, svg);
      if (w >= 11) {
        const t = el('text', { x: x + w / 2, y: Y + 4.5, 'text-anchor': 'middle', class: 'incense-num' }, svg);
        t.textContent = disc;
      }
      x += w;
    });
    let ember = x;
    if (burning) {
      const w = burning.disc * per * burning.p;
      el('rect', { x: x + 0.5, y: Y - THICK / 2, width: Math.max(0, w - 0.5), height: THICK, class: 'incense-ash burning' }, svg);
      ember = x + w;
    }
    // notches: one per minute, longer every five
    const step = length > 120 ? 10 : 1;
    for (let m = 0; m <= length; m += step) {
      const nx = X0 + m * per;
      const major = m % (step * 5) === 0;
      el('line', { x1: nx, x2: nx, y1: Y - THICK / 2 - (major ? 6 : 3), y2: Y - THICK / 2, class: 'incense-notch' }, svg);
      if (major && m > 0) {
        const t = el('text', { x: nx, y: Y + THICK / 2 + 15, 'text-anchor': 'middle', class: 'incense-label' }, svg);
        t.textContent = `${m} min`;
      }
    }
    // ember and a wisp of smoke at the burning point
    if (moves.length || burning) {
      el('circle', { cx: ember, cy: Y, r: 8, class: 'incense-glow' }, svg);
      el('circle', { cx: ember, cy: Y, r: 4, class: 'incense-ember' }, svg);
      const wob = Math.sin(performance.now() / 600) * 3;
      el('path', { d: `M ${ember} ${Y - 7} C ${ember + 6 + wob} ${Y - 14}, ${ember - 6 - wob} ${Y - 20}, ${ember + wob} ${Y - 30}`, class: 'incense-smoke' }, svg);
    }
  }

  return {
    // minutes: how much stick to show (grows if the monks need more)
    reset(minutes) {
      length = Math.max(10, Math.ceil((minutes * 1.5) / 5) * 5);
      moves = [];
      burning = null;
      lastKey = '';
      draw();
    },
    update(finished, current) {
      moves = finished;
      burning = current;
      const total = finished.reduce((a, b) => a + b, 0) + (current ? current.disc : 0);
      if (total > length) length = Math.ceil((total * 1.25) / 10) * 10;
      draw();
    },
  };
}
