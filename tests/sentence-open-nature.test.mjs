// Open nature is not opening hours, and the second try learns from the first (22.12.2026). Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSentence, generateSentence, sentenceForPlace } from '../lib/sentence.js';

const place = { name: 'פארק לכיש, טיילת חי-לכיש', category: 'nature_parks', area: 'ashdod', opening_hours: 'כל יום 06:00-23:00, כניסה חופשית', verification_level: 'verified' };
const reason = sentence => checkSentence({ sentence }, place).reason;

test('open air and open nature are allowed, in every form', () => {
  for (const s of ['בואו לנשום אוויר פתוח בפארק לכיש 🌳!', 'בואו לטייל באוויר הפתוח בפארק לכיש 🌳!', 'בואו ליהנות מהטבע הפתוח בפארק לכיש 🌳!',
    'בואו לטייל במרחבים פתוחים וירוקים בפארק לכיש 🌳!', 'בואו לטייל לאורך מימי הנחל בפארק לכיש 🌳!', 'בואו לפארק לכיש, טיילת חי-לכיש, להליכה נעימה 🌳!']) {
    assert.equal(reason(s), 'ok', s);
  }
});
test('opening hours and days are still rejected', () => {
  for (const s of ['הפארק פתוח לכולם, בואו 🌳!', 'הפארק הפתוח מחכה לכם 🌳!', 'השטח הפתוח נגיש כל השבוע 🌳!', 'בואו לפארק בימי שישי 🌳!', 'בואו לפארק, ימי הקיץ נהדרים 🌳!',
    'בואו לפארק מימי ראשון 🌳!', 'בואו לפארק בשבת 🌳!', 'בואו לפארק בשעות הבוקר 🌳!', 'באוויר הפתוח, והפארק פתוח 🌳!']) {
    assert.equal(reason(s), 'mentions_hours', s);
  }
});
test('the second try gets the reason, and the log keeps the rejected sentence', async () => {
  const seen = [];
  const r = await sentenceForPlace(place, async (input, previous) => {
    seen.push(previous);
    return { valid: false, reason: 'mentions_hours', output: { sentence: 'הפארק פתוח\nתמיד' } };
  });
  assert.deepEqual(seen, [null, 'mentions_hours']);
  assert.equal(r.source, 'template');
  assert.equal(r.reason, 'mentions_hours: "הפארק פתוח תמיד", mentions_hours: "הפארק פתוח תמיד"');
});
test('after a sentence about hours, the hours are not sent again and the instruction says why', async () => {
  const realFetch = globalThis.fetch;
  const realKey = process.env.GEMINI_API_KEY;
  const bodies = [];
  process.env.GEMINI_API_KEY = 'test-key';
  globalThis.fetch = async (url, o) => {
    bodies.push(JSON.parse(o.body));
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"sentence":"בואו לטייל בפארק לכיש 🌳!"}' }] } }] }));
  };
  try {
    const input = { name: place.name, opening_hours: place.opening_hours };
    await generateSentence(input);
    await generateSentence(input, 'mentions_hours');
    assert.equal(input.opening_hours, place.opening_hours);
  } finally {
    globalThis.fetch = realFetch;
    if (realKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = realKey;
  }
  const sent = bodies.map(b => JSON.parse(b.contents[0].parts[0].text));
  assert.equal(sent[0].opening_hours, place.opening_hours);
  assert.equal(sent[1].opening_hours, undefined);
  assert.match(bodies[1].systemInstruction.parts[0].text, /הניסיון הקודם נפסל/);
  assert.doesNotMatch(bodies[0].systemInstruction.parts[0].text, /הניסיון הקודם נפסל/);
});
test('underwater ("תת-ימי") is not days: the two sentences rejected for Eilat on 23.12.2026', () => {
  const eilat = { name: 'המצפה התת-ימי באילת' };
  for (const s of ['בואו ליהנות מחוויה של כיף ופנאי לכל המשפחה במצפה התת-ימי באילת שבאזור אילת והערבה 🎉!',
    'בואו ליהנות מחוויה של כיף ופנאי עם כל המשפחה במצפה התת-ימי באילת שבאזור אילת והערבה 🎉!', 'בואו למצפה התת־ימי באילת 🎉!']) {
    assert.equal(checkSentence({ sentence: s }, eilat).reason, 'ok', s);
  }
  assert.equal(checkSentence({ sentence: 'בואו למצפה התת-ימי בימי שישי 🎉!' }, eilat).reason, 'mentions_hours');
});

test('"המוזיאון הימי" (the maritime museum in Haifa) is not days, and "בימי" still is', () => {
  const sea = { name: 'המוזיאון הימי הלאומי' };
  assert.equal(checkSentence({ sentence: 'בואו להפסקה שקטה במוזיאון הימי הלאומי בחיפה 🚢!' }, sea).reason, 'ok');
  assert.equal(checkSentence({ sentence: 'המוזיאון הימי הלאומי מחכה לכם לזמן נעים ביחד 🚢!' }, sea).reason, 'ok');
  assert.equal(checkSentence({ sentence: 'בואו למוזיאון הימי הלאומי בימי שישי 🚢!' }, sea).reason, 'mentions_hours');
});
