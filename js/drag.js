// The chat button can be moved with a finger or a mouse (24.12.2026, Max).
// The place lives in this page only: nothing is saved and nothing is sent. A reload puts the button back.
const START = 8;  // px: less than this is a tap
const EDGE = 8;   // px: the smallest gap from the edge of the screen

// Where the button may stand: inside the screen, below the header. Pure, so a test can run it without a browser.
export function keepInside({ left, top }, { width, height, screenWidth, screenHeight, topLimit = 0 }) {
  const fit = (v, min, max) => Math.min(Math.max(v, min), Math.max(min, max));
  return {
    left: Math.round(fit(left, EDGE, screenWidth - width - EDGE)),
    top: Math.round(fit(top, topLimit + EDGE, screenHeight - height - EDGE))
  };
}

export function enableDrag(button, header) {
  let start = null;
  let moved = false;
  let place = null;

  const put = want => {
    const { width, height } = button.getBoundingClientRect();
    const topLimit = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
    place = keepInside(want, { width, height, topLimit, screenWidth: document.documentElement.clientWidth, screenHeight: innerHeight });
    Object.assign(button.style, { left: `${place.left}px`, top: `${place.top}px`, right: 'auto', bottom: 'auto' });
  };

  button.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    const r = button.getBoundingClientRect();
    start = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top };
    moved = false;
    // From here on every move belongs to the button, also a quick one that leaves it
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove', e => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!moved) {
      if (Math.hypot(dx, dy) < START) return;
      moved = true;
      button.classList.add('is-dragging');
    }
    put({ left: start.left + dx, top: start.top + dy });
  });
  const end = () => { start = null; button.classList.remove('is-dragging'); };
  button.addEventListener('pointerup', end);
  button.addEventListener('pointercancel', end);
  button.addEventListener('lostpointercapture', end);

  // The click that ends a move must not open the chat. A keyboard press (detail 0) always opens it.
  button.addEventListener('click', e => {
    if (!moved || e.detail === 0) return;
    moved = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  // The screen turned or the browser bar moved: the button stays on the screen
  addEventListener('resize', () => { if (place && !start) put(place); });
}
