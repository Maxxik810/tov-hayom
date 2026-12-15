// Small WebP copies for every place photo (Lighthouse, 15.12.2026)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { imageSrcset, WIDTHS } from '../js/card.js';

test('srcset points to the 320, 480, 720 and 960 WebP copies', () => {
  assert.equal(
    imageSrcset('tel-beer-sheva.jpg'),
    'img/places/320/tel-beer-sheva.webp 320w, img/places/480/tel-beer-sheva.webp 480w, ' +
    'img/places/720/tel-beer-sheva.webp 720w, img/places/960/tel-beer-sheva.webp 960w'
  );
});

test('every photo in img/places has all small copies', () => {
  const files = readdirSync('img/places').filter(f => /\.(jpg|webp)$/.test(f));
  assert.ok(files.length > 0);
  for (const f of files) {
    const stem = f.replace(/\.(jpg|webp)$/, '');
    for (const w of WIDTHS) {
      assert.ok(existsSync(`img/places/${w}/${stem}.webp`), `missing ${w}/${stem}.webp`);
    }
  }
});
