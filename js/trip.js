// "הטיול שלי" (28.12.2026, F56, DESIGN.md "המראה החדש" screen 4): the stops as a level map.
// A drawn road, numbered photo circles, and the region flag at the end. A tap on a stop opens its choices:
// details, one stop earlier, swap with a near verified place, or out of the trip. Text goes in with textContent only.
import { t } from './i18n.js';
import { getTrip, removeFromTrip, moveEarlier, replaceStop, clearMine } from './mine.js';
// Loaded when used, so the tests can import the pure parts without a page
const openDetails = (...a) => import('./details.js').then(m => m.openDetails(...a));
import { imageSrcset } from './card.js';
import { imageCredit } from './lists.js';
import { distanceKm } from './near.js';

// Between two stops, not from the visitor, so not the "ממך" text of near.js
const kmText = km => (km < 1 ? t('פחות מק"מ') : t('כ-{km} ק"מ', { km: Math.round(km) }));

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- Pure ----------
const point = p => (Number.isFinite(p?.lat) && Number.isFinite(p?.lng) ? { lat: p.lat, lng: p.lng } : null);
// Up to 3 verified places to visit near a stop that are not in the trip yet, nearest first
export function nearAlternatives(stop, places, trip, max = 3) {
  const at = point(stop);
  if (!at) return [];
  return places
    .filter(p => p.id !== stop.id && !trip.includes(p.id) && p.category !== 'food' && p.verification_level === 'verified' && point(p))
    .map(p => ({ place: p, km: distanceKm(at, point(p)) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, max);
}

// ---------- Screen ----------
const box = typeof document !== 'undefined' ? document.getElementById('trip-screen') : null;
const stopBox = typeof document !== 'undefined' ? document.getElementById('trip-stop') : null;
let byId = new Map();
let toPick = () => {};

export function setTripPlaces(map, goPick) {
  byId = map;
  toPick = goPick;
  if (box && !box.hidden) renderTrip();
}

function circle(place) {
  const c = el('span', 'route__pic');
  c.setAttribute('aria-hidden', 'true');
  if (imageCredit(place.image_file)) {
    const img = el('img');
    img.alt = '';
    img.loading = 'lazy';
    img.sizes = '96px';
    img.srcset = imageSrcset(place.image_file);
    img.src = `img/places/${place.image_file}`;
    c.append(img);
  }
  return c;
}

export function renderTrip() {
  const trip = getTrip().map(id => byId.get(id)).filter(Boolean);
  const head = el('div', 'trip__head');
  const title = el('h2', 'trip__title', t('הטיול שלי'));
  title.tabIndex = -1;
  head.append(title);
  if (!trip.length) {
    const empty = el('div', 'trip__empty');
    const go = el('button', 'btn btn--primary', t('לבחור מקומות'));
    go.type = 'button';
    go.addEventListener('click', () => toPick());
    empty.append(el('p', '', t('עוד אין תחנות. בוחרים מקומות בחפיסה, או לוחצים "+ לטיול שלי" בפרטי מקום.')), go);
    box.replaceChildren(head, empty);
    return;
  }
  head.append(el('p', 'trip__sub', t('{n} תחנות · לוחצים על תחנה כדי לשנות', { n: trip.length })));
  const list = el('ol', 'route');
  trip.forEach((p, i) => {
    const li = el('li', 'route__stop');
    const b = el('button', 'route__btn');
    b.type = 'button';
    b.dataset.id = p.id;
    b.setAttribute('aria-haspopup', 'dialog');
    const num = el('span', 'route__num', String(i + 1));
    num.setAttribute('aria-hidden', 'true');
    const text = el('span', 'route__text');
    // The spoken name is the visible text, with the stop number first (accessibility: label in name)
    text.append(el('span', 'sr-only', t('תחנה {n}:', { n: i + 1 })), el('span', 'route__name', p.name));
    const next = trip[i + 1];
    const km = next && point(p) && point(next) ? distanceKm(point(p), point(next)) : null;
    if (km !== null) text.append(el('span', 'route__km', t('לתחנה הבאה: {d}', { d: kmText(km) })));
    b.append(circle(p), num, text);
    b.addEventListener('click', () => openStop(p, b));
    li.append(b);
    list.append(li);
  });
  const flag = el('li', 'route__end');
  flag.append(el('span', 'route__flag', '🏁'), el('span', '', t('סוף הטיול')));
  flag.firstChild.setAttribute('aria-hidden', 'true');
  list.append(flag);
  const more = el('button', 'btn btn--secondary trip__more', t('+ עוד תחנה'));
  more.type = 'button';
  more.addEventListener('click', () => toPick());
  // Delete everything (product-10 "אזור שלי"): two presses, so one slip never deletes the trip
  const wipe = el('button', 'trip__wipe', t('מחיקת כל המידע שלי'));
  wipe.type = 'button';
  wipe.addEventListener('click', () => {
    if (wipe.dataset.sure !== '1') { wipe.dataset.sure = '1'; wipe.textContent = t('בטוחים? לוחצים שוב כדי למחוק'); return; }
    clearMine();
    box.querySelector('h2')?.focus();
  });
  box.replaceChildren(head, list, more,
    el('p', 'caption trip__note', t('הטיול נשמר רק בדפדפן הזה, ורק אם אישרתם. הוא לא נשלח אלינו.')), wipe);
}

function openStop(place, from) {
  const trip = getTrip();
  const title = el('h2', 'sheet__title', place.name);
  const acts = el('div', 'stop__acts');
  const add = (text, fn, cls = 'btn btn--secondary') => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', fn);
    acts.append(b);
  };
  add(t('לפרטים'), () => { stopBox.close(); openDetails(place, from); }, 'btn btn--primary');
  if (trip.indexOf(place.id) > 0) add(t('להקדים תחנה אחת'), () => { moveEarlier(place.id); stopBox.close(); });
  add(t('להוציא מהטיול'), () => { removeFromTrip(place.id); stopBox.close(); });
  const alts = nearAlternatives(place, [...byId.values()], trip);
  const parts = [title, acts];
  if (alts.length) {
    parts.push(el('h3', 'stop__sub', t('להחליף במקום מאומת קרוב')));
    const list = el('div', 'stop__alts');
    for (const { place: a, km } of alts) {
      const b = el('button', 'stop__alt');
      b.type = 'button';
      b.append(circle(a), el('span', 'stop__alt-name', a.name), el('span', 'stop__alt-km', t('{d} מכאן', { d: kmText(km) })));
      b.addEventListener('click', () => { replaceStop(place.id, a.id); stopBox.close(); });
      list.append(b);
    }
    parts.push(list);
  }
  openSheet(parts, from);
}

// One small window for the "שלי" screens (a stop, a memory, "הייתי כאן"). The first heading gets the focus.
export function openSheet(parts, from) {
  stopBox.querySelector('.sheet__body').replaceChildren(...parts);
  const title = stopBox.querySelector('.sheet__body h2');
  if (title) { title.id = 'trip-stop-title'; title.tabIndex = -1; }
  stopBox.returnTo = from;
  if (!stopBox.open) stopBox.showModal();
  title?.focus();
}
export const closeSheet = () => stopBox.close();

if (stopBox) {
  stopBox.querySelector('.close-btn').addEventListener('click', () => stopBox.close());
  stopBox.addEventListener('click', e => { if (e.target === stopBox) stopBox.close(); });
  stopBox.addEventListener('close', () => {
    const from = stopBox.returnTo;
    // The button that opened the window, or the same stop drawn again, or the first button of the screen
    if (from?.isConnected && from.offsetParent) { from.focus(); return; }
    const id = from?.dataset?.id;
    const scr = document.querySelector('main [id$="-screen"]:not([style*="none"])');
    const again = id && document.querySelector(`main [data-id="${CSS.escape(id)}"]`);
    (again ?? box.querySelector('.route__btn') ?? scr?.querySelector('button'))?.focus();
  });
}
