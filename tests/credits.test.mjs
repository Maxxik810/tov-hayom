import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const credits = JSON.parse(fs.readFileSync('data/image-credits.json', 'utf8'));
const main = fs.readFileSync('js/main.js', 'utf8');

test('credits: only a Pexels photo is credited to Pexels, and a Commons photo has a license and an author', () => {
  assert.match(main, /c\.stock && \/pexels\\\.com\/\.test\(c\.source_url\)/);
  for (const [file, c] of Object.entries(credits)) {
    if (c.illustration || /pexels\.com/.test(c.source_url)) continue;
    assert.match(c.source_url, /^https:\/\/commons\.wikimedia\.org\//, file);
    assert.match(c.license, /^(CC BY(-SA)? \d\.\d|CC0|Public domain|Attribution)/, file);
    assert.ok(c.author.trim(), file);
  }
});
