// Enlarged view and buttons (24.12.2026, Milestone 13 findings)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('a place name is never broken in the middle of a word when a whole word fits', () => {
  assert.match(css, /\.card--today \.card__title \{ font-size: 26px;[^}]*overflow-wrap: break-word/);
  const zoom = css.split('@media (max-width: 319px) {')[1];
  assert.ok(zoom, 'the enlarged view has its own rules');
  assert.match(zoom, /\.today__head \{ flex-direction: column/);
  assert.match(zoom, /\.topbar--region \{ flex-wrap: wrap/);
});

test('the X stays on the screen while a window scrolls', () => {
  assert.match(css, /\.sheet:not\(\.sheet--chat\) > \.close-btn \{ position: sticky/);
  for (const id of ['details', 'surprise-dialog', 'level-info']) {
    assert.match(html, new RegExp(`<dialog id="${id}"[^>]*>\\s*<div class="sheet__handle"[^>]*></div>\\s*<button type="button" class="close-btn"`), id);
  }
});

test('the round chat button has room next to the buttons above the shelf, and keeps its words for screen readers', () => {
  assert.match(css, /\.shelf-tools \{ justify-content: flex-start; padding-inline-end: 54px; \}/);
  assert.match(html, /chat-fab__text">מה עושים היום\?</);
  assert.doesNotMatch(html + css, /chat-bar/);
});
