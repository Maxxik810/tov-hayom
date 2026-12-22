// Favorites (22.12.2026, F41): only after a yes, only in the browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { filterShelf, typeChips, surpriseCandidates } from '../js/shelf-filter.js';

const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: k => { store.delete(k); }
};
const { readList, isFavorite, anyFavorite, KEY } = await import('../js/favs.js');
const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('favorites: no key means no yes, and loading the page stores nothing', () => {
  assert.equal(readList(null), null);
  assert.equal(store.size, 0);
  assert.equal(anyFavorite(), false);
  assert.equal(isFavorite('x'), false);
});

test('favorites: the stored text is read safely', () => {
  assert.deepEqual(readList('{"ids":["a","b","a",5,null]}'), ['a', 'b']);
  assert.deepEqual(readList('not json'), []);
  assert.deepEqual(readList('{}'), []);
});

test('favorites: the list is used in one file only, and never next to a request', () => {
  for (const f of readdirSync(new URL('../js/', import.meta.url))) {
    if (f === 'favs.js') continue;
    assert.ok(!read(`js/${f}`).includes(KEY), f);
  }
  assert.doesNotMatch(read('js/favs.js'), /fetch\(|sendBeacon|XMLHttpRequest/);
});

test('favorites: the shelf shows places to visit and to eat together', () => {
  const list = [
    { id: 'm', category: 'museums', area: 'ashdod', verification_level: 'verified', open_days: [0] },
    { id: 'f', category: 'food', area: 'ashdod', verification_level: 'verified', open_days: [1] },
    { id: 'c', category: 'museums', area: 'ashdod', verification_level: 'checked', open_days: [0] }
  ];
  assert.equal(filterShelf(list, { kind: 'all' }).length, 3);
  assert.deepEqual(typeChips(list, { kind: 'all', area: 'all', order: ['museums', 'food'], indoor: new Set() }), ['museums', 'food']);
  // "הפתיעו אותי" from the favorites: verified and open on that day only (20.12.2026 is a Sunday)
  assert.deepEqual(surpriseCandidates(list, '2026-12-20').map(p => p.id), ['m']);
});

test('favorites: the question and the privacy page say where the list is kept', () => {
  assert.match(read('index.html'), /לשמור מועדפים בטלפון הזה\?/);
  assert.match(read('index.html'), /היא לא עוברת למכשיר אחר, ונמחקת אם מנקים את נתוני הדפדפן/);
  assert.match(read('privacy.html'), /<strong>מועדפים:<\/strong> רק אם אישרתם/);
});
