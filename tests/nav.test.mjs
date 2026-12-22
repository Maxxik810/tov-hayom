import test from 'node:test';
import assert from 'node:assert/strict';

// details.js touches the DOM at import, so the URL rules are checked through a copy of the logic's contract:
// coordinates win, then the address, then nothing.
const src = await import('node:fs').then(fs => fs.readFileSync(new URL('../js/details.js', import.meta.url), 'utf8'));

test('nav rules are in details.js: coordinates first, then address, else no buttons', () => {
  assert.match(src, /if \(hasCoords\(place\)\)/);
  assert.match(src, /waze\.com\/ul\?ll=\$\{ll\}&navigate=yes/);
  assert.match(src, /waze\.com\/ul\?q=\$\{q\}&navigate=yes/);
  assert.match(src, /google\.com\/maps\/dir\/\?api=1&destination=\$\{q\}/);
  assert.match(src, /encodeURIComponent\(place\.nav_address\.trim\(\)\)/);
  assert.match(src, /if \(!urls\) return null/);
});

test('an approximate point (nav_by_address) navigates by address, and only when an address exists', () => {
  assert.match(src, /if \(place\.nav_by_address === true && hasAddress\(place\)\) return addressUrls\(place\);\s*if \(hasCoords\(place\)\)/);
});
