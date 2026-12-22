// Tests for a stable daily sentence: numbers in a place name, and one more try. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSentence, sentenceForPlace } from '../lib/sentence.js';

const place = { name: 'גבעה 69 ביער חסה', category: 'nature_parks', area: 'ashdod', opening_hours: 'שטח פתוח', verification_level: 'verified' };
const check = (sentence, name = place.name) => checkSentence({ sentence }, { name, opening_hours: 'שטח פתוח' });
const good = { valid: true, reason: 'ok', output: { sentence: ' בואו לנשום אוויר בגבעה 69! ' } };
const bad = reason => ({ valid: false, reason, output: null });
// A fake model: returns the results one after the other and counts the calls
function fake(...results) {
  const run = async () => results[run.calls++];
  run.calls = 0;
  return run;
}

test('a number from the place name is allowed, with or without the full name', () => {
  assert.equal(check('בואו לנשום אוויר בגבעה 69 ביער חסה שבאשדוד 🌳!').valid, true);
  assert.equal(check('בואו לנשום אוויר בגבעה 69 🌳!').valid, true);
});
test('any other number is still rejected', () => {
  for (const s of ['בואו לגבעה 69, רק 20 שקלים!', 'בואו לגבעה, רק 69 שקלים!', 'בואו לגבעה 690 ביער!', 'בואו לגבעה 70 ביער!']) {
    assert.equal(check(s).reason, 'number_not_in_hours', s);
  }
  assert.equal(check('בואו לפארק, רק 69 שקלים!', 'פארק לדוגמה').reason, 'number_not_in_hours');
});
test('first try fails, second succeeds: the AI sentence is used', async () => {
  const gen = fake(bad('timeout'), good);
  assert.deepEqual(await sentenceForPlace(place, gen), { sentence: 'בואו לנשום אוויר בגבעה 69!', source: 'ai', reason: 'ok' });
  assert.equal(gen.calls, 2);
});
test('first try succeeds: one call only', async () => {
  const gen = fake(good, good);
  await sentenceForPlace(place, gen);
  assert.equal(gen.calls, 1);
});
test('both tries fail: the template, and both reasons in the log', async () => {
  const gen = fake(bad('timeout'), bad('mentions_hours'), good);
  const r = await sentenceForPlace(place, gen);
  assert.equal(r.source, 'template');
  assert.equal(r.reason, 'timeout, mentions_hours');
  assert.equal(gen.calls, 2);
});
test('no key: no second try', async () => {
  const gen = fake(bad('no_key'), good);
  assert.equal((await sentenceForPlace(place, gen)).source, 'template');
  assert.equal(gen.calls, 1);
});
