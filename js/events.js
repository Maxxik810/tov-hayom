// Temporary events (F64, approved by Max 29.12.2026, Milestone 18). Pure functions: the browser and lib/ use them.
// An event is a row in "places" with starts_on and ends_on (YYYY-MM-DD). A regular place has both null.
// It is shown from starts_on to ends_on, both included, by the Israel date. After that it is simply not returned.
// Events never become the daily card (product-10, "אירועים זמניים", rule 5).

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = v => typeof v === 'string' && DATE.test(v);

export const isEvent = p => isDate(p?.ends_on);

// A regular place is always "active". An event only between its two dates. No date to compare: not shown.
export function isActiveOn(p, date) {
  if (!isEvent(p)) return true;
  if (!isDate(date)) return false;
  const start = isDate(p.starts_on) ? p.starts_on : p.ends_on;
  return start <= date && date <= p.ends_on;
}

// Whole days from date to ends_on: 0 on the last day. null when it is not an event or the date is missing.
export function daysLeft(p, date) {
  if (!isEvent(p) || !isDate(date)) return null;
  const ms = Date.parse(`${p.ends_on}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

// "15.2": day and month without zeros
export const shortDate = d => (isDate(d) ? `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}` : '');
// "15.2.2027"
export const fullDate = d => (isDate(d) ? `${shortDate(d)}.${d.slice(0, 4)}` : '');

// The tag on the card (DESIGN.md): "עד 15.2", and in the last 3 days a countdown.
// Returns the Hebrew key and its values, so the page translates it with t(). hot = the countdown look.
export function eventTag(p, date) {
  const left = daysLeft(p, date);
  if (left === null || left < 0) return null;
  if (left === 0) return { key: 'יום אחרון', hot: true, left };
  if (left === 1) return { key: 'מחר נגמר', hot: true, left };
  if (left === 2) return { key: 'עוד {n} ימים', vars: { n: 3 }, hot: true, left };
  return { key: 'עד {date}', vars: { date: shortDate(p.ends_on) }, hot: false, left };
}

// The admin form (DESIGN.md): both dates or neither, and the end not before the start.
// Returns null when fine, or the Hebrew error.
export function eventDatesError(starts, ends) {
  const s = starts || null;
  const e = ends || null;
  if (!s && !e) return null;
  if (!s || !e) return 'צריך את שני התאריכים, או אף אחד';
  if (!isDate(s) || !isDate(e)) return 'תאריך לא תקין';
  if (e < s) return 'תאריך הסיום לא יכול להיות לפני ההתחלה';
  return null;
}
