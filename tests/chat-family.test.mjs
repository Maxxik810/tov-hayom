// "משהו לילדים" in the chat (23.12.2026): places with the family tag. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { runChat, wantsFamily, fastExtract, NO_FAMILY_INFO } from '../lib/chat.js';
import { israelToday } from '../lib/date.js';

const today = israelToday();
let n = 0;
const place = (name, category, area, tags = []) => ({
  id: `33333333-3333-4333-8333-${String(++n).padStart(12, '0')}`, name, category, area, tags, verification_level: 'verified', last_verified_at: today,
  opening_hours: null, google_place_id: null, image_file: null, lat: null, lng: null, is_blocked: false, open_days: null
});
const ROWS = [
  place('מוזיאון הכוכב', 'museums', 'ashdod', ['family']), place('מוזיאון השקט', 'museums', 'ashdod', ['accessible']),
  place('פארק הגל', 'nature_parks', 'ashdod', ['family', 'free']), place('בית קפה', 'food', 'ashdod'),
  place('תל הרוח', 'heritage_sites', 'beer_sheva', ['family']), place('מוזיאון המדבר', 'museums', 'beer_sheva'), place('מסעדת גדרה', 'food', 'gedera')
];
const db = { from: () => ({ select: () => ({ eq: (a, x) => ({ eq: async (b, y) => ({ data: ROWS.filter(r => r[a] === x && r[b] === y), error: null }) }) }) }) };
async function ask(message, request) {
  let calls = 0;
  const res = await runChat({ message }, { db, extract: async () => { calls++; return { request }; } });
  return { res, calls, names: res.places?.map(p => p.name).sort() };
}
const req = o => ({ understood: true, category: null, area: null, keywords: [], out_of_area: false, food: false, ...o });

test('family: which messages ask for children', () => {
  for (const m of ['משהו לילדים באשדוד', 'לאן לקחת את הילדים', 'טיול עם המשפחה', 'בילוי משפחתי', 'עם הנכדים', 'מקום לילד בן 5', 'משהו שלילדים יהיה כיף']) assert.equal(wantsFamily(m), true, m);
  for (const m of ['ערב בלי הילדים', 'משהו לא לילדים', 'ללא ילדים', 'מוזיאון באשדוד', '']) assert.equal(wantsFamily(m), false, m);
});

test('family: a simple request is answered by the code, only with the tag, never a cafe', async () => {
  const { res, calls, names } = await ask('משהו לילדים באשדוד');
  assert.equal(calls, 0);
  assert.deepEqual(names, ['מוזיאון הכוכב', 'פארק הגל']);
  assert.equal(res.reply, 'יש! 🎉 מצאתי לכם 2 מקומות מאומתים שמתאימים לילדים באשדוד. בואו נבחר:');
  assert.deepEqual((await ask('משהו לילדים')).names, ['מוזיאון הכוכב', 'פארק הגל', 'תל הרוח']);
});

test('family: with a kind of place, and in other words', async () => {
  assert.deepEqual((await ask('מוזיאון לילדים באשדוד')).names, ['מוזיאון הכוכב']);
  const { calls, names } = await ask('לאן לקחת את הילדים בבאר שבע', req({ area: 'beer_sheva', keywords: ['ילדים', 'אטרקציות'] }));
  assert.equal(calls, 1);
  assert.deepEqual(names, ['תל הרוח']);
});

test('family: no tag means no information, and the reply says so', async () => {
  const { res, names } = await ask('מוזיאון לילדים בבאר שבע');
  assert.equal(res.reply, NO_FAMILY_INFO);
  assert.deepEqual(names, ['מוזיאון המדבר']);
});

test('family: food, another city, a wish we do not have, and "without children" work as before', async () => {
  assert.deepEqual((await ask('מסעדה לילדים באשדוד')).names, ['בית קפה']);
  assert.deepEqual((await ask('משהו לילדים באילת', req({ out_of_area: true }))).names, []);
  assert.equal((await ask('סקי לילדים', req({ keywords: ['סקי', 'ילדים'] }))).res.understood, false);
  assert.ok((await ask('ערב בלי הילדים באשדוד', req({ area: 'ashdod', keywords: ['ערב'] }))).names.includes('בית קפה'));
  assert.equal(fastExtract('ערב בלי הילדים באשדוד'), null);
});

test('family: "activity with the children" is not only the leisure kind', async () => {
  assert.deepEqual((await ask('רעיון לפעילות עם הילדים באשדוד', req({ category: 'leisure', area: 'ashdod', keywords: ['פעילות'] }))).names, ['מוזיאון הכוכב', 'פארק הגל']);
});

test('a city from our list wins when the model says "another area"', async () => {
  assert.deepEqual((await ask('מקום למשפחה עם נכדים ליד באר שבע', req({ out_of_area: true }))).names, ['תל הרוח']);
  assert.deepEqual((await ask('לאן אפשר לקחת ילדים באילת', req({ out_of_area: true }))).names, []);
});
