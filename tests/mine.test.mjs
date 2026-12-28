// "שלי" (28.12.2026): the pure parts of the trip, the deck and the stop choices
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readMine, withStop, withoutStop, earlier, swapped, MAX_STOPS } from '../js/mine.js';
import { moodPlaces, dragAction } from '../js/swipe.js';
import { nearAlternatives } from '../js/trip.js';

test('nothing stored = no consent; damaged text = consent with an empty trip', () => {
  assert.equal(readMine(null), null);
  assert.deepEqual(readMine("{bad"), { trip: [], been: [] });
  assert.deepEqual(readMine(JSON.stringify({ trip: ["a", "a", 3, "b"] })), { trip: ["a", "b"], been: [] });
});

test('the trip holds each place once, and at most MAX_STOPS', () => {
  assert.deepEqual(withStop(['a'], 'a'), ['a']);
  const full = Array.from({ length: MAX_STOPS }, (_, i) => `p${i}`);
  assert.equal(withStop(full, 'x'), full);
  assert.deepEqual(withoutStop(['a', 'b'], 'a'), ['b']);
});

test('one stop earlier, and a swap that never doubles a place', () => {
  assert.deepEqual(earlier(['a', 'b', 'c'], 'c'), ['a', 'c', 'b']);
  assert.deepEqual(earlier(['a', 'b'], 'a'), ['a', 'b']);
  assert.deepEqual(swapped(['a', 'b'], 'a', 'x'), ['x', 'b']);
  assert.deepEqual(swapped(['a', 'b'], 'a', 'b'), ['a', 'b']);
});

test('a mood holds only verified places to visit, never food', () => {
  const places = [
    { id: 1, category: 'nature_parks', verification_level: 'verified' },
    { id: 2, category: 'nature_parks', verification_level: 'checked' },
    { id: 3, category: 'food', verification_level: 'verified', tags: ['family'] },
    { id: 4, category: 'museums', verification_level: 'verified', tags: ['family'] }
  ];
  assert.deepEqual(moodPlaces({ categories: ['nature_parks'] }, places).map(p => p.id), [1]);
  assert.deepEqual(moodPlaces({ tag: 'family' }, places).map(p => p.id), [4]);
});

test('a small drag is a tap; right = trip, left = skip, up = want', () => {
  assert.equal(dragAction(20, 10), null);
  assert.equal(dragAction(120, 0), 'trip');
  assert.equal(dragAction(-120, 0), 'skip');
  assert.equal(dragAction(30, -140), 'want');
});

test('near swaps: verified places to visit, not in the trip, nearest first', () => {
  const stop = { id: 's', lat: 32, lng: 35 };
  const places = [
    stop,
    { id: 'far', lat: 33, lng: 35, category: 'museums', verification_level: 'verified' },
    { id: 'near', lat: 32.01, lng: 35, category: 'museums', verification_level: 'verified' },
    { id: 'food', lat: 32.001, lng: 35, category: 'food', verification_level: 'verified' },
    { id: 'in', lat: 32.002, lng: 35, category: 'museums', verification_level: 'verified' }
  ];
  assert.deepEqual(nearAlternatives(stop, places, ['s', 'in']).map(a => a.place.id), ['near', 'far']);
});

test('"הייתי כאן" entries: one per place, a short sentence only', async () => {
  const { cleanBeen, NOTE_MAX } = await import('../js/mine.js');
  const out = cleanBeen([{ id: 'a', note: 'x'.repeat(500), likes: ['nature', 3] }, { id: 'a' }, { nope: 1 }]);
  assert.equal(out.length, 1);
  assert.equal(out[0].note.length, NOTE_MAX);
  assert.deepEqual(out[0].likes, ['nature']);
});

test('a similar place follows the chosen like, else the same category; never one already used', async () => {
  const { similarPlace } = await import('../js/way.js');
  const likes = [{ id: 'kids', label: 'לילדים', tag: 'family' }];
  const at = { id: 'a', category: 'museums', lat: 32, lng: 35 };
  const places = [at,
    { id: 'm', category: 'museums', verification_level: 'verified', lat: 32.1, lng: 35 },
    { id: 'k', category: 'leisure', tags: ['family'], verification_level: 'verified', lat: 32.5, lng: 35 },
    { id: 'k2', category: 'leisure', tags: ['family'], verification_level: 'checked', lat: 32.01, lng: 35 }];
  assert.equal(similarPlace(at, ['kids'], likes, places, new Set()).place.id, 'k');
  assert.equal(similarPlace(at, [], likes, places, new Set()).place.id, 'm');
  assert.equal(similarPlace(at, [], likes, places, new Set(['m'])), null);
});

test('a passport stamp is on only for a region I was at', async () => {
  const { stamps } = await import('../js/mymap.js');
  const out = stamps([{ id: 'north' }, { id: 'south' }], [{ r: 'south' }], p => p.r);
  assert.deepEqual(out.map(s => s.on), [false, true]);
});
