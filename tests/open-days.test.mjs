// "פתוח היום / סגור היום" (15.12.2026)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weekday, isOpenOn, openState, cleanOpenDays } from '../js/open-days.js';
import { pickPlace } from '../lib/pick.js';
import { pickFoodNear } from '../js/pair.js';
import { buildPlan } from '../lib/chat.js';

const SUN = '2026-12-20', FRI = '2026-12-18', SAT = '2026-12-19';
const v = (id, extra = {}) => ({ id, is_blocked: false, verification_level: 'verified', last_verified_at: '2026-12-14', ...extra });

test('weekday: Israel date to 0..6', () => {
  assert.equal(weekday(SUN), 0);
  assert.equal(weekday(FRI), 5);
  assert.equal(weekday(SAT), 6);
  assert.equal(weekday('2026-12-15'), 2);
});

test('open state: known days, unknown = no tag and not skipped', () => {
  const negev = v('n', { open_days: [1, 2, 3, 4, 5, 6] });
  assert.equal(isOpenOn(negev, SUN), false);
  assert.equal(openState(negev, SUN), 'closed');
  assert.equal(openState(negev, SAT), 'open');
  assert.equal(isOpenOn(v('x'), SUN), true);
  assert.equal(openState(v('x'), SUN), null);
  assert.deepEqual(cleanOpenDays([6, '0', 9, 0]), [0, 6]);
  assert.equal(cleanOpenDays(null), null);
});

test('daily pick skips a place closed on the card date, also in the fallback', () => {
  const closedSun = v('a', { open_days: [1, 2, 3, 4, 5, 6] });
  const open = v('b', { open_days: [0, 1, 2, 3, 4, 5, 6] });
  // a was never shown, b was shown yesterday: on Sunday a is closed, so b (fallback) is picked
  const shown = new Map([['b', '2026-12-19']]);
  assert.equal(pickPlace([closedSun, open], shown, SUN).id, 'b');
  assert.equal(pickPlace([closedSun, open], shown, '2026-12-21').id, 'a');
  assert.equal(pickPlace([closedSun], new Map(), SUN), null);
});

test('food after: never a food place closed today', () => {
  const park = v('p', { category: 'nature_parks', area: 'ashkelon' });
  const linda = v('f1', { category: 'food', area: 'ashkelon', open_days: [1, 2, 3, 4, 5, 6] });
  assert.equal(pickFoodNear(park, [linda], SUN), null);
  assert.equal(pickFoodNear(park, [linda], SAT).id, 'f1');
});

test('day plan: closed places are left out', () => {
  const rows = [
    v('t', { name: 'תיאטרון', category: 'theaters', area: 'beer_sheva', open_days: [0, 1, 2, 3, 4] }),
    v('m', { name: 'מוזיאון', category: 'museums', area: 'beer_sheva', open_days: [1, 2, 3, 4, 5, 6] }),
    v('k', { name: 'קו', category: 'food', area: 'beer_sheva', open_days: [0, 1, 2, 3, 4] })
  ];
  const sat = buildPlan(rows, 'beer_sheva', SAT);
  assert.deepEqual(sat.visit.map(p => p.id), ['m']);
  assert.deepEqual(sat.food, []);
  const sun = buildPlan(rows, 'beer_sheva', SUN);
  assert.deepEqual(sun.visit.map(p => p.id), ['t']);
  assert.deepEqual(sun.food.map(p => p.id), ['k']);
});

import { pickSurprise, surpriseCandidates } from '../js/shelf-filter.js';
test('surprise: never a place closed today; unknown days count as open', () => {
  const closedSun = v('n', { open_days: [1, 2, 3, 4, 5, 6] });
  const open = v('o', { open_days: [0, 1, 2, 3, 4, 5, 6] });
  const unknown = v('u');
  assert.deepEqual(surpriseCandidates([closedSun, open, unknown], SUN).map(p => p.id), ['o', 'u']);
  for (let i = 0; i < 20; i++) assert.notEqual(pickSurprise([closedSun, open], null, () => i / 20, SUN).id, 'n');
  assert.equal(pickSurprise([closedSun], null, Math.random, SUN), null);
  assert.equal(pickSurprise([closedSun], null, Math.random).id, 'n'); // no date: as before
});
