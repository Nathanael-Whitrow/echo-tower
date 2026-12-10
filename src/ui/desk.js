// The writing desk: a rack of carved instruction stamps, the library shelf of
// named scrolls, and a fresh scroll of parchment at the bottom.
//
//   drag a stamp onto a sheet              → press that instruction there, exactly
//   drag a mark along a sheet              → reorder
//   drag a mark off the sheet (or onto
//     the stamp rack)                      → scrape it off
//   name the fresh sheet (once taught)     → it joins the shelf; a new sheet appears
//   drag a shelf scroll by its handle      → reorder the shelf, or (once taught) drop it
//                                            onto a sheet to tuck it in there
//
// During a performance every scroll involved is unrolled, the one being followed
// glows, and the tucked-in mark that sent the monks there shows as waiting.
//
// Pointer events throughout, so mouse, touch and pen behave the same.

import { DRAFT, trayStamps, allScrolls, newScrollId, wouldLoop } from '../program.js';

const DRAG_THRESHOLD = 6;
const EDGE_SCROLL = 70;
const MAX_NAME = 40;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initial = (name) => esc((name || '?').trim().charAt(0).toUpperCase() || '?');
const miniScroll = '<span class="mini-scroll" aria-hidden="true"></span>';

export function createDesk(root, trayRoot, { onChange, onPerform, onMessage, isReferenced, onStamp = () => {} }) {
  let level = null;
  let library = [];
  let draft = [];
  let disabled = false;
  const open = new Set(); // scrolls shown unrolled
  // A question asked in place on a scroll before something is thrown away:
  // null, { kind: 'clear' } or { kind: 'discard', id }.
  let asking = null;
  let performingOpen = new Set(); // unrolled just for the current performance
  let stack = []; // enter events of the performance, outermost first
  const marks = new Map(); // className -> ref
  let fresh = null; // { scroll, index } of the mark just written, for the ink animation
  let drag = null;

  const shelfShown = () => !!level?.naming;
  const visibleScrolls = () => (shelfShown() ? allScrolls(library, draft) : allScrolls([], draft));
  const byId = (id) => allScrolls(library, draft).find((s) => s.id === id);
  const isOpen = (id) => id === DRAFT || open.has(id) || performingOpen.has(id);
  const nameOf = (id) => (id === DRAFT ? 'Your scroll' : byId(id)?.name ?? 'a lost scroll');

  // ---------------------------------------------------------------- render

  function markHtml(mark, scrollId, index) {
    const cls = ['mark', mark.t];
    if (fresh && fresh.scroll === scrollId && fresh.index === index) cls.push('fresh');
    if (stack.slice(1).some((f) => f.ref.scroll === scrollId && f.ref.index === index)) cls.push('waiting');
    const attrs = `data-drag="mark" data-scroll="${scrollId}" data-index="${index}" tabindex="0"`;
    if (mark.t === 'move') {
      return `<span class="${cls.join(' ')}" ${attrs} aria-label="${mark.from} to ${mark.to}">${mark.from}<span class="arrow">→</span>${mark.to}</span>`;
    }
    const name = nameOf(mark.rite);
    return `<span class="${cls.join(' ')}" ${attrs} aria-label="the scroll ${esc(name)}">${miniScroll}${esc(name)}</span>`;
  }

  function scrollHtml(s) {
    const isDraft = s.id === DRAFT;
    const opened = isOpen(s.id);
    const cap = level.capacity;
    const over = cap && s.marks.length > cap;
    const active = stack.some((f) => f.rite === s.id);
    const now = stack.length && stack[stack.length - 1].rite === s.id;
    const cls = ['scroll', opened ? '' : 'rolled', isDraft ? 'draft' : '', over ? 'over' : '', active ? 'performing' : '', now ? 'now' : ''];

    let body = '';
    if (opened) {
      const inked = s.marks.map((mk, i) => markHtml(mk, s.id, i)).join('');
      const slots = cap ? '<span class="slot"></span>'.repeat(Math.max(0, cap - s.marks.length)) : '';
      const empty = s.marks.length || cap ? '' : '<span class="empty">Press stamps here</span>';
      // On the scroll being written, an empty outline after the last stamp
      // shows there's room for the next one.
      const next = isDraft && s.marks.length && !cap && !disabled ? '<span class="slot next" aria-hidden="true"><span>next stamp</span></span>' : '';
      body = `<div class="marks" data-marks="${s.id}">${inked}${slots}${next}${empty}</div>`;
      if (over) body += `<p class="scroll-note">Too long for today: ${s.marks.length} marks, and a scroll holds ${cap}.</p>`;
    }

    let head;
    if (isDraft) {
      const title = shelfShown()
        ? `<input class="scroll-name" data-name="${DRAFT}" maxlength="${MAX_NAME}" placeholder="${s.marks.length ? 'Name it to keep it…' : 'A fresh scroll'}" ${s.marks.length && !disabled ? '' : 'disabled'} aria-label="Name for this scroll">`
        : '<span class="scroll-title">Your scroll</span>';
      const clear = s.marks.length ? `<button class="clear link" data-clear ${disabled ? 'disabled' : ''}>Clear</button>` : '';
      head = `${shelfShown() ? '<span class="seal blank" aria-hidden="true"></span>' : ''}${title}${clear}`;
    } else {
      const handle = `<span class="handle" data-drag="scroll" data-scroll="${s.id}" title="Drag to move this scroll${level.references ? ', or onto another scroll to tuck it in' : ''}" aria-label="Move ${esc(s.name)}">⠿</span>`;
      const roll = `<button class="roll" data-roll="${s.id}" aria-expanded="${opened}" aria-label="${opened ? 'Roll up' : 'Unroll'} ${esc(s.name)}">${opened ? '▾' : '▸'}</button>`;
      const seal = `<span class="seal" aria-hidden="true">${initial(s.name)}</span>`;
      const name = `<input class="scroll-name" data-name="${s.id}" maxlength="${MAX_NAME}" value="${esc(s.name)}" ${disabled ? 'disabled' : ''} aria-label="Scroll name">`;
      // room for the name comes first, so only a problem is worth a note
      const count = opened || !over ? '' : `<span class="mark-count${over ? ' too-long' : ''}">${s.marks.length} mark${s.marks.length === 1 ? '' : 's'}${over ? ' · too long' : ''}</span>`;
      const discard = `<button class="discard" data-discard="${s.id}" ${disabled ? 'disabled' : ''} aria-label="Discard ${esc(s.name)}" title="Discard this scroll">✕</button>`;
      head = `${handle}${roll}${seal}${name}${count}${discard}`;
    }
    const perform = `<button class="perform" data-perform="${s.id}" ${disabled || !s.marks.length ? 'disabled' : ''}>Perform</button>`;
    return `
      <section class="${cls.filter(Boolean).join(' ')}" data-scroll="${s.id}">
        <header class="scroll-head">${head}${perform}</header>
        ${askHtml(s)}
        ${isDraft && shelfShown() ? '<p class="name-tip"><button class="link">Keep it on the shelf</button>, or press Perform to keep it and perform it.</p>' : ''}
        ${body}
      </section>`;
  }

  function askHtml(s) {
    if (!asking) return '';
    const isDraft = s.id === DRAFT;
    if (asking.kind === 'clear' && isDraft) {
      return `<div class="ask"><span>Scrape every mark off this scroll?</span><button class="secondary" data-ask="no">Keep it</button><button class="primary" data-ask="yes">Scrape it clean</button></div>`;
    }
    if (asking.kind === 'discard' && asking.id === s.id) {
      return `<div class="ask"><span>Throw “${esc(s.name)}” out of the library?</span><button class="secondary" data-ask="no">Keep it</button><button class="primary" data-ask="yes">Throw it out</button></div>`;
    }
    return '';
  }

  // The stamp rack: one column for each peg a stamp starts from, so a column
  // keeps its place as new stamps are handed out.
  function rackHtml() {
    const stamps = trayStamps(level).map((st, i) => ({ ...st, i }));
    const cols = ['A', 'B', 'C'].map((peg) => {
      const list = stamps.filter((st) => st.from === peg).sort((x, y) => x.to.localeCompare(y.to));
      if (!list.length) return '<div class="stamp-col"></div>';
      const buttons = list.map((st) => `<button class="stamp" data-drag="stamp" data-index="${st.i}" ${disabled ? 'disabled' : ''} aria-label="Stamp ${st.from} to ${st.to}">${st.from}<span class="arrow">→</span>${st.to}</button>`).join('');
      return `<div class="stamp-col"><p class="col-label">from ${peg}</p>${buttons}</div>`;
    });
    return `<div class="stamp-rack">${cols.join('')}</div>`;
  }

  function render() {
    if (!level) return;
    const list = visibleScrolls();
    const shelf = list.filter((s) => s.id !== DRAFT);
    let html = '';
    if (shelf.length) html += `<h3 class="shelf-label">The library</h3><div class="shelf" data-shelf>${shelf.map(scrollHtml).join('')}</div>`;
    if (shelf.length) html += '<h3 class="shelf-label">A fresh scroll</h3>';
    html += scrollHtml(list[list.length - 1]);
    root.innerHTML = html;
    root.classList.toggle('disabled', disabled);
    // A gentle glow on the next step, in a lesson that brings a new tool.
    root.classList.toggle('coach-keep', level.coach === 'keep' && draft.length >= 3 && !disabled);
    root.classList.toggle('coach-tuck', level.coach === 'tuck' && !disabled && !draft.some((mk) => mk.t === 'call'));
    trayRoot.innerHTML = rackHtml();
    for (const [cls, ref] of marks) applyMark(cls, ref);
    fresh = null;
  }

  function applyMark(cls, ref) {
    const node = root.querySelector(`.mark[data-scroll="${CSS.escape(ref.scroll)}"][data-index="${ref.index}"]`);
    if (node) {
      node.classList.add(cls);
      if (cls === 'error') node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function changed() {
    render();
    onChange();
  }

  // ---------------------------------------------------------------- drag & drop

  function newMarkFor(source) {
    if (source.kind === 'stamp') return { ...trayStamps(level)[source.index] };
    if (source.kind === 'scroll') return { t: 'call', rite: source.scroll };
    return byId(source.scroll).marks[source.index];
  }

  // Can the dragged thing be written onto sheet `id`? true, or a reason.
  function acceptance(id) {
    if (!isOpen(id)) return 'rolled';
    const mark = newMarkFor(drag.source);
    if (mark.t === 'call') {
      if (!level.references) return 'no-tuck';
      if (wouldLoop(library, draft, mark.rite, id)) return mark.rite === id ? 'self' : 'loop';
    }
    const sameScroll = drag.source.kind === 'mark' && drag.source.scroll === id;
    if (level.capacity && !sameScroll && byId(id).marks.length >= level.capacity) return 'full';
    return true;
  }

  function writeTarget(scrollEl, x, y) {
    const id = scrollEl.dataset.scroll;
    const ok = acceptance(id);
    if (ok !== true) return { reject: ok, scroll: id };
    const container = scrollEl.querySelector('.marks');
    const inked = [...container.querySelectorAll('.mark:not(.drag-source)')];
    let index = inked.length;
    for (let i = 0; i < inked.length; i++) {
      const r = inked[i].getBoundingClientRect();
      if (y < r.top || (y <= r.bottom && x < r.left + r.width / 2)) { index = i; break; }
    }
    return { kind: 'write', scroll: id, index, container, inked };
  }

  // Where on the shelf would a dragged scroll go? Index among the other scrolls.
  function shelfTarget(y) {
    const others = [...root.querySelectorAll('[data-shelf] > .scroll')].filter((el) => el.dataset.scroll !== drag.source.scroll);
    let index = others.length;
    for (let i = 0; i < others.length; i++) {
      const r = others[i].getBoundingClientRect();
      if (y < r.top + r.height / 2) { index = i; break; }
    }
    return { kind: 'shelf', index, others };
  }

  function dropTargetAt(x, y) {
    const src = drag.source.kind;
    const hit = document.elementFromPoint(x, y);
    const onTray = !hit || hit.closest('.tray');
    if (src === 'scroll') {
      const marksEl = hit?.closest('.marks');
      if (marksEl && level.references) {
        const scrollEl = marksEl.closest('.scroll[data-scroll]');
        if (scrollEl.dataset.scroll === drag.source.scroll) return { reject: 'self', scroll: drag.source.scroll };
        return writeTarget(scrollEl, x, y);
      }
      if (hit?.closest('[data-shelf]')) return shelfTarget(y);
      const shelf = root.querySelector('[data-shelf]');
      const r = shelf?.getBoundingClientRect();
      if (r && y >= r.top - 30 && y <= r.bottom + 30 && x >= r.left - 40 && x <= r.right + 40) return shelfTarget(y);
      return null;
    }
    if (onTray) return src === 'mark' ? 'remove' : null;
    const scrollEl = hit.closest('.scroll[data-scroll]');
    if (!scrollEl) return src === 'mark' ? 'remove' : null;
    return writeTarget(scrollEl, x, y);
  }

  function ensureCaret(cls) {
    if (!drag.caret || drag.caret.className !== cls) {
      drag.caret?.remove();
      drag.caret = document.createElement(cls === 'shelf-caret' ? 'div' : 'span');
      drag.caret.className = cls;
    }
    return drag.caret;
  }

  function showCaret(target) {
    if (target.kind === 'write') {
      const caret = ensureCaret('drop-caret');
      const before = target.inked[target.index] || target.container.querySelector('.slot, .empty') || null;
      if (caret.parentNode !== target.container || caret.nextSibling !== before) target.container.insertBefore(caret, before);
    } else {
      const caret = ensureCaret('shelf-caret');
      const shelf = root.querySelector('[data-shelf]');
      const before = target.others[target.index] || null;
      if (caret.parentNode !== shelf || caret.nextSibling !== before) shelf.insertBefore(caret, before);
    }
  }

  function makeGhost() {
    const { source, el } = drag;
    let ghost;
    if (source.kind === 'scroll') {
      ghost = document.createElement('span');
      ghost.className = 'scroll-ghost';
      ghost.innerHTML = `${miniScroll}${esc(nameOf(source.scroll))}`;
    } else {
      ghost = el.cloneNode(true);
      ghost.classList.remove('current', 'error', 'fresh', 'waiting');
      ghost.removeAttribute('data-drag');
      ghost.removeAttribute('disabled');
    }
    ghost.classList.add('drag-ghost');
    document.body.appendChild(ghost);
    const rect = ghost.getBoundingClientRect();
    drag.offsetX = rect.width / 2;
    drag.offsetY = rect.height / 2;
    return ghost;
  }

  function startDrag(e) {
    drag.started = true;
    drag.ghost = makeGhost();
    if (drag.source.kind === 'mark') drag.el.classList.add('drag-source');
    if (drag.source.kind === 'scroll') drag.el.closest('.scroll').classList.add('lifted');
    document.body.classList.add('dragging');
    moveDrag(e);
  }

  function moveDrag(e) {
    const { ghost } = drag;
    ghost.style.transform = `translate(${e.clientX - drag.offsetX}px, ${e.clientY - drag.offsetY}px)`;
    const target = dropTargetAt(e.clientX, e.clientY);
    drag.target = target;
    const ok = target && typeof target === 'object' && !target.reject;
    ghost.classList.toggle('inked', ok && target.kind === 'write');
    ghost.classList.toggle('will-remove', target === 'remove');
    ghost.classList.toggle('will-reject', !!target?.reject);
    if (ok) showCaret(target);
    else drag.caret?.remove();
    const box = root.getBoundingClientRect();
    if (e.clientX >= box.left && e.clientX <= box.right) {
      if (e.clientY < box.top + EDGE_SCROLL) root.scrollBy(0, -12);
      else if (e.clientY > box.bottom - EDGE_SCROLL) root.scrollBy(0, 12);
    }
  }

  const REJECTIONS = {
    full: () => `That scroll is full: it only holds ${level.capacity} marks.`,
    rolled: () => 'Unroll that scroll first to write on it.',
    self: () => 'A scroll can’t be tucked into itself.',
    loop: (t) => `“${nameOf(t.scroll)}” is already used inside that scroll, so it can’t go in there too.`,
    'no-tuck': () => '',
  };

  function endDrag(commit) {
    const d = drag;
    drag = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    if (!d.started) return;
    d.ghost.remove();
    d.caret?.remove();
    d.el.classList.remove('drag-source');
    d.el.closest('.scroll')?.classList.remove('lifted');
    document.body.classList.remove('dragging');
    if (!commit) return;
    const t = d.target;
    if (t?.kind === 'write') {
      const mark = newMarkFor(d.source);
      if (d.source.kind === 'mark') byId(d.source.scroll).marks.splice(d.source.index, 1);
      byId(t.scroll).marks.splice(t.index, 0, mark);
      fresh = { scroll: t.scroll, index: t.index };
      changed();
      if (d.source.kind === 'stamp') onStamp();
    } else if (t?.kind === 'shelf') {
      const from = library.findIndex((s) => s.id === d.source.scroll);
      const [moved] = library.splice(from, 1);
      library.splice(t.index, 0, moved);
      changed();
    } else if (t === 'remove') {
      byId(d.source.scroll).marks.splice(d.source.index, 1);
      changed();
    } else if (t?.reject) {
      const text = REJECTIONS[t.reject]?.(t);
      if (text) onMessage(text);
    }
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    if (!drag.started) {
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < DRAG_THRESHOLD) return;
      startDrag(e);
      return;
    }
    e.preventDefault();
    moveDrag(e);
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const tap = !drag.started;
    const source = drag.source;
    endDrag(true);
    if (tap && source.kind === 'stamp') writeAtEnd(source);
  }

  function onCancel() {
    if (drag) endDrag(false);
  }

  // Tapping a stamp presses it at the end of the fresh sheet (a fallback for
  // people who don't drag, and for keyboards).
  function writeAtEnd(source) {
    if (level.capacity && draft.length >= level.capacity) {
      onMessage(`This scroll is full: it only holds ${level.capacity} marks.`);
      return;
    }
    draft.push(newMarkFor(source));
    fresh = { scroll: DRAFT, index: draft.length - 1 };
    changed();
    onStamp();
  }

  function onPointerDown(e) {
    if (disabled || drag || e.button > 0) return;
    const el = e.target.closest('[data-drag]');
    if (!el || el.disabled) return;
    e.preventDefault();
    const kind = el.dataset.drag;
    const source = kind === 'stamp'
      ? { kind, index: Number(el.dataset.index) }
      : kind === 'scroll'
        ? { kind, scroll: el.dataset.scroll }
        : { kind, scroll: el.dataset.scroll, index: Number(el.dataset.index) };
    drag = { source, el, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, started: false };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  }

  root.addEventListener('pointerdown', onPointerDown);
  // Pressing Perform while typing a name keeps the name, then performs the
  // newly named scroll (rather than letting the blur swallow the click).
  root.addEventListener('pointerdown', (e) => {
    const button = e.target.closest('[data-perform]');
    const input = document.activeElement?.closest?.('[data-name]');
    if (!button || button.disabled || !input || !root.contains(input)) return;
    e.preventDefault();
    e.stopPropagation();
    const id = button.dataset.perform;
    const named = input.value.trim() ? nameScroll(input.dataset.name, input.value) : null;
    root.classList.remove('naming');
    const target = id === input.dataset.name && named ? named.id : id;
    if (byId(target)?.marks.length) onPerform(target);
  }, true);
  // While a sheet is being named, everything else steps back.
  root.addEventListener('focusin', (e) => { if (e.target.matches('[data-name="draft"]')) root.classList.add('naming'); });
  root.addEventListener('focusout', (e) => { if (e.target.matches('[data-name="draft"]')) root.classList.remove('naming'); });
  trayRoot.addEventListener('pointerdown', onPointerDown);
  trayRoot.addEventListener('click', (e) => {
    if (e.detail !== 0 || disabled) return; // keyboard only; pointer taps are handled above
    const el = e.target.closest('[data-drag="stamp"]');
    if (el) writeAtEnd({ kind: 'stamp', index: Number(el.dataset.index) });
  });

  // ---------------------------------------------------------------- naming, rolling, performing, discarding

  function nameScroll(id, raw) {
    const name = raw.trim().slice(0, MAX_NAME);
    if (id === DRAFT) {
      if (!name || !draft.length || !level.naming) return null;
      const s = { id: newScrollId(), name, marks: draft.splice(0, draft.length) };
      library.push(s);
      changed();
      return s;
    }
    const s = byId(id);
    if (s && name) s.name = name;
    changed();
    return s;
  }

  root.addEventListener('change', (e) => {
    const input = e.target.closest('[data-name]');
    if (input) nameScroll(input.dataset.name, input.value);
  });

  root.addEventListener('keydown', (e) => {
    const input = e.target.closest('[data-name]');
    if (input && e.key === 'Enter') { input.blur(); return; }
    if (disabled || (e.key !== 'Delete' && e.key !== 'Backspace')) return;
    const el = e.target.closest('.mark[data-drag]');
    if (!el) return;
    byId(el.dataset.scroll).marks.splice(Number(el.dataset.index), 1);
    changed();
  });

  root.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.ask) {
      const q = asking;
      asking = null;
      if (button.dataset.ask === 'yes' && q?.kind === 'clear') draft.splice(0, draft.length);
      if (button.dataset.ask === 'yes' && q?.kind === 'discard') {
        const s = byId(q.id);
        if (s) { library.splice(library.indexOf(s), 1); open.delete(q.id); }
      }
      changed();
    } else if (button.dataset.roll) {
      const id = button.dataset.roll;
      if (open.has(id)) open.delete(id); else open.add(id);
      render();
    } else if (button.dataset.perform) {
      onPerform(button.dataset.perform);
    } else if (button.hasAttribute('data-clear')) {
      if (draft.length > 2) { asking = { kind: 'clear' }; render(); return; }
      draft.splice(0, draft.length);
      changed();
    } else if (button.dataset.discard) {
      const id = button.dataset.discard;
      const s = byId(id);
      if (isReferenced(id)) {
        onMessage(`“${s.name}” is tucked into another scroll. Take it out of there first, then it can be discarded.`);
        return;
      }
      asking = { kind: 'discard', id };
      render();
    }
  });

  return {
    load(newLevel, newLibrary, newDraft) {
      level = newLevel;
      library = newLibrary;
      draft = newDraft;
      open.clear();
      asking = null;
      marks.clear();
      stack = [];
      performingOpen = new Set();
      render();
    },
    setDisabled(value) {
      disabled = value;
      if (drag) endDrag(false);
      render();
    },
    // A performance is starting (with the scrolls it will use) or has ended (null).
    setPerforming(ids) {
      performingOpen = new Set(ids || []);
      stack = [];
      render();
    },
    showStack(frames) {
      stack = frames;
      render();
    },
    mark(cls, ref) {
      const prev = marks.get(cls);
      if (prev && ref && prev.scroll === ref.scroll && prev.index === ref.index) return;
      if (!prev && !ref) return;
      root.querySelectorAll(`.mark.${cls}`).forEach((n) => n.classList.remove(cls));
      if (!ref) { marks.delete(cls); return; }
      marks.set(cls, ref);
      if (cls === 'error' && !isOpen(ref.scroll)) { open.add(ref.scroll); render(); return; }
      applyMark(cls, ref);
    },
    clearMarks() {
      for (const cls of marks.keys()) root.querySelectorAll(`.mark.${cls}`).forEach((n) => n.classList.remove(cls));
      marks.clear();
    },
    nameOf,
  };
}
