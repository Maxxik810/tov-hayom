// Phone feel (22.12.2026, milestone 10c): pull to close, install, status bar, touch
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { shouldClose } from '../js/sheet.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const css = read('css/style.css');

test('pull to close: far enough or a quick flick closes, a small or slow pull goes back', () => {
  assert.equal(shouldClose({ distance: 200, height: 600, speed: 0 }), true);
  assert.equal(shouldClose({ distance: 60, height: 600, speed: 0.9 }), true);
  assert.equal(shouldClose({ distance: 100, height: 600, speed: 0.1 }), false);
  assert.equal(shouldClose({ distance: 10, height: 600, speed: 2 }), false);
});

test('install: the manifest is valid and every icon file has the size it says', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  assert.equal(m.dir, 'rtl');
  for (const icon of m.icons) {
    const png = readFileSync(new URL(`../${icon.src}`, import.meta.url));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
  }
  assert.ok(m.icons.some(i => i.purpose === 'maskable'));
  assert.ok(existsSync(new URL('../img/app/apple-touch-icon.png', import.meta.url)));
});

test('visitor pages: manifest, status bar colour and camera area, and zoom is never blocked', () => {
  for (const f of ['index.html', 'accessibility.html', 'privacy.html']) {
    const html = read(f);
    assert.match(html, /rel="manifest"/, f);
    assert.match(html, /name="theme-color"/, f);
    assert.match(html, /viewport-fit=cover/, f);
    assert.doesNotMatch(html, /user-scalable|maximum-scale/, f);
  }
});

test('touch: every hover style is only for a real pointer', () => {
  for (const line of css.split(/\r?\n/)) {
    if (line.includes(':hover')) assert.match(line, /@media \(hover: hover\) and \(pointer: fine\)/, line);
  }
});
