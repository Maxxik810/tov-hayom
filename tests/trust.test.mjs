// "Why trust?" (15.12.2026): the official source and link reach the browser, and only an https link.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toPublicPlace } from '../lib/home.js';

const row = over => ({
  id: 'a', name: 'מוזיאון', category: 'museums', area: 'ashdod', verification_level: 'verified',
  last_verified_at: '2026-12-10', opening_hours: 'א-ה 10:00-16:00', google_place_id: null,
  image_file: null, lat: null, lng: null, nav_address: null, is_blocked: false,
  verification_source: 'האתר הרשמי של המוזיאון', source_url: 'https://example.org/', ...over
});
const day = '2026-12-15';

test('trust: source name and https link reach the browser', () => {
  const p = toPublicPlace(row(), day);
  assert.equal(p.verification_source, 'האתר הרשמי של המוזיאון');
  assert.equal(p.source_url, 'https://example.org/');
});
test('trust: a non-https or empty link is dropped', () => {
  assert.equal(toPublicPlace(row({ source_url: 'http://example.org/' }), day).source_url, null);
  assert.equal(toPublicPlace(row({ source_url: 'javascript:alert(1)' }), day).source_url, null);
  assert.equal(toPublicPlace(row({ source_url: null }), day).source_url, null);
});
test('trust: an empty source name becomes null (shown as "אין לנו מידע")', () => {
  assert.equal(toPublicPlace(row({ verification_source: '  ' }), day).verification_source, null);
});
test('trust: the box uses textContent only and opens the link safely', () => {
  const src = readFileSync(new URL('../js/details.js', import.meta.url), 'utf8');
  const box = src.slice(src.indexOf('export function trustBox'), src.indexOf('async function loadRating'));
  assert.ok(!box.includes('innerHTML'));
  assert.match(box, /rel = 'noopener noreferrer'/);
  assert.match(box, /'למה לסמוך\?'/);
});

test('nav_by_address reaches the browser only as a real true', () => {
  assert.equal(toPublicPlace(row({ nav_by_address: true }), day).nav_by_address, true);
  assert.equal(toPublicPlace(row({ nav_by_address: 'yes' }), day).nav_by_address, false);
  assert.equal(toPublicPlace(row(), day).nav_by_address, false);
});
