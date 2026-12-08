// Custom cursor: a 6px dot that follows the mouse exactly and a 36px ring that trails it.
// Fine pointer + motion allowed only. Keyboard use, touch and form fields get the system cursor.
export function startCursor() {
  const root = document.documentElement;
  const dot = document.createElement('div');
  const ring = document.createElement('div');
  dot.className = 'cursor-dot';
  ring.className = 'cursor-ring';
  ring.innerHTML = '<span class="cursor-ring-inner"></span>';
  dot.setAttribute('aria-hidden', 'true');
  ring.setAttribute('aria-hidden', 'true');
  document.body.append(ring, dot);
  root.classList.add('has-cursor'); // hides the system cursor (see global.css)

  const pos = { x: -100, y: -100 };
  const ringPos = { x: -100, y: -100 };
  let visible = false;
  let raf = 0;

  const setMode = (mode: '' | 'link' | 'native') => {
    ring.dataset.mode = mode;
    dot.dataset.mode = mode;
  };

  const show = (on: boolean) => {
    visible = on;
    root.classList.toggle('cursor-on', on);
  };

  const loop = () => {
    ringPos.x += (pos.x - ringPos.x) * 0.15;
    ringPos.y += (pos.y - ringPos.y) * 0.15;
    dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;
    raf = requestAnimationFrame(loop);
  };

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pos.x = e.clientX; pos.y = e.clientY;
    if (!visible) { ringPos.x = pos.x; ringPos.y = pos.y; show(true); }
  }, { passive: true });

  // What is under the pointer decides the cursor style.
  addEventListener('pointerover', (e) => {
    const t = e.target as Element;
    if (t.closest('input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, select, [contenteditable="true"]')) setMode('native');
    else if (t.closest('a, button, [role="button"], label, summary, .project')) setMode('link');
    else setMode('');
  }, { passive: true });

  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') ring.classList.add('is-down'); }, { passive: true });
  addEventListener('pointerup', () => ring.classList.remove('is-down'), { passive: true });

  // Leaving the window hides it; keyboard use hands back the system cursor.
  root.addEventListener('mouseleave', () => show(false));
  addEventListener('blur', () => show(false));
  addEventListener('keydown', (e) => { if (e.key === 'Tab') show(false); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(loop);
  });

  raf = requestAnimationFrame(loop);
}
