// The opening screen (22.12.2026): the calendar page, the trust strip and the dice
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calendarParts } from '../js/card.js';

const card = readFileSync(new URL('../js/card.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('calendar page: month, day and weekday of the Israel date', () => {
  assert.deepEqual(calendarParts('2026-12-22'), { day: '22', month: 'דצמבר', weekday: 'יום שלישי' });
  assert.deepEqual(calendarParts('2027-01-02'), { day: '2', month: 'ינואר', weekday: 'שבת' });
});

test('calendar page: no valid date, no page', () => {
  for (const bad of ['', null, undefined, '22.12.2026', '2026-13-01']) assert.equal(calendarParts(bad), null);
});

test('trust strip: the source shows only when it is recorded, and the full date text is there', () => {
  const fn = card.slice(card.indexOf('function trustStrip'), card.indexOf('// "מתאים ל"'));
  assert.match(fn, /if \(place\.verification_source\)/);
  assert.match(fn, /נבדק/);
  assert.match(fn, /לאחרונה/);
  assert.doesNotMatch(fn, /innerHTML/);
});

test('dice: every dice on the page is drawn, and both dice exist', () => {
  // The main button is a deck of cards (28.12.2026); its yellow card carries the dice again (Max, 28.12), plus the surprise window
  // The main button became a deck of cards (28.12.2026, new look stage 1): the dice stay in the surprise window
  assert.equal(html.match(/href="#die-five"/g).length, 3);
  assert.equal(html.match(/href="#die-three"/g).length, 3);
  assert.match(html, /id="die-five"/);
  assert.match(html, /id="die-three"/);
});
