// Shelf filter by city and type (15.12.2026). Pure functions, so tests run them without a browser.
import { isOpenOn, hasOpenDays } from './open-days.js';
import { t } from './i18n.js';
import { isEvent } from './events.js';
// kind: 'visit' | 'food' | 'all' (favorites, 22.12.2026). area / category: an id, or 'all'.
// category 'rainy' ("יום גשום", 15.12.2026): only places whose type is indoor (data/categories.json "indoor").
// It is a choice the user makes. By default nothing is hidden.
const FOOD = 'food';

export const matchesKind = (p, kind) => kind === 'all' || (kind === 'food') === (p.category === FOOD);

export const RAINY = 'rainy';
// "אירועים" (F64, 29.12.2026): only temporary events. Shown only when the city has one.
export const EVENTS = 'events';

const matchesCategory = (p, category, indoor) =>
  category === 'all' || (category === RAINY ? indoor.has(p.category) : category === EVENTS ? isEvent(p) : p.category === category);

export function filterShelf(places, { kind = 'visit', area = 'all', category = 'all', indoor = new Set(), tag = 'all', saturday = false, food = 'all', kosher = false, takeaway = false } = {}) {
  return places.filter(p =>
    matchesKind(p, kind) &&
    (area === 'all' || p.area === area) &&
    (kind === 'food' || matchesCategory(p, category, indoor)) &&
    (tag === 'all' || (p.tags ?? []).includes(tag)) &&
    (food === 'all' || (p.tags ?? []).includes(food)) &&
    (!kosher || isKosher(p)) &&
    (!takeaway || isTakeaway(p)) &&
    (!saturday || openOnSaturday(p)));
}

// "פתוח בשבת" (22.12.2026, F47): only places whose checked opening days include Saturday.
// Unknown days do not count: here the user asked for a fact, so there is no guess.
export const openOnSaturday = p => hasOpenDays(p) && p.open_days.includes(6);

// "כשר" (24.12.2026, F52): only when the official site says so. No tag means that we found no information.
export const isKosher = p => (p.tags ?? []).includes('kosher');

// "טייק אוויי" (29.12.2026): only when the official source says you can buy and take away. No tag, no claim.
export const isTakeaway = p => (p.tags ?? []).includes('takeaway');

// "מה בא לכם לאכול?" (24.12.2026, F52): only after "אוכל", and only types that a place in this city has.
export function foodChips(places, { kind, area, order }) {
  if (kind !== FOOD) return [];
  const present = new Set(filterShelf(places, { kind, area }).flatMap(p => p.tags ?? []));
  return order.filter(id => present.has(id));
}

// The line under the shelf (22.12.2026): "3 מתוך 20", or only how many when all of them are on the screen.
// offset = how far the shelf was scrolled, max = how far it can go, step = one card with its gap.
export function countText({ total, offset = 0, max = 0, step = 0 }) {
  if (total === 0) return '';
  if (max <= 1 || step <= 0) return total === 1 ? t('מקום אחד') : t('{n} מקומות', { n: total });
  // At the end the last card is on the screen, also when two cards fit side by side
  const at = offset >= max - 2 ? total : Math.min(Math.round(offset / step) + 1, total);
  return t('{at} מתוך {total}', { at, total });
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
  const withRain = hasIn && hasOut ? [...types, RAINY] : types;
  return here.some(isEvent) ? [...withRain, EVENTS] : withRain;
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
