// Day plan in the chat (15.12.2026). Pure functions, so tests run them without a browser.
// plan = { visit: [...], food: [...] } from the server, already verified and in one area.

// Morning: the first place. Afternoon: the first other place of a different type, else any other place.
export function firstPlan(plan) {
  const visit = plan.visit ?? [];
  const morning = visit[0] ?? null;
  const afternoon = visit.find(p => p !== morning && p.category !== morning?.category)
    ?? visit.find(p => p !== morning) ?? null;
  return { morning, lunch: (plan.food ?? [])[0] ?? null, afternoon };
}

// The next option after `current`, never one that is already in another slot
export function nextOption(options, current, taken = []) {
  const takenIds = new Set(taken.filter(Boolean).map(p => p.id));
  const start = options.findIndex(p => p.id === current?.id);
  for (let step = 1; step <= options.length; step += 1) {
    const candidate = options[(start + step) % options.length];
    if (!takenIds.has(candidate.id)) return candidate;
  }
  return current;
}

// ---------- Ready questions and areas (22.12.2026) ----------
// The verified places the home answer brought. The chat uses them so that no button leads to an empty answer.
// They stay in this file, and not in a new one, so the phone makes no extra request.
const FOOD = 'food';

// Ready questions for the chat. The first three that have a verified place are shown.
// Each one is understood by the code in lib/chat.js, without the model (tests/clean-screen.test.mjs checks this).
export const EXAMPLES = [
  { text: 'משהו בטבע באשדוד', category: 'nature_parks', area: 'ashdod' },
  { text: 'מוזיאון בבאר שבע', category: 'museums', area: 'beer_sheva' },
  { text: 'איפה אוכלים באשקלון?', category: FOOD, area: 'ashkelon' },
  { text: 'משהו בטבע בנגב', category: 'nature_parks', area: 'negev' },
  { text: 'תיאטרון באשדוד', category: 'theaters', area: 'ashdod' },
  { text: 'איפה אוכלים בגדרה?', category: FOOD, area: 'gedera' },
  { text: 'משהו בטבע בכנרת ובגולן', category: 'nature_parks', area: 'kinneret_golan' },
  { text: 'משהו בטבע בגליל העליון', category: 'nature_parks', area: 'upper_galilee' },
  { text: 'איפה אוכלים בכנרת ובגולן?', category: FOOD, area: 'kinneret_golan' },
  { text: 'אתר מורשת בעמקים ובגליל התחתון', category: 'heritage_sites', area: 'valleys' },
  { text: 'מוזיאון בתל אביב', category: 'museums', area: 'tel_aviv' },
  { text: 'איפה אוכלים בתל אביב?', category: FOOD, area: 'tel_aviv' },
  { text: 'משהו בטבע בשרון', category: 'nature_parks', area: 'sharon' },
  { text: 'מוזיאון ברחובות', category: 'museums', area: 'rehovot' },
  { text: 'מוזיאון בירושלים', category: 'museums', area: 'jerusalem' },
  { text: 'איפה אוכלים בירושלים?', category: FOOD, area: 'jerusalem' },
  { text: 'משהו בטבע בהרי ירושלים', category: 'nature_parks', area: 'judean_hills' },
  { text: 'אתר מורשת בשפלת יהודה', category: 'heritage_sites', area: 'shfela' },
  { text: 'משהו בטבע באילת', category: 'nature_parks', area: 'eilat_arava' },
  { text: 'איפה אוכלים באילת?', category: FOOD, area: 'eilat_arava' },
  { text: 'אתר מורשת בים המלח', category: 'heritage_sites', area: 'dead_sea' },
  { text: 'משהו בטבע במצפה רמון', category: 'nature_parks', area: 'negev_highlands' },
  { text: 'מוזיאון בחיפה', category: 'museums', area: 'haifa_city' },
  { text: 'איפה אוכלים בחיפה?', category: FOOD, area: 'haifa_city' },
  { text: 'משהו בטבע בכרמל', category: 'nature_parks', area: 'carmel' },
  { text: 'אתר מורשת בחוף הכרמל', category: 'heritage_sites', area: 'carmel_coast' }
];
const verified = p => p.verification_level === 'verified';

export function pickExamples(places, max = 3) {
  return EXAMPLES.filter(e => places.some(p => verified(p) && p.category === e.category && p.area === e.area)).slice(0, max);
}

// A day plan needs at least one place to visit. An area that has only food, or nothing, gets no button.
export function planAreas(areaIds, places) {
  return areaIds.filter(id => places.some(p => verified(p) && p.category !== FOOD && p.area === id));
}

let known = [];
let regionId = null;
// region: only when there is more than one to choose from, and one of them was chosen (23.12.2026)
export const setKnownPlaces = (places, region = null) => { known = places; regionId = region; };
export const knownRegion = () => regionId;
export const knownPlaces = () => known;
