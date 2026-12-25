// Every Hebrew line that the visitor pages may show in another language (25.12.2026).
// Used by tests/i18n.test.js and by the review list for the Russian reader.
import { readFileSync, readdirSync } from 'node:fs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const HEB = /[\u0590-\u05FF]/;
const SKIP_JS = new Set(['admin.js']);

export function codeKeys() {
  const keys = new Set();
  for (const f of readdirSync(new URL('../js/', import.meta.url))) {
    if (!f.endsWith('.js') || SKIP_JS.has(f) || f.startsWith('lang-')) continue;
    const s = read(`js/${f}`);
    for (const m of s.matchAll(/\bt\((['"])((?:\\.|(?!\1).)*)\1/g)) if (HEB.test(m[2])) keys.add(m[2].replace(/\\(.)/g, '$1'));
  }
  // The months and days of the calendar page, and the ready questions of the chat
  for (const m of read('js/card.js').matchAll(/const (?:MONTHS|WEEKDAYS) = \[([^\]]*)\]/g)) for (const w of m[1].matchAll(/'([^']+)'/g)) keys.add(w[1]);
  for (const m of read('js/plan.js').matchAll(/text: '([^']+)'/g)) keys.add(m[1]);
  return keys;
}

export function dataKeys() {
  const keys = new Set();
  for (const f of ['categories', 'areas', 'verification-levels', 'tags', 'regions']) {
    for (const item of JSON.parse(read(`data/${f}.json`))) {
      for (const k of ['label', 'short', 'in_label', 'fallback', 'explanation']) if (typeof item[k] === 'string' && HEB.test(item[k])) keys.add(item[k]);
    }
  }
  // Fixed words of the chat answers (lib/chat.js): read back by js/chat-reply.js
  for (const w of ['יש! 🎉 מצאתי לכם מקום מאומת אחד {where}.', 'יש! 🎉 מצאתי לכם מקום מאומת אחד שמתאים {what} {where}.',
    'יש! 🎉 מצאתי לכם {n} מקומות מאומתים {where}. בואו נבחר:', 'יש! 🎉 מצאתי לכם {n} מקומות מאומתים שמתאימים {what} {where}. בואו נבחר:']) keys.add(w);
  for (const w of ['באשדוד והסביבה', 'בסביבה', 'בכמה אזורים', 'לילדים', 'אין לנו המלצה מאומתת לזה', 'באיזה אזור לתכנן לכם יום?',
    'לא מצאנו כאן מקום שהאתר הרשמי שלו כותב שהוא מתאים לילדים. אלה המקומות המאומתים שיש:']) keys.add(w);
  return keys;
}

// Text and readable attributes of a page, as js/i18n.js translatePage reads them
export function pageKeys(file) {
  const s = read(file).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const keys = new Set();
  const body = s.slice(s.indexOf('<body'));
  for (const m of body.matchAll(/>([^<>]+)</g)) { const k = m[1].trim(); if (HEB.test(k)) keys.add(k); }
  for (const m of s.matchAll(/(?:aria-label|placeholder|alt|title)="([^"]*)"/g)) if (HEB.test(m[1])) keys.add(m[1].trim());
  for (const m of s.matchAll(/<meta name="description" content="([^"]*)"/g)) keys.add(m[1]);
  const title = /<title>([^<]*)<\/title>/.exec(s); if (title && HEB.test(title[1])) keys.add(title[1]);
  return keys;
}

export const allKeys = () => new Set([...codeKeys(), ...dataKeys(), ...pageKeys('index.html')]);
