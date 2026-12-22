// Every window that slides up can also be closed by pulling it down with a finger (22.12.2026).
// X, a tap on the dark background and Esc keep working; each window handles those by itself.
const reduceMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };
const FLICK = 0.5; // px per ms: a quick flick closes the window even when it is short

// Close, or go back up? Pure, so a test can run it without a browser.
export function shouldClose({ distance, height, speed }) {
  return distance > height * 0.3 || (distance > 24 && speed > FLICK);
}

// Pulling closes the window only when nothing under the finger can still scroll up
function scrolledInside(target, dialog) {
  for (let node = target; node; node = node.parentElement) {
    if (node.scrollTop > 0) return true;
    if (node === dialog) return false;
  }
  return false;
}

export function enablePull(dialog) {
  let start = null;
  let distance = 0;
  let last = null;
  let speed = 0;

  const place = y => {
    dialog.style.transform = y ? `translateY(${y}px)` : '';
    dialog.style.setProperty('--pull', y ? String(Math.min(y / dialog.offsetHeight, 1)) : '0');
  };
  const reset = () => { start = null; distance = 0; speed = 0; dialog.classList.remove('is-pulled'); };

  dialog.addEventListener('touchstart', e => {
    reset();
    // Two fingers are a zoom. A text field keeps its own touch behaviour.
    if (e.touches.length !== 1 || e.target.closest('input, textarea')) return;
    if (scrolledInside(e.target, dialog)) return;
    const t = e.touches[0];
    start = { x: t.clientX, y: t.clientY, pulling: false };
    last = { y: t.clientY, time: e.timeStamp };
  }, { passive: true });

  // Not passive: once the pull starts, the page must not scroll with it
  dialog.addEventListener('touchmove', e => {
    if (!start) return;
    if (e.touches.length !== 1) { place(0); reset(); return; }
    const t = e.touches[0];
    const dy = t.clientY - start.y;
    if (!start.pulling) {
      // Up or sideways: this is a normal scroll, leave it to the browser
      if (dy <= 0 || Math.abs(t.clientX - start.x) > dy || !e.cancelable) { start = null; return; }
      start.pulling = true;
      dialog.classList.add('is-pulled');
    }
    e.preventDefault();
    distance = Math.max(dy, 0);
    const time = e.timeStamp - last.time;
    if (time > 0) speed = (t.clientY - last.y) / time;
    last = { y: t.clientY, time: e.timeStamp };
    place(distance);
  }, { passive: false });

  const end = e => {
    if (!start?.pulling) { start = null; return; }
    // The finger rested before it let go: not a flick
    if (e.timeStamp - last.time > 100) speed = 0;
    const from = distance;
    const close = e.type === 'touchend' && shouldClose({ distance, height: dialog.offsetHeight, speed });
    const faded = dialog.style.getPropertyValue('--pull');
    reset();
    place(0);
    if (reduceMotion.matches) { if (close) dialog.close(); return; }
    const to = close ? '100%' : '0';
    const move = dialog.animate(
      [{ transform: `translateY(${from}px)` }, { transform: `translateY(${to})` }],
      { duration: 180, easing: 'ease-out' });
    if (!close) return;
    // The dark background stays as light as it was, so it does not flash before the window is gone
    dialog.style.setProperty('--pull', faded);
    const done = () => { dialog.close(); dialog.style.setProperty('--pull', '0'); };
    move.finished.then(done, done);
  };
  dialog.addEventListener('touchend', end);
  dialog.addEventListener('touchcancel', end);
}

if (typeof document !== 'undefined') document.querySelectorAll('dialog.sheet').forEach(enablePull);
