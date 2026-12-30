// Temporary events (F64, Milestone 18). Run: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isEvent, isActiveOn, daysLeft, eventTag, eventDatesError, shortDate, fullDate } from '../js/events.js';
import { toPublicPlace } from '../lib/home.js';
import { pickPlace } from '../lib/pick.js';
import { filterShelf, typeChips, EVENTS } from '../js/shelf-filter.js';

const EV = { id: 'e1', name: 'לחצות את הקווים', category: 'museums', area: 'haifa_city', verification_level: 'verified',
  last_verified_at: '2026-12-30', is_blocked: false, starts_on: '2026-08-01', ends_on: '2027-02-27', tags: [], open_days: null };
const PLACE = { ...EV, id: 'p1', name: 'מקום רגיל', starts_on: null, ends_on: null };

test('events: a regular place is never an event, an event has an end date', () => {
  assert.equal(isEvent(PLACE), false);
  assert.equal(isEvent(EV), true);
});

test('events: shown from the start day to the end day, both included, by a simulated date (DoD 4)', () => {
  const ev = { ...EV, starts_on: '2027-01-08', ends_on: '2027-04-30' };
  assert.equal(isActiveOn(ev, '2027-01-07'), false, 'the day before the start');
  assert.equal(isActiveOn(ev, '2027-01-08'), true, 'the start day');
  assert.equal(isActiveOn(ev, '2027-04-30'), true, 'the end day');
  assert.equal(isActiveOn(ev, '2027-05-01'), false, 'the day after');
  assert.equal(isActiveOn(PLACE, '2030-01-01'), true, 'a regular place is always active');
  assert.equal(isActiveOn(ev, ''), false, 'no date: an event is not shown');
});

test('events: the server does not return an event outside its dates', () => {
  const day = d => toPublicPlace(EV, d);
  assert.equal(day('2026-07-31'), null);
  assert.equal(day('2027-02-27').ends_on, '2027-02-27');
  assert.equal(day('2027-02-28'), null);
  const p = toPublicPlace(PLACE, '2027-02-28');
  assert.equal(p.starts_on, null);
  assert.equal(p.ends_on, null);
});

test('events: never picked for the daily card, even when it is the only candidate (DoD 5)', () => {
  assert.equal(pickPlace([EV], new Map(), '2027-01-10'), null);
  assert.equal(pickPlace([EV, PLACE], new Map(), '2027-01-10').id, 'p1');
});

test('events: the tag says "עד 27.2", then counts down in the last 3 days (DoD 7)', () => {
  assert.equal(daysLeft(EV, '2027-02-27'), 0);
  assert.deepEqual(eventTag(EV, '2027-02-20'), { key: 'עד {date}', vars: { date: '27.2' }, hot: false, left: 7 });
  assert.equal(eventTag(EV, '2027-02-25').key, 'עוד {n} ימים');
  assert.equal(eventTag(EV, '2027-02-25').vars.n, 3);
  assert.equal(eventTag(EV, '2027-02-26').key, 'מחר נגמר');
  assert.equal(eventTag(EV, '2027-02-27').key, 'יום אחרון');
  assert.equal(eventTag(EV, '2027-02-28'), null);
  assert.equal(eventTag(PLACE, '2027-02-20'), null);
  assert.equal(shortDate('2027-02-07'), '7.2');
  assert.equal(fullDate('2026-08-01'), '1.8.2026');
});

test('events: the "אירועים" filter shows only events, and the button only when there is one (DoD 6)', () => {
  const indoor = new Set(['museums']);
  const order = ['museums', 'nature_parks'];
  const out = { ...PLACE, id: 'p2', category: 'nature_parks' };
  assert.deepEqual(filterShelf([EV, PLACE], { category: EVENTS }).map(p => p.id), ['e1']);
  assert.ok(typeChips([EV, PLACE, out], { kind: 'visit', area: 'all', order, indoor }).includes(EVENTS));
  assert.ok(!typeChips([PLACE, out], { kind: 'visit', area: 'all', order, indoor }).includes(EVENTS));
});

test('events: admin dates are both or neither, and the end is not before the start (DoD 9)', () => {
  assert.equal(eventDatesError(null, null), null);
  assert.equal(eventDatesError('', ''), null);
  assert.equal(eventDatesError('2027-02-15', null), 'צריך את שני התאריכים, או אף אחד');
  assert.equal(eventDatesError(null, '2027-02-15'), 'צריך את שני התאריכים, או אף אחד');
  assert.equal(eventDatesError('2027-02-15', '2027-02-10'), 'תאריך הסיום לא יכול להיות לפני ההתחלה');
  assert.equal(eventDatesError('2027-02-15', '2027-02-15'), null);
});
