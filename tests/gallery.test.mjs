// Several photos for a place (22.12.2026, F46)
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const credits = JSON.parse(readFileSync(new URL('../data/image-credits.json', import.meta.url), 'utf8'));
const withMore = Object.entries(credits).filter(([, c]) => c.more);

test('photos: at least five places have two or three', () => {
  assert.ok(withMore.length >= 5);
  for (const [file, c] of withMore) assert.ok(c.more.length >= 1 && c.more.length <= 2, file);
});

test('photos: every extra photo exists and has an author, a free license and a source', () => {
  for (const [, c] of withMore) {
    for (const file of c.more) {
      assert.ok(existsSync(new URL(`../img/places/${file}`, import.meta.url)), file);
      const credit = credits[file];
      assert.ok(credit?.author, file);
      assert.match(credit.license, /^(CC BY(-SA)? \d\.\d|CC0)$/, file);
      assert.match(credit.source_url, /^https:\/\/commons\.wikimedia\.org\//, file);
      assert.ok(!credit.stock && !credit.illustration && !credit.more, file);
    }
  }
});

test('photos: a cropped photo says that it was edited', () => {
  assert.equal(credits['latrun-yad-lashiryon-2.jpg'].edited, true);
});

test('photos: a photo with no credit is not shown', async () => {
  const src = readFileSync(new URL('../js/lists.js', import.meta.url), 'utf8');
  assert.match(src, /placePhotos[^\n]*filter\(f => imageCredit\(f\)\)/);
});
