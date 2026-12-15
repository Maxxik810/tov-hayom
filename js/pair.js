// "And then, to eat" (15.12.2026): one verified food place in the same area as the place the user
// is looking at now (today's card, a shelf card or a chat card). Nothing about the user is saved.
// Pure functions at the top, so tests can run them without a browser.
import { isOpenOn } from './open-days.js';
const FOOD = 'food';
let foods = [];
let today = '';

// A small stable number for a text, so the pick changes by day and by place, never at random
function hash(text) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}

// Returns the food place to suggest after `place`, or null. Only verified food places in the same area.
// A food place itself gets no suggestion. An area with no verified food place gets none (no guess).
export function pickFoodNear(place, foodPlaces, date) {
  if (!place || place.category === FOOD) return null;
  const options = foodPlaces
    .filter(f => f.category === FOOD && f.area === place.area && f.verification_level === 'verified' && f.id !== place.id &&
      isOpenOn(f, date)) // never a food place that is closed today (15.12.2026)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  if (options.length === 0) return null;
  return options[hash(`${date}|${place.id}`) % options.length];
}

export function setFoodPlaces(places, date) {
  foods = places.filter(p => p.category === FOOD);
  today = date ?? '';
}

export const foodNear = place => pickFoodNear(place, foods, today);
