// Shelf filter by city and type (15.12.2026). Pure functions, so tests run them without a browser.
import { isOpenOn } from './open-days.js';
// kind: 'visit' | 'food'. area / category: an id, or 'all'.
// category 'rainy' ("יום גשום", 15.12.2026): only places whose type is indoor (data/categories.json "indoor").
// It is a choice the user makes. By default nothing is hidden.
const FOOD = 'food';

export const matchesKind = (p, kind) => (kind === 'food') === (p.category === FOOD);

export const RAINY = 'rainy';

const matchesCategory = (p, category, indoor) =>
  category === 'all' || (category === RAINY ? indoor.has(p.category) : p.category === category);

export function filterShelf(places, { kind = 'visit', area = 'all', category = 'all', indoor = new Set(), tag = 'all' } = {}) {
  return places.filter(p =>
    matchesKind(p, kind) &&
    (area === 'all' || p.area === area) &&
    (kind === 'food' || matchesCategory(p, category, indoor)) &&
    (tag === 'all' || (p.tags ?? []).includes(tag)));
}

// "מתאים ל" chips (15.12.2026): only tags that at least one place has, after city and type.
export function tagChips(places, { kind, area, category, indoor, order }) {
  const here = filterShelf(places, { kind, area, category, indoor });
  const present = new Set(here.flatMap(p => p.tags ?? []));
  return order.filter(id => present.has(id));
}

// The type chips for the chosen city only (fix 15.12.2026: no type that has no place there).
// "יום גשום" is added only when the city has both indoor and outdoor places, so it changes something.
export function typeChips(places, { kind, area, order, indoor }) {
  if (kind === 'food') return [];
  const here = filterShelf(places, { kind, area });
  const types = chipValues(here, kind, 'category', order);
  const hasIn = here.some(p => indoor.has(p.category));
  const hasOut = here.some(p => !indoor.has(p.category));
  return hasIn && hasOut ? [...types, RAINY] : types;
}

// The chips to show: only values that have at least one place in the chosen kind, in a fixed order.
export function chipValues(places, kind, field, order) {
  const present = new Set(places.filter(p => matchesKind(p, kind)).map(p => p[field]));
  return order.filter(id => present.has(id));
}

// "הפתיעו אותי" (15.12.2026): a random verified place from what the shelf shows now.
// Not the same place twice in a row when there is another one. rand is injectable for tests.
// Fix 15.12.2026: only places that are open today (unknown days count as open). date = Israel date.
export const surpriseCandidates = (places, date = '') =>
  places.filter(p => p.verification_level === 'verified' && (!date || isOpenOn(p, date)));

export function pickSurprise(places, lastId = null, rand = Math.random, date = '') {
  const verified = surpriseCandidates(places, date);
  const pool = verified.length > 1 ? verified.filter(p => p.id !== lastId) : verified;
  if (pool.length === 0) return null;
  return pool[Math.floor(rand() * pool.length) % pool.length];
}
