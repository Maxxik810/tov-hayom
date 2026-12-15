// "פתוח היום / סגור היום" (15.12.2026). Pure functions, used by the browser and by the server.
// open_days: weekday numbers the place is open, 0 = Sunday ... 6 = Saturday.
// A place open only on Saturday night (after Shabbat) counts as closed on Saturday (Max, 15.12.2026).
// No open_days (null) = unknown: never skipped, and no tag is shown.

// YYYY-MM-DD -> 0..6 (the date is already the Israel date)
export function weekday(date) {
  const [y, m, d] = String(date).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export const hasOpenDays = place => Array.isArray(place?.open_days);

// true = open on that date, or unknown. false only when we know it is closed.
export function isOpenOn(place, date) {
  if (!hasOpenDays(place)) return true;
  return place.open_days.includes(weekday(date));
}

// 'open' | 'closed' | null (unknown) for the tag on the card
export function openState(place, date) {
  if (!hasOpenDays(place) || !date) return null;
  return isOpenOn(place, date) ? 'open' : 'closed';
}

// Clean list for the browser: known days only, sorted, no repeats, or null
export function cleanOpenDays(v) {
  if (!Array.isArray(v)) return null;
  return [0, 1, 2, 3, 4, 5, 6].filter(d => v.map(Number).includes(d));
}
