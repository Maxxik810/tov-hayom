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

test('dark mode: on every visitor page, only by the device setting, and not on the admin screen', () => {
  for (const f of ['index.html', 'accessibility.html', 'privacy.html']) {
    const html = read(f);
    assert.match(html, /href="css\/dark\.css" media="\(prefers-color-scheme: dark\)"/, f);
    assert.ok(html.indexOf('css/dark.css') > html.indexOf('css/style.css'), f);
  }
  assert.doesNotMatch(read('admin.html'), /dark\.css/);
});

test('dark mode: main text pairs reach a contrast of 4.5', () => {
  const dark = read('css/dark.css');
  const v = name => dark.match(new RegExp(`--${name}: (#[0-9A-F]{6})`))[1];
  const lum = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const bg of ['bg', 'surface', 'muted-bg', 'success-bg', 'blue-tint', 'error-bg']) {
    for (const fg of ['text', 'text-2']) assert.ok(ratio(v(fg), v(bg)) >= 4.5, `${fg} on ${bg}`);
  }
  for (const fg of ['blue', 'blue-text', 'muted']) assert.ok(ratio(v(fg), v('surface')) >= 4.5, fg);
});
