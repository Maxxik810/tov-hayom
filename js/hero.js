// The new home (28.12.2026, stage 1 of the new look, DESIGN.md "המראה החדש").
// Today's card of every region as a full-screen photo. Swipe sideways, or tap a region chip, to move
// between the regions. The choice is the same display preference as the "איפה מטיילים?" window.
// Every text from the data goes in with textContent only.
import { t } from './i18n.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- Pure ----------
// The slide index a scroll position lands on. RTL and LTR both: scrollLeft is negative in RTL.
export const slideAt = (scrollLeft, width, count) =>
  width > 0 ? Math.min(count - 1, Math.max(0, Math.round(Math.abs(scrollLeft) / width))) : 0;

// ---------- Screen ----------
// regions: [{ id, label }] in site order. slideFor(id) builds the slide content of a region.
// onPick(id) is called when the person moves to another region (swipe, chip, or arrow keys).
export function renderHero({ regions, active, slideFor, onPick }) {
  const box = el('section', 'hero');
  box.setAttribute('aria-roledescription', t('קרוסלה'));
  box.setAttribute('aria-label', t('טיול היום לפי אזור'));

  const chips = el('div', 'hero__regions');
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', t('אזור'));
  const track = el('div', 'hero__track');
  const hint = el('p', 'hero__hint', t('החליקו הצידה לאזור אחר'));
  hint.setAttribute('aria-hidden', 'true');

  const slides = regions.map((r, i) => {
    const slide = el('div', 'hero__slide');
    slide.dataset.region = r.id;
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', t('שקופית'));
    slide.setAttribute('aria-label', t('{region}, {n} מתוך {all}', { region: r.label, n: i + 1, all: regions.length }));
    slide.append(slideFor(r.id));
    return slide;
  });
  const buttons = regions.map(r => {
    const b = el('button', 'hero__chip', r.label);
    b.type = 'button';
    b.dataset.region = r.id;
    return b;
  });
  chips.append(...buttons);
  track.append(...slides);
  // Chips first: they sit at the top on screen, so the keyboard reaches them before the card (accessibility).
  box.append(chips, hint, track);

  let current = Math.max(0, regions.findIndex(r => r.id === active));
  // Only the slide on the screen can be reached with the keyboard and the screen reader
  const mark = () => {
    slides.forEach((s, i) => { s.inert = i !== current; });
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === current)));
    buttons[current]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const sign = () => (getComputedStyle(track).direction === 'rtl' ? -1 : 1);
  const go = (i, smooth = true) => {
    track.scrollTo({ left: sign() * i * track.clientWidth, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  };
  const settle = i => {
    if (i === current) return;
    current = i;
    mark();
    onPick(regions[i].id);
  };

  buttons.forEach((b, i) => b.addEventListener('click', () => { go(i); settle(i); }));
  // The scroll ends: the slide that is now on the screen is the region. A short wait, not a timer loop.
  let wait = 0;
  track.addEventListener('scroll', () => {
    clearTimeout(wait);
    wait = setTimeout(() => settle(slideAt(track.scrollLeft, track.clientWidth, slides.length)), 120);
  }, { passive: true });
  // Arrow keys on the chips move one region, in the reading direction
  chips.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const step = (e.key === 'ArrowLeft' ? 1 : -1) * (sign() === -1 ? 1 : -1);
    const i = Math.min(slides.length - 1, Math.max(0, current + step));
    e.preventDefault();
    go(i); settle(i); buttons[i].focus();
  });

  mark();
  // Drawn first, then moved to the region without animation
  requestAnimationFrame(() => go(current, false));
  return {
    box,
    show(id) { const i = regions.findIndex(r => r.id === id); if (i >= 0 && i !== current) { current = i; mark(); go(i, false); } }
  };
}
