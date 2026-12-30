// Action "daily": picks the place for one date, writes the card and the run log.
// Never changes a card that already exists.
import { getSupabase } from './supabase.js';
import { israelToday, addDays, isDateString } from './date.js';
import { pickPlace } from './pick.js';
import { sentenceForPlace } from './sentence.js';
import { HttpError } from './http.js';
import { DEFAULT_REGION, liveRegions, regionOf } from './lists.js';

const LOG_SOURCE = 'daily_card';
// Food places show in the chat and in the shelf filter, never as the daily card
export const FOOD_CATEGORY = 'food';

async function writeLog(db, success, message) {
  const { error } = await db.from('source_log').upsert({
    source: LOG_SOURCE,
    last_run_at: new Date().toISOString(),
    success,
    message
  });
  if (error) console.error('[daily] source_log write failed', error);
}

// Map of place id -> the last date it was shown
export function lastShownByPlace(rows) {
  const map = new Map();
  for (const row of rows) {
    const prev = map.get(row.place_id);
    if (!prev || row.card_date > prev) map.set(row.place_id, row.card_date);
  }
  return map;
}

export async function runDaily(body, deps = {}) {
  if (Object.keys(body).some(k => k !== 'date')) {
    throw new HttpError(400, 'bad_input', 'שדה לא מוכר בבקשה');
  }
  if (body.date !== undefined && !isDateString(body.date)) {
    throw new HttpError(400, 'bad_date', 'תאריך לא תקין');
  }
  // The evening run sends no date: the card is for tomorrow
  const date = body.date ?? addDays(israelToday(), 1);
  const db = deps.db ?? getSupabase();

  try {
    // 1. One card for each live region (23.12.2026). A card that already exists is never touched.
    const existing = await db.from('daily_cards').select('region, place_id').eq('card_date', date);
    if (existing.error) throw existing.error;
    const have = new Map(existing.data.map(c => [c.region, c.place_id]));
    const missing = liveRegions().filter(id => !have.has(id));
    if (missing.length === 0) return { date, place_id: have.get(DEFAULT_REGION) ?? null, created: false };

    // 2. Candidates and history
    const [placesRes, historyRes] = await Promise.all([
      db.from('places')
        .select('id, name, category, area, opening_hours, verification_level, last_verified_at, is_blocked, open_days, ends_on')
        .eq('is_blocked', false),
      db.from('daily_cards')
        .select('card_date, place_id').lt('card_date', date)
    ]);
    if (placesRes.error) throw placesRes.error;
    if (historyRes.error) throw historyRes.error;

    // 3. Pick. Food places never become the daily card (14.12.2026)
    const candidates = placesRes.data.filter(p => p.category !== FOOD_CATEGORY);
    const shown = lastShownByPlace(historyRes.data);
    // All regions at once: the function has 30 seconds, and each sentence may take two tries
    const results = await Promise.all(missing.map(region => makeCard(db, { region, date, shown,
      candidates: candidates.filter(p => regionOf(p) === region) }).catch(err => ({ region, err }))));

    const failed = results.filter(r => r.err);
    // Any region without a card is a failure, so that n8n sends the email and tries again.
    // The other regions keep their cards.
    if (failed.length > 0) {
      console.error('[daily] regions failed', failed.map(r => `${r.region}:${r.err?.code ?? 'unknown'}`).join(', '));
      throw failed[0].err;
    }
    await writeLog(db, true, `${date}: ${results.map(r => r.line).join('; ')}`.slice(0, 900));
    const main = results.find(r => r.region === DEFAULT_REGION) ?? results[0];
    return { date, place_id: main.place_id, sentence_source: main.source, created: true, regions: results.map(r => r.region) };
  } catch (err) {
    await writeLog(db, false, `${date}: error ${err?.code ?? 'unknown'}`);
    throw err;
  }
}

async function makeCard(db, { region, date, shown, candidates }) {
  const place = pickPlace(candidates, shown, date);
  if (!place) throw new HttpError(409, 'no_verified_place', 'אין מקום מאומת, לא נוצר כרטיס');
  // Sentence from Gemini, or the template when Gemini fails or the sentence is rejected
  const { sentence, source, reason } = await sentenceForPlace(place);
  const insert = await db.from('daily_cards').insert({ card_date: date, region, place_id: place.id, sentence });
  // 23505: two runs at the same moment, the other one already wrote the card
  if (insert.error && insert.error.code !== '23505') throw insert.error;
  const why = source === 'template' ? ` (${reason})` : '';
  return { region, place_id: place.id, source, line: `${region}: ${place.name}, משפט: ${source}${why}` };
}
