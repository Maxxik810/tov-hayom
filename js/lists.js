// Hebrew labels for the English ids, loaded once from data/*.json
// In another language (25.12.2026) every label goes through t(): the Hebrew text is the key in js/lang-<lang>.js
import { t, lang } from './i18n.js';
const files = ['categories', 'areas', 'verification-levels', 'tags', 'regions'];
let lists = null;
let credits = new Map(); // image_file -> { author, license, source_url }

export async function loadLists() {
  if (lists) return lists;
  // All five files at once (Lighthouse, 15.12.2026): the photo credits used to wait for the other four
  const creditsReq = fetch('data/image-credits.json')
    .then(res => (res.ok ? res.json() : null))
    .catch(() => null);
  const [categories, areas, levels, tags, regions] = await Promise.all(
    files.map(async name => {
      const res = await fetch(`data/${name}.json`);
      if (!res.ok) throw new Error(`lists ${name}: ${res.status}`);
      return res.json();
    })
  );
  const TEXT = ['label', 'short', 'in_label', 'fallback', 'explanation'];
  const local = item => {
    if (lang === 'he') return item;
    const out = { ...item };
    for (const k of TEXT) if (typeof out[k] === 'string') out[k] = t(out[k]);
    return out;
  };
  const byId = list => new Map(list.map(item => [item.id, local(item)]));
  lists = { categories: byId(categories), areas: byId(areas), levels: byId(levels), tags: byId(tags), regions: regions.map(local) };
  // A photo is shown only when its source is known. If this file is missing, every card shows its tile.
  const creditData = await creditsReq;
  if (creditData) credits = new Map(Object.entries(creditData));
  return lists;
}

const label = (map, id) => map?.get(id)?.label ?? id;

export const categoryLabel = id => label(lists?.categories, id);
export const categoryFallback = id => lists?.categories?.get(id)?.fallback ?? '';
export const categoryShort = id => lists?.categories?.get(id)?.short ?? categoryLabel(id);
export const indoorCategories = () => new Set([...(lists?.categories.values() ?? [])].filter(c => c.indoor).map(c => c.id));
export const areaOrder = () => [...(lists?.areas.keys() ?? [])];
export const categoryOrder = () => [...(lists?.categories.keys() ?? [])];
// "מתאים ל" (15.12.2026)
// Tags with a "group" (food type, kosher: 24.12.2026, F52) have their own rows, so they are not here
export const tagOrder = () => allTags().filter(t => !t.group).map(t => t.id);
export const foodOrder = () => allTags().filter(t => t.group === 'food').map(t => t.id);
export const tagInfo = id => lists?.tags?.get(id) ?? null;
export const allTags = () => [...(lists?.tags?.values() ?? [])];
export const areaLabel = id => label(lists?.areas, id);
// Regions (23.12.2026): only the live ones are offered
export const liveRegions = () => (lists?.regions ?? []).filter(r => r.live);
export const regionOf = place => lists?.areas?.get(place?.area)?.region ?? null;
export const areaInLabel = id => lists?.areas?.get(id)?.in_label ?? '';
export const levelLabel = id => label(lists?.levels, id);
export const imageCredit = file => (file ? credits.get(file) ?? null : null);
// All photos of a place, the main one first (22.12.2026, F46). "more" sits next to the credit of the main photo
// in data/image-credits.json, so the page makes no extra request. A photo with no credit is never shown.
export const placePhotos = file => (imageCredit(file) ? [file, ...(credits.get(file).more ?? [])].filter(f => imageCredit(f)) : []);
export const allCredits = () => [...credits.entries()];
export const allLevels = () => [...(lists?.levels.values() ?? [])];

// YYYY-MM-DD -> dd.mm.yyyy
export function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}
