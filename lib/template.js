// The fixed sentence when the AI sentence fails: "{name}: {fallback}" (22.12.2026). The texts are in data/categories.json.
// A category without a text keeps the old form: "{name}, {category} {area.in_label}".
import { category, area } from './lists.js';

export function templateSentence(place) {
  const cat = category(place.category);
  if (cat?.fallback) return `${place.name}: ${cat.fallback}`;
  const inArea = area(place.area)?.in_label ?? '';
  return `${place.name}, ${cat?.label ?? ''} ${inArea}`.trim();
}
