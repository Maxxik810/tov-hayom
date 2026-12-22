// Action "expiring" (F45, 22.12.2026): the places whose check runs out in the next two weeks, with a ready email.
// n8n calls it once a week and only sends the text. It reads the table and never changes a date or a level.
import { getSupabase } from './supabase.js';
import { israelToday, addDays, isDateString } from './date.js';
import { MAX_VERIFIED_AGE_DAYS } from './level.js';
import { area } from './lists.js';
import { HttpError } from './http.js';

export const AHEAD_DAYS = 14;
const ADMIN_URL = 'https://tov-hayom.vercel.app/admin.html';

// Pure. validUntil = the last day the "verified" badge shows (same rule as lib/level.js).
// A place whose check already ran out stays in the list until it is checked again.
export function expiringPlaces(rows, date) {
  const last = addDays(date, AHEAD_DAYS);
  return rows
    .filter(p => !p.is_blocked && p.verification_level === 'verified' && p.last_verified_at)
    .map(p => ({ ...p, valid_until: addDays(p.last_verified_at, MAX_VERIFIED_AGE_DAYS) }))
    .filter(p => p.valid_until <= last)
    .sort((a, b) => a.valid_until.localeCompare(b.valid_until) || a.name.localeCompare(b.name, 'he'));
}

const he = d => { const [y, m, day] = d.split('-').map(Number); return `${day}.${m}.${y}`; };

export function expiryEmail(places, date) {
  if (places.length === 0) return { subject: '', message: '' };
  const how = places.length === 1 ? 'מקום אחד לבדיקה מחדש' : `${places.length} מקומות לבדיקה מחדש`;
  const blocks = places.map((p, i) => [
    `${i + 1}. ${p.name} (${area(p.area)?.label ?? p.area})`,
    p.valid_until < date
      ? `התוקף נגמר ב-${he(p.valid_until)}. באתר מופיע עכשיו "נבדק".`
      : `בתוקף עד ${he(p.valid_until)}, כולל.`,
    `השעות אצלנו: ${p.opening_hours || 'אין לנו מידע'}`,
    `המקור: ${p.source_url || p.verification_source || 'לא רשום'}`
  ].join('\n'));
  return {
    subject: `[Tov Hayom] ${how}`,
    message: [
      'אלה המקומות שתוקף הבדיקה שלהם נגמר בשבועיים הקרובים, או כבר נגמר.',
      ...blocks,
      `מה עושים: פותחים את המקור, משווים את השעות, ואז במסך הניהול לוחצים "נבדק היום" ושומרים.\n${ADMIN_URL}`,
      'המייל רק מזכיר. שום תאריך או תג לא השתנה.'
    ].join('\n\n')
  };
}

export async function runExpiring(body, deps = {}) {
  if (Object.keys(body).some(k => k !== 'date')) throw new HttpError(400, 'bad_input', 'שדה לא מוכר בבקשה');
  if (body.date !== undefined && !isDateString(body.date)) throw new HttpError(400, 'bad_date', 'תאריך לא תקין');
  const date = body.date ?? israelToday();
  const db = deps.db ?? getSupabase();
  const { data, error } = await db.from('places')
    .select('id, name, area, opening_hours, verification_level, last_verified_at, verification_source, source_url, is_blocked')
    .eq('is_blocked', false);
  if (error) throw error;
  const places = expiringPlaces(data, date);
  return { date, count: places.length, places: places.map(p => ({ id: p.id, name: p.name, valid_until: p.valid_until })), ...expiryEmail(places, date) };
}
