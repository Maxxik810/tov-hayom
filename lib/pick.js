// The "trip of the day" query. Pure function: no network, no clock. "date" is a parameter.
// Rules (PRD): effective level verified, not blocked, not shown in the 14 days before date,
// otherwise the verified place shown longest ago. Sorting by last shown date covers both rules.
import { effectiveLevel } from './level.js';
import { isOpenOn } from '../js/open-days.js';
import { isEvent } from '../js/events.js';

// places: rows with id, verification_level, last_verified_at, is_blocked
// lastShownByPlace: Map of place id -> last card_date before date (YYYY-MM-DD)
export function pickPlace(places, lastShownByPlace, date) {
  const candidates = places.filter(
    // 3א (15.12.2026): only a place that is open on the card's date. Rule 4 also picks among open places only.
    // F64: a temporary event is never the daily card
    p => !p.is_blocked && !isEvent(p) && effectiveLevel(p, date) === 'verified' && isOpenOn(p, date)
  );
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const la = lastShownByPlace.get(a.id) ?? '';
    const lb = lastShownByPlace.get(b.id) ?? '';
    if (la !== lb) return la < lb ? -1 : 1; // never shown ('') comes first
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  return candidates[0];
}
