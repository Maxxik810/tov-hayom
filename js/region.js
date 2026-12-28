// "איפה מטיילים?" (23.12.2026, Milestone 14, direction א chosen by Max).
// A window on the first visit, then a small button next to the logo. The choice is a display preference:
// only the id of the region, only in this browser. It is not sent to the server.
import { sortByDistance } from './near.js';
import { t, lang } from './i18n.js';

export const REGION_KEY = 'tov-hayom-region';
export const ALL = 'all';
// The new home (28.12.2026): a swipe on today's photo chooses the region like the window does
let chooseFn = null;
export const pickRegion = id => chooseFn?.(id);
// Shown behind the window until a region is chosen: the first region of the site
const DEFAULT = 'south';
const NEAR_FAIL = t('לא קיבלנו מיקום. אפשר לבחור אזור מהרשימה.');

// ---------- Pure ----------
// The saved value, only when it is still a region that we show
export const validRegion = (value, ids) => (value === ALL || ids.includes(value) ? value : null);

// The region of the nearest place to visit
export function regionByLocation(places, origin, regionOf) {
  const { list, km } = sortByDistance(places.filter(p => p.category !== 'food'), origin);
  return list.length > 0 && km.has(list[0].id) ? regionOf(list[0]) : null;
}

// "כל הארץ": one of today's cards, another region each day
export function cardFor(cards, region, date) {
  if (region !== ALL) return cards[region] ?? null;
  const ids = Object.keys(cards).filter(id => cards[id]);
  if (ids.length === 0) return null;
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
  return cards[ids[day % ids.length]];
}

// ---------- Screen ----------
function read() {
  try { return localStorage.getItem(REGION_KEY); } catch { return null; }
}
function write(value) {
  try { localStorage.setItem(REGION_KEY, value); } catch { /* blocked: the choice holds until the page closes */ }
}

// regions: the live ones, [{ id, label, in_label }]. onChange(region) draws the screen again.
export function setupRegion({ regions, places, regionOf, onChange }) {
  const ids = regions.map(r => r.id);
  const box = document.getElementById('region-ask');
  const button = document.getElementById('region-btn');
  // One region: nothing to choose, and the header stays as it was
  if (ids.length < 2) return ids[0] ?? ALL;

  const status = box.querySelector('.region-status');
  const list = box.querySelector('.region-list');
  let current = validRegion(read(), ids);
  const fallback = ids.includes(DEFAULT) ? DEFAULT : ids[0];

  const labelOf = id => (id === ALL ? t('בכל הארץ') : regions.find(r => r.id === id).in_label);
  const mark = () => {
    const where = labelOf(current ?? fallback);
    // The button is narrow, so a long name has a short form there. On a very narrow phone the verb is hidden too (CSS).
    const shown = regions.find(r => r.id === (current ?? fallback))?.short ?? where;
    // English (28.12.2026): "in the South" does not fit the button, so it shows the bare name, "South"
    const bare = (current ?? fallback) === ALL ? t('כל הארץ') : shown.replace(/^in (the )?/, '').replace(/^./, c => c.toUpperCase());
    const onButton = lang === 'en' ? bare : shown;
    button.querySelector('.region-btn__text').textContent = onButton;
    // The spoken name repeats the visible words first (accessibility: label in name).
    button.setAttribute('aria-label', t('מטיילים {where}. שינוי אזור', { where: onButton }));
    for (const b of list.querySelectorAll('[data-region]')) b.setAttribute('aria-pressed', String(b.dataset.region === current));
  };
  const choose = id => { current = id; write(id); mark(); if (box.open) box.close(); onChange(id); };
  chooseFn = choose;

  list.replaceChildren(...[...regions, { id: ALL, label: t('כל הארץ') }].map(r => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'region-option';
    b.dataset.region = r.id;
    b.textContent = r.label;
    b.addEventListener('click', () => choose(r.id));
    return b;
  }));

  const near = box.querySelector('[data-region-near]');
  near.addEventListener('click', () => {
    if (!('geolocation' in navigator)) { status.textContent = NEAR_FAIL; return; }
    near.disabled = true;
    status.textContent = t('מחפשים את המיקום שלכם. זה לוקח כמה שניות.');
    navigator.geolocation.getCurrentPosition(pos => {
      near.disabled = false;
      status.textContent = '';
      const id = validRegion(regionByLocation(places, { lat: pos.coords.latitude, lng: pos.coords.longitude }, regionOf), ids);
      if (id) choose(id); else status.textContent = NEAR_FAIL;
    }, () => { near.disabled = false; status.textContent = NEAR_FAIL; }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 900000 });
  });

  const open = () => { status.textContent = ''; mark(); box.showModal(); box.querySelector('h2').focus(); };
  button.addEventListener('click', open);
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => button.focus());
  button.hidden = false;
  document.querySelector('.topbar').classList.add('topbar--region');
  mark();
  // Closed without a choice: the south is shown, and the window comes back on the next visit
  if (!current) open();
  return current ?? fallback;
}
