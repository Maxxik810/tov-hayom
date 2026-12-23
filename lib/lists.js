// The fixed lists from data/*.json, with Hebrew labels.
import categories from '../data/categories.json' with { type: 'json' };
import areas from '../data/areas.json' with { type: 'json' };
import tags from '../data/tags.json' with { type: 'json' };
import regions from '../data/regions.json' with { type: 'json' };

const byId = list => new Map(list.map(item => [item.id, item]));
const CATEGORIES = byId(categories);
const AREAS = byId(areas);

export function category(id) {
  return CATEGORIES.get(id) ?? null;
}

export function area(id) {
  return AREAS.get(id) ?? null;
}

// Regions (23.12.2026, Milestone 14). A region is shown and gets a daily card only when "live" is true.
export const DEFAULT_REGION = 'south';
export const regionOf = place => AREAS.get(place?.area)?.region ?? DEFAULT_REGION;
export const regionIds = () => regions.map(r => r.id);
export const liveRegions = () => regions.filter(r => r.live).map(r => r.id);
// "soon": the chat already understands its areas, so it can be tested before the region opens. No place of it is shown.
export const chatRegions = () => regions.filter(r => r.live || r.soon).map(r => r.id);
export const region = id => regions.find(r => r.id === id) ?? null;
export const isLive = place => liveRegions().includes(regionOf(place));

// "מתאים ל" tag ids (15.12.2026), in display order
export const TAG_IDS = tags.map(t => t.id);
