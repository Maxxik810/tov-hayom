// "קרוב אליי" (15.12.2026): sort by distance, in the browser only.
// The user's location is never sent, saved or given to the AI. Pure functions, so tests run them.
import { t } from './i18n.js';
const R = 6371; // km
const rad = d => (d * Math.PI) / 180;
const hasCoords = p => Number.isFinite(p?.lat) && Number.isFinite(p?.lng);

// Straight-line distance in km (haversine)
export function distanceKm(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Places with coordinates from near to far, then places without coordinates in their old order.
// Returns { list, km: Map(id -> km) }. Does not change the input.
export function sortByDistance(places, origin) {
  const km = new Map();
  if (!origin || !hasCoords(origin)) return { list: [...places], km };
  for (const p of places) if (hasCoords(p)) km.set(p.id, distanceKm(origin, p));
  const withKm = places.filter(p => km.has(p.id)).sort((a, b) => km.get(a.id) - km.get(b.id));
  const without = places.filter(p => !km.has(p.id));
  return { list: [...withKm, ...without], km };
}

// Text for the card
export function distanceText(km) {
  if (!Number.isFinite(km)) return '';
  if (km < 1) return t('פחות מק"מ ממך');
  return t('כ-{km} ק"מ ממך', { km: Math.round(km) });
}

// ---------- "הכי קרובים אליך" (22.12.2026, F42) ----------
const FOOD = 'food';

// The first three cards are of different types, and one of them is a food place, so the visitor also
// finds what they did not look for. Only places close to the nearest one (up to `slack` km farther):
// a far place never jumps to the front. The rest stay from near to far. list = already sorted.
export function mixFirst(list, km, slack = 5) {
  if (list.length === 0 || !km.has(list[0].id)) return list;
  const limit = km.get(list[0].id) + slack;
  const first = [];
  for (let i = 0; i < 3; i++) {
    const options = list.filter(p => km.has(p.id) && km.get(p.id) <= limit && !first.some(f => f.category === p.category));
    const food = i === 2 ? options.find(p => p.category === FOOD) : null;
    const next = food ?? options[0];
    if (next) first.push(next);
  }
  first.sort((a, b) => km.get(a.id) - km.get(b.id));
  return [...first, ...list.filter(p => !first.includes(p))];
}

// The distances to choose from, by where the visitor is: only a step that adds places to the one before it,
// and not a step that already holds everything ("כל מרחק" does that). The chosen step stays while it has places.
export const RANGES = [10, 20, 30, 50];
export function rangeSteps(places, km, current = 'all') {
  const steps = [];
  let before = 0;
  for (const max of RANGES) {
    const count = places.filter(p => km.has(p.id) && km.get(p.id) <= max).length;
    if (count > 0 && (max === current || (count > before && count < places.length))) steps.push({ max, count });
    before = Math.max(before, count);
  }
  return steps;
}
