// "קרוב אליי" (15.12.2026)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, sortByDistance, distanceText, mixFirst, rangeSteps } from '../js/near.js';
import { pickFoodNear } from '../js/pair.js';

const ashdodArt = { id: 'art', lat: 31.7917566, lng: 34.6379752 };
const negev = { id: 'negev', lat: 31.2412684, lng: 34.788947 };
const latrun = { id: 'latrun', lat: 31.8380778, lng: 34.9801991 };
const noCoords = { id: 'x', lat: null, lng: null };

test('distance: Ashdod to Beer Sheva is about 62 km in a straight line', () => {
  const km = distanceKm(ashdodArt, negev);
  assert.ok(km > 58 && km < 66, String(km));
  assert.equal(Math.round(distanceKm(ashdodArt, ashdodArt)), 0);
});

test('sort: near to far, places without coordinates last, input not changed', () => {
  const input = [noCoords, negev, latrun, ashdodArt];
  const me = { lat: 31.80, lng: 34.65 }; // Ashdod
  const { list, km } = sortByDistance(input, me);
  assert.deepEqual(list.map(p => p.id), ['art', 'latrun', 'negev', 'x']);
  assert.equal(km.has('x'), false);
  assert.deepEqual(input.map(p => p.id), ['x', 'negev', 'latrun', 'art']);
});

test('sort without location keeps the order', () => {
  const { list, km } = sortByDistance([negev, ashdodArt], null);
  assert.deepEqual(list.map(p => p.id), ['negev', 'art']);
  assert.equal(km.size, 0);
});

test('distance text', () => {
  assert.equal(distanceText(0.4), 'פחות מק"מ ממך');
  assert.equal(distanceText(3.6), 'כ-4 ק"מ ממך');
  assert.equal(distanceText(undefined), '');
});

// "הכי קרובים אליך" (22.12.2026, F42)
const P = (id, category) => ({ id, category });
const kmOf = o => new Map(Object.entries(o));

test('nearest: the first three are different types with food among them, the rest near to far', () => {
  const list = [P('m1', 'museums'), P('m2', 'museums'), P('n', 'nature_parks'), P('t', 'theaters'), P('f', 'food')];
  const km = kmOf({ m1: 0.4, m2: 0.5, n: 1, t: 1.1, f: 1.2 });
  assert.deepEqual(mixFirst(list, km).map(p => p.id), ['m1', 'n', 'f', 'm2', 't']);
});

test('nearest: a far place never jumps to the front, and nothing is lost', () => {
  const list = [P('m1', 'museums'), P('m2', 'museums'), P('f', 'food'), P('x', 'leisure')];
  const km = kmOf({ m1: 1, m2: 2, f: 20 }); // x has no point
  assert.deepEqual(mixFirst(list, km).map(p => p.id), ['m1', 'm2', 'f', 'x']);
  assert.deepEqual(mixFirst([], new Map()), []);
});

test('distances: only steps that add places, never one that holds everything', () => {
  const places = ['a', 'b', 'c', 'd'].map(id => P(id, 'food'));
  assert.deepEqual(rangeSteps(places, kmOf({ a: 3, b: 25, c: 45, d: 90 })), [{ max: 10, count: 1 }, { max: 30, count: 2 }, { max: 50, count: 3 }]);
  assert.deepEqual(rangeSteps(places, kmOf({ a: 60, b: 61, c: 62, d: 63 })), []);
  assert.deepEqual(rangeSteps(places, kmOf({ a: 1, b: 2, c: 3, d: 4 })), []);
  assert.deepEqual(rangeSteps(places, kmOf({ a: 1, b: 2, c: 3, d: 4 }), 10), [{ max: 10, count: 4 }]); // the chosen one stays
});

test('and then, to eat: the nearest open food place, also from another area, up to 20 km', () => {
  const food = (id, area, lat, lng, open_days = [0, 1, 2, 3, 4, 5, 6]) => ({ id, category: 'food', area, lat, lng, verification_level: 'verified', open_days });
  const place = { id: 'p', category: 'museums', area: 'latrun', lat: 31.80, lng: 34.90 };
  const far = food('far', 'latrun', 31.80, 35.00), near = food('near', 'gedera', 31.80, 34.88), closed = food('closed', 'gedera', 31.80, 34.89, [6]);
  assert.equal(pickFoodNear(place, [far, near, closed], '2026-12-20').id, 'near'); // a Sunday
  assert.equal(pickFoodNear(place, [food('b', 'latrun', 31.2, 34.8)], '2026-12-20'), null);
});
