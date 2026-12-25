// The photos of a place in its details window (22.12.2026, F46). One photo: only the photo.
// Two or three: they slide with a finger, with the arrows, or with the arrow keys.
// Texts go in with textContent only. Every photo has its credit in data/image-credits.json.
import { media } from './card.js';
import { t, isRtl } from './i18n.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const reduceMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function arrow(label, path) {
  const button = el('button', 'gallery__btn');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const line = document.createElementNS(SVG_NS, 'path');
  line.setAttribute('d', path);
  svg.append(line);
  button.append(svg);
  return button;
}

// files: from placePhotos(), so each one has a recorded source
export function gallery(place, files) {
  const box = el('div', files.length === 1 ? 'gallery gallery--one' : 'gallery');
  const track = el('div', 'gallery__track');
  const photos = files.map((file, i) => {
    const photo = media({ ...place, image_file: file }, { eager: i === 0, size: 'detail' });
    const img = photo.querySelector('img.card__img');
    if (img && files.length > 1) img.alt = t('{alt}, תמונה {n} מתוך {total}', { alt: img.alt, n: i + 1, total: files.length });
    return photo;
  });
  track.append(...photos);
  box.append(track);
  if (files.length === 1) return box;

  track.tabIndex = 0;
  track.setAttribute('role', 'region');
  track.setAttribute('aria-label', t('תמונות של {name}', { name: place.name }));
  // Next is to the left in Hebrew
  const prev = arrow(t('התמונה הקודמת'), isRtl ? 'm9 6 6 6-6 6' : 'm15 6-6 6 6 6');
  const next = arrow(t('התמונה הבאה'), isRtl ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6');
  const count = el('span', 'gallery__count', t('{at} מתוך {total}', { at: 1, total: files.length }));
  count.setAttribute('role', 'status');
  const bar = el('div', 'gallery__bar');
  bar.append(prev, count, next);
  box.append(bar);

  let at = 0;
  const show = i => {
    at = i;
    const text = t('{at} מתוך {total}', { at: i + 1, total: files.length });
    if (count.textContent !== text) count.textContent = text;
    // A button that turns off must not lose the keyboard focus
    const focused = document.activeElement;
    prev.disabled = i === 0;
    next.disabled = i === files.length - 1;
    if (focused === prev && prev.disabled) next.focus();
    if (focused === next && next.disabled) prev.focus();
  };
  const step = () => Math.abs(photos[1].getBoundingClientRect().left - photos[0].getBoundingClientRect().left);
  const go = i => {
    const to = Math.max(0, Math.min(i, files.length - 1));
    // scrollLeft is negative in a right to left row
    track.scrollTo({ left: (isRtl ? -to : to) * step(), behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  };
  prev.addEventListener('click', () => go(at - 1));
  next.addEventListener('click', () => go(at + 1));
  track.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(at + (e.key === 'ArrowLeft' ? 1 : -1));
  });
  let frame = 0;
  track.addEventListener('scroll', () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      const offset = Math.abs(track.scrollLeft);
      // At the end the last photo is on the screen, also when the row cannot move a full step
      const atEnd = offset >= track.scrollWidth - track.clientWidth - 2;
      show(atEnd ? files.length - 1 : Math.min(Math.round(offset / step()), files.length - 1));
    });
  }, { passive: true });
  show(0);
  return box;
}
