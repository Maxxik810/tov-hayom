// Tests for the daily card rules: pick, 90-day level, dates. Pure functions only. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { pickPlace } from '../lib/pick.js';
import { effectiveLevel } from '../lib/level.js';
import { israelToday, addDays, isDateString } from '../lib/date.js';
import { lastShownByPlace } from '../lib/daily.js';

const D = '2026-12-20';
const place = (id, extra = {}) => ({ id, verification_level: 'verified', last_verified_at: '2026-12-01', is_blocked: false, ...extra });

test('pick: a place never shown comes first', () => {
  const shown = new Map([['a', '2026-12-19']]);
  assert.equal(pickPlace([place('a'), place('b')], shown, D).id, 'b');
});

test('pick: otherwise the place shown longest ago', () => {
  const shown = new Map([['a', '2026-12-19'], ['b', '2026-12-01'], ['c', '2026-12-10']]);
  assert.equal(pickPlace([place('a'), place('b'), place('c')], shown, D).id, 'b');
});

test('pick: no repeat within 14 days when another place exists', () => {
  const ids = Array.from({ length: 15 }, (_, i) => `p${String(i).padStart(2, '0')}`);
  const places = ids.map(id => place(id));
  const history = [];
  let date = '2026-12-01';
  for (let day = 0; day < 30; day++) {
    const p = pickPlace(places, lastShownByPlace(history), date);
    const recent = history.filter(h => h.card_date >= addDays(date, -14)).map(h => h.place_id);
    assert.ok(!recent.includes(p.id), `${p.id} repeated on ${date}`);
    history.push({ card_date: date, place_id: p.id });
    date = addDays(date, 1);
  }
});

test('pick: skips blocked and checked places', () => {
  const places = [place('a', { is_blocked: true }), place('b', { verification_level: 'checked' }), place('c')];
  assert.equal(pickPlace(places, new Map(), D).id, 'c');
});

test('pick: no verified place returns null', () => {
  assert.equal(pickPlace([place('a', { verification_level: 'checked' })], new Map(), D), null);
});

test('pick: tie broken by id, same answer every time', () => {
  assert.equal(pickPlace([place('b'), place('a')], new Map(), D).id, 'a');
});

test('level: verified exactly 90 days ago stays verified, 91 days becomes checked', () => {
  assert.equal(effectiveLevel(place('a', { last_verified_at: addDays(D, -90) }), D), 'verified');
  assert.equal(effectiveLevel(place('a', { last_verified_at: addDays(D, -91) }), D), 'checked');
});

test('level: places checked on 10.11.2026 expire on 9.2.2027', () => {
  const p = place('a', { last_verified_at: '2026-11-10' });
  assert.equal(effectiveLevel(p, '2027-02-08'), 'verified');
  assert.equal(effectiveLevel(p, '2027-02-09'), 'checked');
});

test('level: missing check date is not verified', () => {
  assert.equal(effectiveLevel(place('a', { last_verified_at: null }), D), 'checked');
});

test('date: Israel day differs from UTC around midnight', () => {
  assert.equal(israelToday(new Date('2026-12-20T22:30:00Z')), '2026-12-21'); // winter, UTC+2
  assert.equal(israelToday(new Date('2026-07-20T21:30:00Z')), '2026-07-21'); // summer, UTC+3
  assert.equal(israelToday(new Date('2026-07-20T20:30:00Z')), '2026-07-20');
});

test('date: addDays across month, year and DST change', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-03-26', 1), '2027-03-27');
  assert.equal(addDays('2026-11-10', 90), '2027-02-08');
});

test('date: isDateString rejects bad dates', () => {
  assert.ok(isDateString('2026-12-08'));
  assert.ok(!isDateString('2026-02-30'));
  assert.ok(!isDateString('08/12/2026'));
});

// A fake database for runDaily: no card yet, the given places, no history.
function fakeDb(places) {
  const logs = [];
  const result = data => ({ data, error: null });
  const chain = rows => {
    const q = {
      select: () => q, eq: () => q, lt: () => q,
      maybeSingle: async () => result(null),
      then: (ok, bad) => Promise.resolve(result(rows)).then(ok, bad)
    };
    return q;
  };
  return {
    logs,
    from: table => {
      if (table === 'source_log') return { upsert: async row => { logs.push(row); return result(null); } };
      return chain(table === 'places' ? places : []);
    }
  };
}

test('daily: no verified place is a failure (409), so n8n sends the email', async () => {
  const { runDaily } = await import('../lib/daily.js');
  const db = fakeDb([place('a', { verification_level: 'checked' })]);
  await assert.rejects(runDaily({ date: D }, { db }), err => err.status === 409 && err.code === 'no_verified_place');
  assert.equal(db.logs.at(-1).success, false);
});

test('daily: food places are never the daily card (14.12.2026)', async () => {
  const { runDaily } = await import('../lib/daily.js');
  const db = fakeDb([place('food1', { category: 'food' }), place('food2', { category: 'food' })]);
  await assert.rejects(runDaily({ date: D }, { db }), err => err.status === 409 && err.code === 'no_verified_place');
});

test('home: today card shows only a place still verified on that date', async () => {
  const { todayCardPlace } = await import('../lib/home.js');
  assert.equal(todayCardPlace(place('a'), D).id, 'a');
  assert.equal(todayCardPlace(place('a', { verification_level: 'checked' }), D), null);
  assert.equal(todayCardPlace(place('a', { last_verified_at: addDays(D, -91) }), D), null);
  assert.equal(todayCardPlace(place('a', { is_blocked: true }), D), null);
  assert.equal(todayCardPlace(null, D), null);
});
