// Languages (25.12.2026): every Hebrew line the visitor may see has a Russian line, and the chat lines are read back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RU } from '../js/lang-ru.js';
import { EN } from '../js/lang-en.js';
import { allKeys } from './i18n-keys.mjs';

test('every visitor line has a Russian translation', () => {
  const missing = [...allKeys()].filter(k => !(k in RU));
  assert.deepEqual(missing, []);
});

test('every visitor line has an English translation, and no English line is left in Hebrew', () => {
  assert.deepEqual([...allKeys()].filter(k => !(k in EN)), []);
  assert.deepEqual(Object.entries(EN).filter(([, v]) => typeof v === 'string' && /[\u0590-\u05FF]/.test(v)).map(([k]) => k), []);
  assert.equal(EN['{n} מקומות']({ n: 1 }), '1 place');
  assert.equal(EN['{n} מקומות']({ n: 4 }), '4 places');
});

test('Russian and English have the same lines', () => {
  assert.deepEqual(Object.keys(EN).sort(), Object.keys(RU).sort());
});

test('no Russian line is left in Hebrew', () => {
  const hebrew = Object.entries(RU).filter(([, v]) => typeof v === 'string' && /[\u0590-\u05FF]/.test(v)).map(([k]) => k);
  assert.deepEqual(hebrew, []);
});

test('Russian plural forms', () => {
  const f = RU['{n} מקומות'];
  assert.equal(f({ n: 1 }), '1 место');
  assert.equal(f({ n: 3 }), '3 места');
  assert.equal(f({ n: 5 }), '5 мест');
  assert.equal(f({ n: 11 }), '11 мест');
  assert.equal(f({ n: 22 }), '22 места');
});

test('the date for the screen reader uses the month form "25 декабря"', () => {
  assert.equal(RU['{weekday}, {day} ב{month}']({ weekday: 'Пятница', day: '25', month: 'Декабрь' }), 'Пятница, 25 декабря');
});

test('placeholders in a Russian line match the Hebrew key', () => {
  const names = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
  const wrong = [...Object.entries(RU), ...Object.entries(EN)].filter(([k, v]) => typeof v === 'string' && names(k) !== names(v)).map(([k]) => k);
  assert.deepEqual(wrong, []);
});
