// "קרוב אליי" (15.12.2026)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, sortByDistance, distanceText } from '../js/near.js';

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
