import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSentence } from '../lib/sentence.js';

const input = { name: 'מוזיאון אשדוד לאמנות', opening_hours: 'א-ה 10:00-18:00' };

test('a sentence about the experience passes', () => {
  const r = checkSentence({ sentence: 'במוזיאון אשדוד לאמנות אפשר לעצור את היום ולהסתובב בין תערוכות.' }, input);
  assert.deepEqual(r, { valid: true, reason: 'ok' });
});

test('a sentence about opening days is rejected', () => {
  const r = checkSentence({ sentence: 'מוזיאון אשדוד לאמנות הפתוח בימי ראשון עד שבת.' }, input);
  assert.equal(r.reason, 'mentions_hours');
});

test('a sentence about opening hours is rejected', () => {
  const r = checkSentence({ sentence: 'אפשר להגיע למוזיאון בשעות הבוקר ולהנות מהאמנות.' }, input);
  assert.equal(r.reason, 'mentions_hours');
});

test('forbidden word still rejected', () => {
  assert.equal(checkSentence({ sentence: 'מקום מומלץ לכל המשפחה באשדוד.' }, input).reason, 'forbidden_word');
});

test('happy tone: one emoji and "!" at the end pass the check', () => {
  assert.equal(checkSentence({ sentence: 'ערב של הצגה מחכה לכם בהיכל התרבות אשקלון 🎭!' }, {}).valid, true);
});

test('"open air" in a park sentence is not about hours', () => {
  const park = { name: 'פארק אשדוד ים', opening_hours: 'כל השבוע 07:00-23:00' };
  const r = checkSentence({ sentence: 'בפארק אשדוד ים אפשר ליהנות מאוויר פתוח ומהליכה נעימה עם המשפחה.' }, park);
  assert.deepEqual(r, { valid: true, reason: 'ok' });
});

test('"the park is open" is still rejected', () => {
  const park = { name: 'פארק אשדוד ים', opening_hours: 'כל השבוע 07:00-23:00' };
  assert.equal(checkSentence({ sentence: 'פארק אשדוד ים פתוח כל השבוע לכל המשפחה.' }, park).reason, 'mentions_hours');
});
