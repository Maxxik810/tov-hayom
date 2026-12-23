// The clean screen (22.12.2026, milestone 10d): "פתוח בשבת", the counter, ready questions, areas with places
import test from 'node:test';
import { isLive } from '../lib/lists.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filterShelf, countText } from '../js/shelf-filter.js';
import { EXAMPLES, pickExamples, planAreas } from '../js/plan.js';
import { fastExtract } from '../lib/chat.js';

const p = (id, category, area, open_days, verification_level = 'verified') => ({ id, category, area, open_days, verification_level });

test('open on Saturday: only a recorded Saturday counts, unknown days do not', () => {
  const list = [p('a', 'museums', 'ashdod', [0, 6]), p('b', 'museums', 'ashdod', [0, 1]), p('c', 'museums', 'ashdod', null)];
  assert.deepEqual(filterShelf(list, { saturday: true }).map(x => x.id), ['a']);
  assert.equal(filterShelf(list, {}).length, 3);
});

test('counter: the place at the start, the last one at the end, and only a number when all are on the screen', () => {
  const at = offset => countText({ total: 20, offset, max: 3000, step: 162 });
  assert.equal(at(0), '1 מתוך 20');
  assert.equal(at(324), '3 מתוך 20');
  assert.equal(at(2999), '20 מתוך 20');
  assert.equal(countText({ total: 20 }), '20 מקומות');
  assert.equal(countText({ total: 1 }), 'מקום אחד');
  assert.equal(countText({ total: 0 }), '');
});

test('ready questions: the code understands each one, without the model', () => {
  // Examples of a region that is not live yet are never shown: no place of it reaches the screen (23.12.2026)
  for (const e of EXAMPLES.filter(isLive)) {
    const r = fastExtract(e.text);
    assert.ok(r, e.text);
    assert.equal(r.category, e.category, e.text);
    assert.equal(r.area, e.area, e.text);
  }
});

test('ready questions: up to three, and only with a verified place', () => {
  const all = EXAMPLES.map((e, i) => p(String(i), e.category, e.area, null));
  assert.equal(pickExamples(all).length, 3);
  assert.deepEqual(pickExamples([p('x', 'museums', 'beer_sheva', null)]).map(e => e.text), ['מוזיאון בבאר שבע']);
  assert.deepEqual(pickExamples([p('x', 'museums', 'beer_sheva', null, 'checked')]), []);
});

test('day plan: an area with no place to visit gets no button', () => {
  const list = [p('a', 'museums', 'ashdod', null), p('f', 'food', 'gedera', null)];
  assert.deepEqual(planAreas(['ashdod', 'nitzanim', 'gedera'], list), ['ashdod']);
});

test('the surprise button stays on the main screen, outside the filters', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.indexOf('id="surprise"') < html.indexOf('class="shelf-tools"'));
  assert.ok(html.indexOf('id="shelf-areas"') > html.indexOf('id="more-filters-box"'));
});
