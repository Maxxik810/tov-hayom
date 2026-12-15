// Hebrew labels for the English ids, loaded once from data/*.json
const files = ['categories', 'areas', 'verification-levels'];
let lists = null;
let credits = new Map(); // image_file -> { author, license, source_url }

export async function loadLists() {
  if (lists) return lists;
  const [categories, areas, levels] = await Promise.all(
    files.map(async name => {
      const res = await fetch(`data/${name}.json`);
      if (!res.ok) throw new Error(`lists ${name}: ${res.status}`);
      return res.json();
    })
  );
  const byId = list => new Map(list.map(item => [item.id, item]));
  lists = { categories: byId(categories), areas: byId(areas), levels: byId(levels) };
  // A photo is shown only when its source is known. If this file is missing, every card shows its tile.
  try {
    const res = await fetch('data/image-credits.json');
    if (res.ok) credits = new Map(Object.entries(await res.json()));
  } catch { /* tiles only */ }
  return lists;
}

const label = (map, id) => map?.get(id)?.label ?? id;

export const categoryLabel = id => label(lists?.categories, id);
export const categoryShort = id => lists?.categories?.get(id)?.short ?? categoryLabel(id);
export const indoorCategories = () => new Set([...(lists?.categories.values() ?? [])].filter(c => c.indoor).map(c => c.id));
export const areaOrder = () => [...(lists?.areas.keys() ?? [])];
export const categoryOrder = () => [...(lists?.categories.keys() ?? [])];
export const areaLabel = id => label(lists?.areas, id);
export const areaInLabel = id => lists?.areas?.get(id)?.in_label ?? '';
export const levelLabel = id => label(lists?.levels, id);
export const imageCredit = file => (file ? credits.get(file) ?? null : null);
export const allCredits = () => [...credits.entries()];
export const allLevels = () => [...(lists?.levels.values() ?? [])];

// YYYY-MM-DD -> dd.mm.yyyy
export function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}
