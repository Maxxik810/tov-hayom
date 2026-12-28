// "המפה שלי" (28.12.2026, F59, DESIGN.md "המראה החדש" screen 6): a self-drawn map of Israel (no outside map
// tiles, nothing is loaded from another site), photo pins of the places I was at, blue dots for trip stops,
// a passport of the regions, and one button that deletes all my information. Text goes in with textContent only.
import { t } from './i18n.js';
import { getTrip, getBeen, clearMine } from './mine.js';
import { getPhoto } from './photos.js';
import { liveRegions, regionOf, imageCredit, formatDate } from './lists.js';
import { imageSrcset } from './card.js';
import { openSheet } from './trip.js';

const details = () => import('./details.js');

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- Pure ----------
// The outline, drawn by hand from rough points (it is a picture, not a survey map)
const OUT = [[33.09,35.1],[33.1,35.5],[33.28,35.58],[33.25,35.66],[33.33,35.8],[33.0,35.88],[32.7,35.8],[32.63,35.57],[32.0,35.53],[31.75,35.55],[31.1,35.45],[30.5,35.17],[29.55,34.98],[29.49,34.9],[30.3,34.52],[30.9,34.3],[31.22,34.27],[31.32,34.22],[31.59,34.49],[31.67,34.55],[31.8,34.64],[32.08,34.77],[32.33,34.85],[32.5,34.89],[32.69,34.93],[32.83,34.96],[32.82,35.03],[32.92,35.07],[33.0,35.08]];
export const W = 154, H = 402;
export const toXY = (lat, lng) => [(lng - 34.15) * 85.3, (33.42 - lat) * 100];
// Which passport stamps are on: a region with at least one place I was at
export function stamps(regions, beenPlaces, regionOfPlace) {
  const got = new Set(beenPlaces.map(regionOfPlace));
  return regions.map(r => ({ ...r, on: got.has(r.id) }));
}

// ---------- Screen ----------
const box = typeof document !== 'undefined' ? document.getElementById('map-screen') : null;
let byId = new Map();
const SVG_NS = 'http://www.w3.org/2000/svg';

export function setMapPlaces(map) {
  byId = map;
  if (box && box.offsetParent) renderMap();
}

export function renderMap() {
  const been = getBeen().map(b => ({ b, p: byId.get(b.id) })).filter(x => x.p);
  const want = getTrip().map(id => byId.get(id)).filter(p => p && !been.some(x => x.p.id === p.id));
  const title = el('h2', 'trip__title', t('המפה שלי'));
  title.tabIndex = -1;
  const sub = el('p', 'trip__sub', t('{been} מקומות שהייתם בהם · {want} תחנות בדרך', { been: been.length, want: want.length }));

  const frame = el('div', 'mymap');
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const land = document.createElementNS(SVG_NS, 'path');
  land.setAttribute('class', 'mymap__land');
  land.setAttribute('d', `M${OUT.map(([a, b]) => toXY(a, b).map(v => v.toFixed(1)).join(' ')).join('L')}Z`);
  svg.append(land);
  frame.append(svg);
  const pin = (p, kind, i) => {
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return null;
    const [x, y] = toXY(p.lat, p.lng);
    const b = el('button', `mymap__pin mymap__pin--${kind}`);
    b.type = 'button';
    b.dataset.id = p.id;
    b.style.left = `${(x / W) * 100}%`;
    b.style.top = `${(y / H) * 100}%`;
    // A small push for pins on the same spot, so each one can be pressed
    if (i) b.style.translate = `${(i % 3) * 14 - 14}px ${Math.floor(i / 3) * 14}px`;
    b.append(el('span', 'sr-only', kind === 'been' ? t('{name}, הייתי כאן', { name: p.name }) : t('{name}, בטיול שלי', { name: p.name })));
    return b;
  };
  const near = new Map();
  const slot = p => { const k = `${Math.round(p.lat * 20)},${Math.round(p.lng * 20)}`; const n = near.get(k) ?? 0; near.set(k, n + 1); return n; };
  for (const p of want) { const b = pin(p, 'want', slot(p)); if (b) { b.addEventListener('click', async () => (await details()).openDetails(p, b)); frame.append(b); } }
  for (const { b: entry, p } of been) {
    const b = pin(p, 'been', slot(p));
    if (!b) continue;
    const face = el('img', 'mymap__face');
    face.alt = '';
    if (imageCredit(p.image_file)) { face.sizes = '48px'; face.srcset = imageSrcset(p.image_file); face.src = `img/places/${p.image_file}`; }
    getPhoto(p.id).then(own => { if (own) { face.removeAttribute('srcset'); face.src = own; } });
    b.prepend(face);
    b.addEventListener('click', () => memoryCard(p, entry, b));
    frame.append(b);
  }

  const legend = el('p', 'mymap__legend');
  legend.append(el('span', 'mymap__key mymap__key--been'), t('הייתי כאן'), ' ', el('span', 'mymap__key mymap__key--want'), t('בטיול שלי'));
  legend.querySelectorAll('span').forEach(s => s.setAttribute('aria-hidden', 'true'));

  const pass = el('section', 'passport');
  pass.setAttribute('aria-labelledby', 'passport-title');
  const ph = el('h3', 'stop__sub', t('הדרכון שלי'));
  ph.id = 'passport-title';
  const grid = el('ul', 'passport__grid');
  for (const r of stamps(liveRegions(), been.map(x => x.p), regionOf)) {
    const li = el('li', `passport__stamp${r.on ? ' is-on' : ''}`);
    li.append(el('span', 'passport__name', r.label), el('span', 'passport__state', r.on ? t('נחתם') : t('עוד לא')));
    grid.append(li);
  }
  pass.append(ph, grid);

  const wipe = el('button', 'trip__wipe', t('מחיקת כל המידע שלי'));
  wipe.type = 'button';
  wipe.addEventListener('click', () => {
    if (wipe.dataset.sure !== '1') { wipe.dataset.sure = '1'; wipe.textContent = t('בטוחים? לוחצים שוב כדי למחוק'); return; }
    clearMine();
    box.querySelector('h2')?.focus();
  });
  box.replaceChildren(title, sub, frame, legend, pass,
    el('p', 'caption trip__note', t('הטיול, הסימונים, הזיכרונות והתמונות נשמרים רק בדפדפן הזה. שום דבר לא נשלח.')), wipe);
}

async function memoryCard(place, entry, from) {
  const parts = [el('h2', 'sheet__title', place.name)];
  const own = await getPhoto(place.id);
  if (own) {
    const pol = el('div', 'polaroid');
    const img = el('img', 'polaroid__own');
    img.src = own;
    img.alt = t('התמונה שלכם');
    pol.append(img);
    if (entry.note) pol.append(el('p', 'polaroid__caption', entry.note));
    parts.push(pol);
  } else if (entry.note) parts.push(el('p', 'polaroid__caption', entry.note));
  if (entry.at) parts.push(el('p', 'caption', t('הייתם כאן ב-{date}', { date: formatDate(entry.at) })));
  const more = el('button', 'btn btn--secondary', t('לפרטים'));
  more.type = 'button';
  more.addEventListener('click', async () => (await details()).openDetails(place, from));
  const acts = el('div', 'stop__acts');
  acts.append(more);
  parts.push(acts);
  openSheet(parts, from);
}
