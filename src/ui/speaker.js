// The abbot: a figure who slides in from the left, and a slip of paper beside
// the figure for what is said. While the abbot is talking, everything else
// darkens and can't be touched: only the speech box (or Space, Enter, →)
// moves the conversation on. A tap anywhere else nudges the box. Lines that
// wait for the player to *do* something leave the screen bright and usable.

const NS = 'http://www.w3.org/2000/svg';

const FIGURE = `
<svg viewBox="0 0 220 440" xmlns="${NS}" aria-hidden="true">
  <defs>
    <linearGradient id="robe" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d98a2b"/><stop offset="1" stop-color="#b8661c"/>
    </linearGradient>
    <linearGradient id="sash" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8e2a22"/><stop offset="1" stop-color="#6a1c17"/>
    </linearGradient>
  </defs>
  <g stroke="#2a1d14" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <!-- staff -->
    <line x1="182" y1="58" x2="182" y2="436" stroke="#4a3324" stroke-width="7"/>
    <circle cx="182" cy="46" r="14" fill="none" stroke="#b8902e" stroke-width="5"/>
    <circle cx="182" cy="46" r="4" fill="#b8902e" stroke="none"/>
    <!-- robe -->
    <path d="M70 128 Q100 112 132 128 L170 436 L36 436 Z" fill="url(#robe)"/>
    <path d="M86 160 L112 436" fill="none" stroke="#a35a18" stroke-width="2"/>
    <path d="M62 250 L54 436" fill="none" stroke="#a35a18" stroke-width="2"/>
    <!-- the outer robe, draped over one shoulder -->
    <path d="M66 132 Q96 120 120 130 L152 300 Q120 330 70 318 Q60 230 66 132 Z" fill="url(#sash)"/>
    <path d="M120 130 L136 222" fill="none" stroke="#4e1410" stroke-width="2"/>
    <!-- sleeve and hand on the staff -->
    <path d="M128 140 Q160 170 172 214 L156 226 Q140 190 118 168 Z" fill="url(#robe)"/>
    <circle cx="178" cy="222" r="10" fill="#e3b98f"/>
    <!-- head -->
    <circle cx="100" cy="82" r="38" fill="#e8c29a"/>
    <circle cx="62" cy="86" r="7" fill="#e0b58b"/>
    <path d="M84 84 q6 5 12 0" fill="none" stroke-width="2.5"/>
    <path d="M108 84 q6 5 12 0" fill="none" stroke-width="2.5"/>
    <path d="M96 102 q6 4 12 0" fill="none" stroke-width="2.2"/>
  </g>
</svg>`;

export function createSpeaker({ root }) {
  root.innerHTML = `
    <div class="abbot-figure">${FIGURE}</div>
    <div class="speech" role="status" aria-live="polite">
      <p class="speech-name">The Abbot</p>
      <p class="speech-text"></p>
      <span class="speech-more" aria-hidden="true">▸</span>
    </div>`;
  const textEl = root.querySelector('.speech-text');
  const speech = root.querySelector('.speech');
  let inside = false;
  let onTap = null;

  const after = (ms) => new Promise((resolve) => setTimeout(resolve, document.body.classList.contains('instant') ? 0 : ms));

  function advance(e) {
    if (!onTap) return;
    if (e) e.preventDefault();
    const fn = onTap;
    onTap = null;
    document.body.classList.remove('dimmed');
    root.classList.remove('waiting');
    fn();
  }
  speech.addEventListener('click', advance);
  // While dimmed, swallow every press that isn't on the speech box (or Skip).
  const block = (e) => {
    if (!document.body.classList.contains('dimmed')) return;
    const lookOnly = document.body.classList.contains('look-only');
    if (e.target.closest?.(lookOnly ? '.speech, .skip' : '.speech, .skip, .spotlit')) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'pointerdown') {
      speech.classList.remove('nudge');
      void speech.offsetWidth;
      speech.classList.add('nudge');
    }
  };
  for (const type of ['pointerdown', 'click']) document.addEventListener(type, block, true);
  document.addEventListener('keydown', (e) => {
    if (onTap && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight')) advance(e);
  });

  return {
    get inside() { return inside; },
    async enter() {
      if (inside) return;
      inside = true;
      root.classList.add('in');
      await after(750);
    },
    async leave() {
      if (!inside) return;
      this.hush();
      inside = false;
      root.classList.remove('in');
      await after(600);
    },
    // Show a line. With `tap`, resolve once the player taps to continue.
    show(text, { tap = false } = {}) {
      textEl.innerHTML = text;
      speech.classList.remove('fresh');
      void speech.offsetWidth;
      speech.classList.add('fresh');
      root.classList.add('speaking');
      if (!tap) {
        root.classList.remove('waiting');
        return Promise.resolve();
      }
      root.classList.add('waiting');
      document.body.classList.add('dimmed');
      return new Promise((resolve) => { onTap = resolve; });
    },
    hush() {
      root.classList.remove('speaking', 'waiting');
      onTap = null;
      document.body.classList.remove('dimmed');
    },
    // Stop at once (a script was cancelled): no figure, no words.
    clear() {
      this.hush();
      inside = false;
      root.classList.remove('in');
    },
  };
}
