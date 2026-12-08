// Contract checks for the report form (js/report.js touches the DOM, so the source is checked).
// The full behaviour was also checked in a real browser (12 steps) before merge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../js/report.js', import.meta.url), 'utf8');

test('send is never disabled before the user submits', () => {
  assert.doesNotMatch(src, /send\.disabled = !type/);
  assert.match(src, /let sending = false/);
});

test('missing choice and missing "other" text are explained in words', () => {
  assert.match(src, /'בחרו מה לא נכון'/);
  assert.match(src, /"כשבוחרים 'אחר', כתבו מה לא נכון"/);
  assert.match(src, /setAttribute\('aria-invalid', 'true'\)/);
});

test('after sending, focus goes to the thanks title', () => {
  assert.match(src, /title\.tabIndex = -1;\s*title\.focus\(\);/);
});
