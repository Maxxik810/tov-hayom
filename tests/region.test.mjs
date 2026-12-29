// Regions (23.12.2026, Milestone 14). Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validRegion, regionByLocation, cardFor, ALL } from '../js/region.js';
import { regionIds, liveRegions, regionOf } from '../lib/lists.js';

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8'));

test('regions: every area belongs to a known region', () => {
  for (const a of read('areas')) assert.ok(regionIds().includes(a.region), a.id);
  assert.ok(liveRegions().includes('south'));
  assert.equal(regionOf({ area: 'valleys' }), 'north');
});

test('regions: an old or strange saved value is not used', () => {
  assert.equal(validRegion('north', ['south', 'north']), 'north');
  assert.equal(validRegion(ALL, ['south']), ALL);
  for (const v of ['mars', '', null]) assert.equal(validRegion(v, ['south']), null);
});

test('regions: by location, the nearest place to visit decides, not a restaurant', () => {
  const places = [
    { id: 'a', category: 'food', area: 'ashdod', lat: 32.5, lng: 35.4 },
    { id: 'b', category: 'nature_parks', area: 'valleys', lat: 32.51, lng: 35.45 },
    { id: 'c', category: 'museums', area: 'ashdod', lat: 31.8, lng: 34.65 }
  ];
  assert.equal(regionByLocation(places, { lat: 32.5, lng: 35.4 }, regionOf), 'north');
  assert.equal(regionByLocation([], { lat: 32.5, lng: 35.4 }, regionOf), null);
});

test('regions: the whole country shows one of the cards, and it changes', () => {
  const cards = { south: { p: 's' }, north: { p: 'n' }, haifa: null };
  assert.equal(cardFor(cards, 'north', '2026-12-23').p, 'n');
  assert.equal(cardFor(cards, 'haifa', '2026-12-23'), null);
  assert.notEqual(cardFor(cards, ALL, '2026-12-23').p, cardFor(cards, ALL, '2026-12-24').p);
});

test('regions: a general question stays in the chosen region, a named area wins', { skip: !liveRegions().includes('north') }, async () => {
  const { runChat, takeRegion, areaInMessage } = await import('../lib/chat.js');
  const { israelToday } = await import('../lib/date.js');
  const row = (name, area) => ({ id: name, name, area, category: 'nature_parks', verification_level: 'verified', last_verified_at: israelToday(), is_blocked: false, tags: [], open_days: null });
  const rows = [row('דרומי', 'ashdod'), row('צפוני', 'valleys')];
  const q = { select: () => q, eq: () => q, then: (ok, no) => Promise.resolve({ data: rows, error: null }).then(ok, no) };
  const names = async body => (await runChat(body, { db: { from: () => q } })).places.map(p => p.name);
  assert.deepEqual(await names({ message: 'מה יש לעשות', region: 'north' }), ['צפוני']);
  assert.deepEqual(await names({ category: 'nature_parks', region: 'south' }), ['דרומי']);
  assert.deepEqual(await names({ message: 'משהו בטבע באשדוד', region: 'north' }), ['דרומי']);
  // The name of a region in the message wins over the screen, without the model
  for (const message of ['משהו בטבע בצפון', 'מה יש לעשות בצפון?', 'צפון']) assert.deepEqual(await names({ message, region: 'south' }), ['צפוני'], message);
  assert.deepEqual(takeRegion('טיול עם הילדים בצפון'), { region: 'north', message: 'טיול עם הילדים' });
  assert.equal(takeRegion('חיפה עם חברים'), null);
  assert.equal(takeRegion('טיול במרכז')?.region, 'center');
  for (const m of ['במרכז העיר', 'מרכז מסחרי', 'מרכז מבקרים']) assert.equal(takeRegion(m), null, m);
  assert.equal(areaInMessage('מה עושים בחולון'), 'tel_aviv');
  await assert.rejects(names({ message: 'מה יש לעשות', region: 'mars' }), e => e.status === 400);
});

test('chat: a place of ours named in the message is found, and a written city wins over the model', async () => {
  const { runChat, NO_MATCH } = await import('../lib/chat.js');
  const { israelToday } = await import('../lib/date.js');
  const row = (name, area, category) => ({ id: name, name, area, category, verification_level: 'verified', last_verified_at: israelToday(), is_blocked: false, tags: ['family'], open_days: null });
  const q = { select: () => q, eq: () => q, then: (ok, no) => Promise.resolve({ data: [row('הספארי ברמת גן', 'tel_aviv', 'leisure'), row('פארק לכיש', 'ashdod', 'nature_parks'), row('מוזיאון ישראל', 'jerusalem', 'museums'), row('מיני ישראל', 'latrun', 'leisure'), row('שמורת טבע עין גדי', 'dead_sea', 'nature_parks'), row('עין הוד ומוזיאון ינקו-דאדא', 'carmel', 'museums')], error: null }).then(ok, no) };
  const ask = async (message, request) => runChat({ message }, { db: { from: () => q }, fast: () => null, extract: async () => ({ request: { understood: true, category: null, area: null, keywords: [], out_of_area: false, food: false, ...request } }) });
  assert.deepEqual((await ask('הספארי', { out_of_area: true })).places.map(p => p.name), ['הספארי ברמת גן']);
  assert.deepEqual((await ask('הספארי', { category: 'nature_parks', area: 'negev' })).places.map(p => p.name), ['הספארי ברמת גן']);
  assert.deepEqual((await ask('כיף עם הילדים בחולון', { area: 'negev', keywords: ['כיף'] })).places.map(p => p.name), ['הספארי ברמת גן']);
  assert.deepEqual((await ask('הספארי', { category: 'leisure', area: 'ashdod' })).places.map(p => p.name), ['הספארי ברמת גן']);
  assert.deepEqual((await ask('מוזיאון ישראל', {})).places.map(p => p.name), ['מוזיאון ישראל']);
  assert.deepEqual((await ask('עין הוד', {})).places.map(p => p.name), ['עין הוד ומוזיאון ינקו-דאדא']);
  assert.deepEqual((await ask('עין גדי', {})).places.map(p => p.name), ['שמורת טבע עין גדי']);
  assert.equal((await ask('מלון בפריז', { out_of_area: true })).reply, NO_MATCH);
});

test('regions: daily makes a card only for a live region that has none', async () => {
  const { runDaily } = await import('../lib/daily.js');
  const db = { from: () => { const q = { select: () => q, eq: () => q, lt: () => q, then: (ok, no) => Promise.resolve({ data: liveRegions().map(region => ({ region, place_id: `p-${region}` })), error: null }).then(ok, no) }; return q; } };
  assert.deepEqual(await runDaily({ date: '2026-12-24' }, { db }), { date: '2026-12-24', place_id: 'p-south', created: false });
});

// הגליל המערבי (29.12.2026, F63): a new area in the north, allowed by the database check
test('western galilee is a north area and the database allows it', async () => {
  const { readFileSync } = await import('node:fs');
  const areas = JSON.parse(readFileSync(new URL('../data/areas.json', import.meta.url), 'utf8'));
  const wg = areas.find(a => a.id === 'western_galilee');
  assert.equal(wg.region, 'north');
  assert.equal(wg.label, 'הגליל המערבי');
  for (const f of ['supabase/schema.sql', 'supabase/north-haifa-2026-12-29.sql']) {
    assert.match(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /'western_galilee'/, f);
  }
});
