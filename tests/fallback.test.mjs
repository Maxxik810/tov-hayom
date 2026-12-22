// The fixed sentences used when the AI sentence fails (22.12.2026). Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { templateSentence } from '../lib/template.js';
import { checkSentence } from '../lib/sentence.js';
import categories from '../data/categories.json' with { type: 'json' };

const daily = categories.filter(c => c.id !== 'food');

test('fallback: every daily category has its own text, and it passes the checks of an AI sentence', () => {
  assert.equal(new Set(daily.map(c => c.fallback)).size, daily.length);
  for (const c of daily) {
    const place = { name: 'מקום בדוי 69 לבדיקה', category: c.id, area: 'ashdod' };
    const sentence = templateSentence(place);
    assert.equal(sentence, `מקום בדוי 69 לבדיקה: ${c.fallback}`);
    assert.equal(checkSentence({ sentence }, { name: place.name, opening_hours: null }).reason, 'ok');
  }
});
test('fallback: a category without a text keeps the old form', () => {
  assert.equal(templateSentence({ name: 'מקום בדוי', category: 'food', area: 'ashdod' }), 'מקום בדוי, מקום אוכל באשדוד');
});
test('fallback: the card knows both forms, so no AI note is shown', () => {
  const src = readFileSync(new URL('../js/card.js', import.meta.url), 'utf8');
  assert.match(src, /`\$\{place\.name\}: \$\{text\}`/);
  assert.match(src, /areaInLabel\(place\.area\)/);
});
