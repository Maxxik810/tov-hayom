// Favorites (22.12.2026, F41): kept only in this browser, and only after the visitor said yes.
// Rules: "מועדפים בהסכמה" in product-10-definitions.md. The list is never sent to a server, to AI or to n8n.
// The key exists only after the yes, so the key itself is the consent. Deleting everything deletes the consent too.
import { t } from './i18n.js';
export const KEY = 'tov-hayom-favorites';

// The stored text -> a clean list of ids, or null when there was no yes. Pure, so tests run it without a browser.
export function readList(raw) {
  if (raw === null || raw === undefined) return null;
  try {
    const ids = JSON.parse(raw)?.ids;
    return Array.isArray(ids) ? [...new Set(ids.filter(id => typeof id === 'string'))] : [];
  } catch {
    return []; // damaged text: the yes was given, the list starts again
  }
}

// Reading may throw too, when the browser blocks storage
function load() {
  try { return readList(localStorage.getItem(KEY)); } catch { return null; }
}
let ids = load();

function store(next) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ids: next }));
  } catch {
    return false;
  }
  ids = next;
  changed();
  return true;
}

export const isFavorite = id => (ids ?? []).includes(id);
export const anyFavorite = () => (ids ?? []).length > 0;

function changed() {
  for (const button of document.querySelectorAll('.heart')) button.setAttribute('aria-pressed', String(isFavorite(button.dataset.favId)));
  document.dispatchEvent(new CustomEvent('favorites-changed'));
}

export function clearFavorites() {
  try { localStorage.removeItem(KEY); } catch { /* nothing was stored */ }
  ids = null;
  changed();
}

const SVG_NS = 'http://www.w3.org/2000/svg';
export function heartIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z');
  svg.append(path);
  return svg;
}

// The heart on a photo. Full or empty is the shape; a screen reader hears "pressed" or "not pressed".
export function heartButton(place) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'heart';
  button.dataset.favId = place.id;
  button.setAttribute('aria-label', t('שמירה במועדפים: {name}', { name: place.name }));
  button.setAttribute('aria-pressed', String(isFavorite(place.id)));
  button.append(heartIcon());
  button.addEventListener('click', () => {
    if (ids === null) { ask(place.id, button); return; }
    if (!store(isFavorite(place.id) ? ids.filter(id => id !== place.id) : [...ids, place.id])) blocked(button);
  });
  return button;
}

// ---------- The question on the first press ----------
let pending = null;
const askBox = () => document.getElementById('fav-ask');

function open(from, state) {
  const box = askBox();
  box.dataset.state = state;
  pending = { ...pending, from };
  const title = box.querySelector(state === 'blocked' ? '.fav-blocked h2' : '.fav-question h2');
  box.setAttribute('aria-labelledby', title.id);
  if (!box.open) box.showModal();
  title.focus();
}
function ask(id, from) {
  pending = { id };
  open(from, 'question');
}
const blocked = from => open(from, 'blocked');

function setup() {
  const box = askBox();
  // The rule says "בטלפון הזה". On a computer that would be wrong.
  if (!matchMedia('(pointer: coarse)').matches) box.querySelector('#fav-ask-title').textContent = t('לשמור מועדפים במחשב הזה?');
  box.querySelector('[data-fav-yes]').addEventListener('click', () => {
    if (store([pending.id])) box.close();
    else blocked(pending.from);
  });
  for (const button of box.querySelectorAll('[data-fav-close]')) button.addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => {
    const from = pending?.from;
    pending = null;
    if (from && document.contains(from)) from.focus();
  });
  // Another tab of the site changed the list
  window.addEventListener('storage', e => {
    if (e.key !== KEY && e.key !== null) return;
    ids = load();
    changed();
  });
}
if (typeof document !== 'undefined' && askBox()) setup();
