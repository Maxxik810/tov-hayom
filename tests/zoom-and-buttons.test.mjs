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

test('the chat button sits in its own bar and keeps its words on a phone', () => {
  assert.match(html, /<div class="chat-bar">\s*<button type="button" id="chat-open"/);
  assert.match(css, /\.chat-fab \{ position: static; width: 100%/);
  assert.doesNotMatch(css, /\.chat-fab__text \{ position: absolute/);
});
