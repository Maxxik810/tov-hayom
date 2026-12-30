// Action "home": today's card and the shelf. Only PublicPlace fields reach the browser.
import { getSupabase } from './supabase.js';
import { israelToday } from './date.js';
import { effectiveLevel, PUBLIC_LEVELS } from './level.js';
import { TAG_IDS, DEFAULT_REGION, isLive, liveRegions } from './lists.js';
import { cleanOpenDays } from '../js/open-days.js';
import { isActiveOn, isEvent } from '../js/events.js';

// Columns read from the table. google_place_id is read only to compute has_rating.
const PLACE_COLUMNS =
  'id, name, category, area, verification_level, last_verified_at, opening_hours, ' +
  'google_place_id, image_file, lat, lng, nav_address, nav_by_address, is_blocked, verification_source, source_url, tags, open_days, starts_on, ends_on';

const toNumber = v => (v === null || v === undefined ? null : Number(v));
const textOrNull = v => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);
// "Why trust?" (15.12.2026): only an https link reaches the browser (the table has the same check).
const httpsOrNull = v => (typeof v === 'string' && /^https:\/\/\S+$/.test(v.trim()) ? v.trim() : null);

// "מתאים ל" (15.12.2026): only known tags, in a fixed order, no repeats
export const knownTags = v => (Array.isArray(v) ? TAG_IDS.filter(id => v.includes(id)) : []);

// The public shape of a place, or null when it must not be shown on this date.
export function toPublicPlace(row, date) {
  if (!row || row.is_blocked) return null;
  // Temporary event (F64): only between its two dates. Ended or not started yet: not returned at all.
  if (!isActiveOn(row, date)) return null;
  const level = effectiveLevel(row, date);
  if (!PUBLIC_LEVELS.includes(level)) return null;
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    area: row.area,
    verification_level: level,
    last_verified_at: row.last_verified_at,
    opening_hours: row.opening_hours,
    has_rating: Boolean(row.google_place_id),
    image_file: row.image_file,
    lat: toNumber(row.lat),
    lng: toNumber(row.lng),
    nav_address: row.nav_address ?? null,
    nav_by_address: row.nav_by_address === true,
    verification_source: textOrNull(row.verification_source),
    source_url: httpsOrNull(row.source_url),
    tags: knownTags(row.tags),
    open_days: cleanOpenDays(row.open_days),
    starts_on: isEvent(row) ? (row.starts_on ?? null) : null,
    ends_on: isEvent(row) ? row.ends_on : null
  };
}

// Today's card place: only a place that is still verified on this date (product-10: never show
// a place that is not verified instead). A downgraded place stays on the shelf as "checked".
export function todayCardPlace(row, date) {
  const p = toPublicPlace(row, date);
  return p && p.verification_level === 'verified' ? p : null;
}

// Shelf order: verified first, then checked; newest check first; ties by name.
export function sortShelf(places) {
  const rank = p => (p.verification_level === 'verified' ? 0 : 1);
  return places.sort((a, b) =>
    rank(a) - rank(b) ||
    (b.last_verified_at ?? '').localeCompare(a.last_verified_at ?? '') ||
    a.name.localeCompare(b.name, 'he')
  );
}

export async function buildHome() {
  const date = israelToday();
  const db = getSupabase();

  const [cardRes, placesRes] = await Promise.all([
    db.from('daily_cards')
      .select(`region, sentence, place:places(${PLACE_COLUMNS})`)
      .eq('card_date', date),
    db.from('places')
      .select(PLACE_COLUMNS)
      .eq('is_blocked', false)
      .in('verification_level', PUBLIC_LEVELS)
  ]);
  if (cardRes.error) throw cardRes.error;
  if (placesRes.error) throw placesRes.error;

  // A blocked or downgraded place after the card was made: no recommendation today
  // One card for each live region (23.12.2026). The browser chooses; the region is not sent to the server.
  const cards = {};
  for (const id of liveRegions()) {
    const card = cardRes.data.find(c => c.region === id);
    const place = todayCardPlace(card?.place, date);
    cards[id] = place ? { place, sentence: card.sentence } : null;
  }
  const shown = new Set(Object.values(cards).filter(Boolean).map(c => c.place.id));

  const shelf = sortShelf(
    placesRes.data
      .filter(isLive)
      .map(row => toPublicPlace(row, date))
      .filter(p => p && !shown.has(p.id))
  );

  // "today" stays for pages that were open before the update
  return { date, today: cards[DEFAULT_REGION] ?? null, cards, shelf };
}
