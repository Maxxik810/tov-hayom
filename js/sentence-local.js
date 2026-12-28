// The fixed sentence in the page language (25.12.2026), same form as lib/template.js: "{name}: {fallback}".
// Used for Russian and English until the daily AI sentence is written in Russian too. It gets no AI note (card.js).
import { categoryFallback, categoryLabel, areaInLabel } from './lists.js';

export function templateSentence(place) {
  const text = categoryFallback(place.category);
  if (text) return `${place.name}: ${text}`;
  return `${place.name}, ${categoryLabel(place.category)} ${areaInLabel(place.area)}`.trim();
}
