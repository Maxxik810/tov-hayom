// "And then, to eat" (15.12.2026): one verified food place in the same area as the place the user
// is looking at now (today's card, a shelf card or a chat card). Nothing about the user is saved.
// Pure functions at the top, so tests can run them without a browser.
import { isOpenOn } from './open-days.js';
import { distanceKm } from './near.js';
const FOOD = 'food';
let foods = [];
let today = '';

// A small stable number for a text, so the pick changes by day and by place, never at random
function hash(text) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}

// Farther than this is not "after this" any more (assumption, 22.12.2026)
export const MAX_FOOD_KM = 20;
const hasPoint = p => Number.isFinite(p?.lat) && Number.isFinite(p?.lng);

// Returns the food place to suggest after `place`, or null. Only verified food places that are open that day.
// 22.12.2026 (F42): the nearest one, also from another area. A place with no point on the map gets one from its
// own area, as before. A food place itself gets no suggestion. Nothing near: no suggestion (no guess).
export function pickFoodNear(place, foodPlaces, date) {
  if (!place || place.category === FOOD) return null;
  const open = foodPlaces.filter(f => f.category === FOOD && f.verification_level === 'verified' && f.id !== place.id &&
    isOpenOn(f, date)); // never a food place that is closed today (15.12.2026)
  if (hasPoint(place)) {
    const near = open.filter(hasPoint)
      .map(f => ({ f, km: distanceKm(place, f) }))
      .filter(x => x.km <= MAX_FOOD_KM)
      .sort((a, b) => a.km - b.km || String(a.f.id).localeCompare(String(b.f.id)));
    if (near.length > 0) return near[0].f;
  }
  const options = open
    .filter(f => f.area === place.area && !(hasPoint(place) && hasPoint(f)))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  if (options.length === 0) return null;
  return options[hash(`${date}|${place.id}`) % options.length];
}

export function setFoodPlaces(places, date) {
  foods = places.filter(p => p.category === FOOD);
  today = date ?? '';
}

export const foodNear = place => pickFoodNear(place, foods, today);
