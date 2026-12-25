// The texts of the places in another language (25.12.2026): data/places-<lang>.json, keyed by place id.
// Each entry keeps the Hebrew text it was translated from. If the Hebrew changed since (new hours, new name),
// that field stays in Hebrew, so a visitor never sees an old translation of hours.
// The navigation address stays in Hebrew: Waze and Google Maps search it in Hebrew.
import { lang } from './i18n.js';

const FIELDS = ['name', 'opening_hours', 'verification_source'];
let table = null;

export async function loadPlaceTexts() {
  if (lang === 'he' || table) return;
  try {
    const res = await fetch(`data/places-${lang}.json`);
    table = res.ok ? await res.json() : {};
  } catch {
    table = {};
  }
}

// Returns the place with its texts in the page language. The Hebrew place itself is not changed.
export function localPlace(place) {
  if (lang === 'he' || !table || !place) return place;
  const entry = table[place.id];
  if (!entry) return place;
  const out = { ...place, name_he: place.name };
  for (const f of FIELDS) {
    const tr = entry[f];
    if (tr && tr.he === place[f] && tr.text) out[f] = tr.text;
  }
  return out;
}
