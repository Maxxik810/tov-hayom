// "And then, to eat" (15.12.2026): the food suggestion follows the place the user looks at.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pickFoodNear } from '../js/pair.js';

const food = (id, area, level = 'verified') => ({ id, name: `אוכל ${id}`, category: 'food', area, verification_level: level });
const FOODS = [food('f1', 'ashdod'), food('f2', 'ashdod'), food('f3', 'ashdod'), food('k1', 'ashkelon'), food('x1', 'beer_sheva', 'checked')];
const visit = (id, area) => ({ id, name: `מקום ${id}`, category: 'museums', area, verification_level: 'verified' });

test('pair: suggests a verified food place in the same area only', () => {
  assert.equal(pickFoodNear(visit('p1', 'ashkelon'), FOODS, '2026-12-15').id, 'k1');
  assert.equal(pickFoodNear(visit('p1', 'ashdod'), FOODS, '2026-12-15').area, 'ashdod');
});
test('pair: no verified food place in the area -> no suggestion, no guess', () => {
  assert.equal(pickFoodNear(visit('p1', 'latrun'), FOODS, '2026-12-15'), null);
  assert.equal(pickFoodNear(visit('p1', 'beer_sheva'), FOODS, '2026-12-15'), null); // only "checked" there
});
test('pair: a food place gets no food suggestion', () => {
  assert.equal(pickFoodNear(FOODS[0], FOODS, '2026-12-15'), null);
});
test('pair: same day and place -> same pick; it changes across days', () => {
  const p = visit('p1', 'ashdod');
  assert.equal(pickFoodNear(p, FOODS, '2026-12-15').id, pickFoodNear(p, FOODS, '2026-12-15').id);
  const picks = new Set(Array.from({ length: 10 }, (_, i) => pickFoodNear(p, FOODS, `2026-12-${10 + i}`).id));
  assert.ok(picks.size > 1);
});
test('pair: the row uses textContent only', () => {
  const src = readFileSync(new URL('../js/card.js', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('export function foodRow'), src.indexOf('export const metaText'));
  assert.ok(!fn.includes('innerHTML'));
  assert.match(fn, /'ואחרי זה לאכול'/);
});
