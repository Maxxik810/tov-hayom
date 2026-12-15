// Shelf filter by city and type (15.12.2026)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filterShelf, chipValues } from '../js/shelf-filter.js';

const p = (id, category, area) => ({ id, category, area });
const PLACES = [p('m1', 'museums', 'ashdod'), p('m2', 'museums', 'beer_sheva'), p('t1', 'theaters', 'ashdod'),
  p('h1', 'heritage_sites', 'latrun'), p('f1', 'food', 'ashdod'), p('f2', 'food', 'gedera')];
const ids = list => list.map(x => x.id);

test('shelf: visit shows everything but food; food shows only food', () => {
  assert.deepEqual(ids(filterShelf(PLACES, { kind: 'visit' })), ['m1', 'm2', 't1', 'h1']);
  assert.deepEqual(ids(filterShelf(PLACES, { kind: 'food' })), ['f1', 'f2']);
});
test('shelf: city and type together', () => {
  assert.deepEqual(ids(filterShelf(PLACES, { kind: 'visit', area: 'ashdod' })), ['m1', 't1']);
  assert.deepEqual(ids(filterShelf(PLACES, { kind: 'visit', area: 'ashdod', category: 'museums' })), ['m1']);
  assert.deepEqual(ids(filterShelf(PLACES, { kind: 'visit', area: 'latrun', category: 'museums' })), []);
});
test('shelf: the type is ignored on food', () => {
  assert.deepEqual(ids(filterShelf(PLACES, { kind: 'food', category: 'museums' })), ['f1', 'f2']);
});
test('shelf: chips only for values that have places, in the fixed order', () => {
  const order = ['ashdod', 'nitzanim', 'ashkelon', 'beer_sheva', 'latrun', 'gedera'];
  assert.deepEqual(chipValues(PLACES, 'visit', 'area', order), ['ashdod', 'beer_sheva', 'latrun']);
  assert.deepEqual(chipValues(PLACES, 'food', 'area', order), ['ashdod', 'gedera']);
});
test('shelf: every category has a short chip label', () => {
  const cats = JSON.parse(readFileSync(new URL('../data/categories.json', import.meta.url), 'utf8'));
  assert.ok(cats.every(c => typeof c.short === 'string' && c.short.length > 0));
});
