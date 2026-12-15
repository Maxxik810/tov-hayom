// "מתאים ל" tags (15.12.2026): only known tags reach the browser, in a fixed order
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { knownTags, toPublicPlace } from '../lib/home.js';

test('knownTags: known only, fixed order, no repeats', () => {
  assert.deepEqual(knownTags(['accessible', 'family', 'x', 'family']), ['family', 'accessible']);
  assert.deepEqual(knownTags(null), []);
  assert.deepEqual(knownTags('family'), []);
});

test('toPublicPlace sends tags', () => {
  const row = { id: '1', name: 'א', category: 'museums', area: 'ashdod', verification_level: 'verified',
    last_verified_at: '2026-12-15', is_blocked: false, tags: ['free', 'evil'] };
  assert.deepEqual(toPublicPlace(row, '2026-12-15').tags, ['free']);
});
