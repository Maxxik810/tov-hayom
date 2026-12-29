// Food type and kosher (24.12.2026, F52)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filterShelf, foodChips, tagChips } from '../js/shelf-filter.js';
import { knownTags } from '../lib/home.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const all = JSON.parse(read('data/tags.json'));
const order = all.filter(t => t.group === 'food').map(t => t.id);
const general = all.filter(t => !t.group).map(t => t.id);
const places = [
  { id: 'a', category: 'food', area: 'jerusalem', tags: ['food_meat', 'kosher'], open_days: [0, 1] },
  { id: 'b', category: 'food', area: 'jerusalem', tags: ['food_world', 'food_special', 'kosher'], open_days: [0, 6] },
  { id: 'c', category: 'food', area: 'ashdod', tags: ['food_fish'], open_days: [6] },
  { id: 'd', category: 'museums', area: 'ashdod', tags: ['family'], open_days: [6] }
];
const ids = o => filterShelf(places, { kind: 'food', ...o }).map(p => p.id);

test('five food types, and the general tags stay as they were', () => {
  assert.equal(order.length, 5);
  assert.deepEqual(general, ['family', 'free', 'accessible']);
});

test('filter by type, by kosher and by both', () => {
  assert.deepEqual(ids({}), ['a', 'b', 'c']);
  assert.deepEqual(ids({ food: 'food_special' }), ['b']);
  assert.deepEqual(ids({ kosher: true }), ['a', 'b']);
  assert.deepEqual(ids({ food: 'food_fish', kosher: true }), []);
  assert.deepEqual(ids({ kosher: true, saturday: true }), ['b']);
});

test('the types appear only after "אוכל", and only with a place in the city', () => {
  assert.deepEqual(foodChips(places, { kind: 'visit', area: 'all', order }), []);
  assert.deepEqual(foodChips(places, { kind: 'all', area: 'all', order }), []);
  assert.deepEqual(foodChips(places, { kind: 'food', area: 'jerusalem', order }), ['food_meat', 'food_world', 'food_special']);
  assert.deepEqual(tagChips(places, { kind: 'food', area: 'all', category: 'all', indoor: new Set(), order: general }), []);
});

test('the server sends the new tags, and the table allows exactly the known ones', () => {
  assert.deepEqual(knownTags(['kosher', 'food_fish', 'x']), ['food_fish', 'kosher']);
  // The newest change of the check (29.12.2026: takeaway) must match the list too
  for (const f of ['supabase/schema.sql', 'supabase/north-haifa-2026-12-29.sql']) {
    const list = read(f).match(/tags <@ array\[([\s\S]*?)\]/)[1].match(/[a-z_]+/g);
    assert.deepEqual(list, all.map(t => t.id), f);
  }
});

test('the approved table: 35 places, each with 1 or 2 types; Minato is not kosher', () => {
  const rows = [...read('supabase/food-tags-2026-12-24.sql').matchAll(/^ {2}\('(.+)', array\[(.+)\]::text\[\]\)/gm)]
    .map(m => [m[1].replaceAll("''", "'"), m[2].replaceAll("'", '').split(',')]);
  assert.equal(rows.length, 35);
  assert.ok(rows.some(r => r[0] === 'אווז הזהב') && !rows.some(r => r[0] === "בוצ'רי"));
  for (const [name, tags] of rows) {
    const n = tags.filter(t => order.includes(t)).length;
    assert.ok(n === 1 || n === 2, name);
  }
  assert.equal(rows.filter(r => r[1].includes('kosher')).length, 14);
  assert.deepEqual(rows.find(r => r[0] === 'מינאטו קיסריה')[1], ['food_world']);
});

test('the page says that the type is not kosher information', () => {
  const html = read('index.html');
  assert.ok(html.includes('סוג האוכל לא אומר אם המקום כשר.'));
  assert.ok(html.includes('לפי האתר הרשמי של המקום. את התעודה לא בדקנו.'));
});

// "טייק אוויי" (29.12.2026): a tag only when the official source says so, and its own filter
test('takeaway filter: only places with the tag, together with kosher and type', async () => {
  const { filterShelf, isTakeaway } = await import('../js/shelf-filter.js');
  const places = [
    { id: 't1', category: 'food', area: 'western_galilee', tags: ['food_cafe', 'takeaway', 'kosher'] },
    { id: 't2', category: 'food', area: 'western_galilee', tags: ['food_meat'] },
    { id: 't3', category: 'nature_parks', area: 'western_galilee', tags: ['takeaway'] },
  ];
  const ids = o => filterShelf(places, { kind: 'food', ...o }).map(p => p.id);
  assert.deepEqual(ids({ takeaway: true }), ['t1']);
  assert.deepEqual(ids({ takeaway: true, kosher: true, food: 'food_cafe' }), ['t1']);
  assert.deepEqual(ids({ takeaway: true, food: 'food_meat' }), []);
  assert.equal(isTakeaway({ tags: [] }), false);
  assert.equal(isTakeaway({}), false);
});

test('the takeaway button exists, starts off, and says where the information comes from', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="only-takeaway"[^>]*aria-pressed="false"/);
  assert.match(html, /לפי המקור הרשמי של המקום\./);
});
