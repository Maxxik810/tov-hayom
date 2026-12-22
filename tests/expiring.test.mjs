// Weekly email about checks that run out (F45, 22.12.2026)
import test from 'node:test';
import assert from 'node:assert/strict';
import { expiringPlaces, expiryEmail, runExpiring } from '../lib/expiring.js';
import { effectiveLevel } from '../lib/level.js';
import { addDays } from '../lib/date.js';
import handler from '../api/trip.js';

const row = (name, last, more = {}) => ({ id: name, name, area: 'ashdod', opening_hours: '09:00-16:00', verification_level: 'verified', last_verified_at: last, source_url: 'https://example.org/', is_blocked: false, ...more });
const db = rows => ({ from: () => ({ select: () => ({ eq: async () => ({ data: rows, error: null }) }) }) });

test('expiring: the last valid day is the same day as in the badge rule', () => {
  const p = row('א', '2026-12-22');
  const [e] = expiringPlaces([p], '2027-03-10');
  assert.equal(e.valid_until, '2027-03-22');
  assert.equal(effectiveLevel(p, e.valid_until), 'verified');
  assert.equal(effectiveLevel(p, addDays(e.valid_until, 1)), 'checked');
});

test('expiring: two weeks ahead and what already ran out, never blocked or lower levels', () => {
  const rows = [
    row('רחוק', '2026-12-23'), row('קצה', '2026-12-22'), row('פג', '2026-11-01'),
    row('חסום', '2026-11-01', { is_blocked: true }), row('נבדק', '2026-11-01', { verification_level: 'checked' })
  ];
  assert.deepEqual(expiringPlaces(rows, '2027-03-08').map(p => p.name), ['פג', 'קצה']); // 22.3 is exactly 14 days ahead
});

test('expiring: no places means no text, so no email', async () => {
  const r = await runExpiring({ date: '2027-01-03' }, { db: db([row('א', '2026-12-22')]) });
  assert.deepEqual([r.count, r.subject, r.message], [0, '', '']);
});

test('expiring: the email has the source, the hours and what is late', async () => {
  const r = await runExpiring({ date: '2027-03-14' }, { db: db([row('א', '2026-12-22'), row('ב', '2026-11-10')]) });
  assert.equal(r.subject, '[Tov Hayom] 2 מקומות לבדיקה מחדש');
  assert.match(r.message, /1\. ב \(אשדוד\)\nהתוקף נגמר ב-8\.2\.2027/);
  assert.match(r.message, /2\. א \(אשדוד\)\nבתוקף עד 22\.3\.2027/);
  assert.match(r.message, /https:\/\/example\.org\//);
  assert.match(expiryEmail([{ ...row('א', '2026-12-22'), valid_until: '2027-03-22' }], '2027-03-14').subject, /מקום אחד/);
});

test('expiring: bad input is refused, and without the secret nothing is read', async () => {
  await assert.rejects(runExpiring({ x: 1 }, { db: db([]) }));
  await assert.rejects(runExpiring({ date: '2027-02-30' }, { db: db([]) }));
  const res = { headers: {}, setHeader() {}, end(b) { this.body = JSON.parse(b); } };
  await handler({ method: 'POST', query: { action: 'expiring' }, headers: {}, body: {} }, res);
  assert.equal(res.statusCode, 401);
});
