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

// ---------- "יום גשום" (15.12.2026) ----------
import { typeChips, RAINY } from '../js/shelf-filter.js';
const INDOOR = new Set(['museums', 'theaters', 'leisure', 'food']);
const ORDER = ['museums', 'nature_parks', 'theaters', 'heritage_sites', 'leisure', 'food'];
const MORE = [...PLACES, p('n1', 'nature_parks', 'ashdod')];

test('rainy: an option only; "all" still shows outdoor places', () => {
  assert.deepEqual(ids(filterShelf(MORE, { kind: 'visit', indoor: INDOOR })), ['m1', 'm2', 't1', 'h1', 'n1']);
  assert.deepEqual(ids(filterShelf(MORE, { kind: 'visit', category: RAINY, indoor: INDOOR })), ['m1', 'm2', 't1']);
});
test('rainy: together with a city', () => {
  assert.deepEqual(ids(filterShelf(MORE, { kind: 'visit', area: 'ashdod', category: RAINY, indoor: INDOOR })), ['m1', 't1']);
});
test('type chips: only types in the chosen city, rainy only when it changes something', () => {
  assert.deepEqual(typeChips(MORE, { kind: 'visit', area: 'ashdod', order: ORDER, indoor: INDOOR }), ['museums', 'nature_parks', 'theaters', RAINY]);
  assert.deepEqual(typeChips(MORE, { kind: 'visit', area: 'latrun', order: ORDER, indoor: INDOOR }), ['heritage_sites']);
  assert.deepEqual(typeChips(MORE, { kind: 'food', area: 'all', order: ORDER, indoor: INDOOR }), []);
});
test('rainy: every category says indoor or not', () => {
  const cats = JSON.parse(readFileSync(new URL('../data/categories.json', import.meta.url), 'utf8'));
  assert.ok(cats.every(c => typeof c.indoor === 'boolean'));
});
