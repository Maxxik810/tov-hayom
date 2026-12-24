// The chat button can be moved (24.12.2026)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { keepInside } from '../js/drag.js';
const box = { width: 48, height: 48, screenWidth: 390, screenHeight: 844, topLimit: 54 };

test('drag: the button stays inside the screen and below the header', () => {
  assert.deepEqual(keepInside({ left: 100, top: 300 }, box), { left: 100, top: 300 });
  assert.deepEqual(keepInside({ left: -50, top: -50 }, box), { left: 8, top: 62 });
  assert.deepEqual(keepInside({ left: 999, top: 999 }, box), { left: 334, top: 788 });
});

test('drag: a very small screen does not push it out', () => {
  assert.deepEqual(keepInside({ left: 10, top: 10 }, { ...box, screenWidth: 50, screenHeight: 90 }), { left: 8, top: 62 });
});

test('drag: the place is not saved and not sent', () => {
  const src = readFileSync(new URL('../js/drag.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /localStorage|sessionStorage|fetch|cookie/);
});
