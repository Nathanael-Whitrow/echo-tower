// The procession of Echoes: every scroll currently being performed, innermost on top.

const SHOW = 7;

export function createProcession(root, labelOf) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return {
    render(stack) {
      if (!stack.length) {
        root.hidden = true;
        root.innerHTML = '';
        return;
      }
      root.hidden = false;
      const frames = stack.slice().reverse();
      const shown = frames.slice(0, SHOW);
      const hidden = frames.length - shown.length;
      const items = shown.map((f, i) => `<li class="${i === 0 ? 'now' : ''}" style="--depth:${i}">${esc(labelOf(f))}</li>`);
      if (hidden > 0) items.push(`<li class="more">… ${hidden} more waiting</li>`);
      root.innerHTML = `<h4>Echoes at work</h4><ol>${items.join('')}</ol>`;
    },
  };
}
