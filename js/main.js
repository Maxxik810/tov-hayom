// The main screen: one call to action=home, then today's card, the shelf and the states.
import { loadLists, imageCredit, placePhotos, areaLabel, categoryShort, areaOrder, categoryOrder, indoorCategories, tagOrder, foodOrder, tagInfo, liveRegions, regionOf } from './lists.js';
import { setupRegion, cardFor, ALL, pickRegion } from './region.js';
import { renderHero } from './hero.js';
import { filterShelf, matchesKind, chipValues, typeChips, tagChips, surpriseCandidates, countText, openOnSaturday, foodChips, isKosher, isTakeaway, RAINY, EVENTS } from './shelf-filter.js';
import { setKnownPlaces } from './plan.js';
import { isFavorite, clearFavorites, heartButton, heartIcon } from './favs.js';
import { openSurprise } from './surprise.js';
import { renderCard, setTodayDate, getTodayDate } from './card.js';
import { sortByDistance, distanceText, mixFirst, rangeSteps } from './near.js';
import { openDetails } from './details.js';
import { setFoodPlaces, foodNear } from './pair.js';
import { foodRow } from './card.js';
import { t, lang, translatePage, setupLangButton } from './i18n.js';
import { loadPlaceTexts, localPlace } from './places-i18n.js';
import { templateSentence } from './sentence-local.js';
import { setPickPlaces } from './swipe.js';
import { setTripPlaces } from './trip.js';
import { getTrip } from './mine.js';
const getTripLength = () => getTrip().length;
import { goTab } from './tabs.js';
import { setWayPlaces } from './way.js';
import { setMapPlaces } from './mymap.js';

translatePage();
setupLangButton();
// The accessibility and privacy pages have their own copy in each language (Russian 25.12.2026, English 28.12.2026)
if (lang !== 'he') for (const a of document.querySelectorAll('.site-links a[href$=".html"]')) a.href = a.getAttribute('href').replace('.html', `-${lang}.html`);

const todayBox = document.getElementById('today');
const shelfSection = document.getElementById('shelf-section');
const shelf = document.getElementById('shelf');
const count = document.getElementById('shelf-count');
const shelfStatus = document.getElementById('shelf-status');
const main = document.getElementById('main');
let placesById = new Map();

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Loading (DESIGN.md screen 6): grey skeleton of today's card, "טוען..." under it, and a skeleton
// of the shelf title with three shelf cards. The grey boxes are hidden from the screen reader.
function skeleton(...classes) {
  const node = el('div', ['sk', ...classes].join(' '));
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function showLoading() {
  main.setAttribute('aria-busy', 'true');
  shelfSection.hidden = true;

  const today = el('div', 'card card--today skeleton');
  const body = el('div', 'card__body');
  body.append(skeleton('sk-line', 'sk-w30'), skeleton('sk-lg', 'sk-w70'), skeleton('sk-line', 'sk-w50'),
    skeleton('sk-line', 'sk-w90'), skeleton('sk-line', 'sk-w80'), el('p', 'loading-text', t('טוען...')));
  today.append(skeleton('sk-media'), body);

  const shelfSk = el('div', 'skeleton-shelf');
  shelfSk.append(skeleton('sk-lg', 'sk-w40'));
  const row = el('div', 'skeleton-shelf__row');
  for (let i = 0; i < 3; i += 1) {
    const card = el('div', 'card card--shelf skeleton');
    const text = el('div', 'card__body');
    text.append(skeleton('sk-lg', 'sk-w80'), skeleton('sk-line', 'sk-w60'), skeleton('sk-line', 'sk-w40'));
    card.append(skeleton('sk-media'), text);
    row.append(card);
  }
  shelfSk.append(row);
  todayBox.replaceChildren(today, shelfSk);
}

function showNoCard() {
  const box = el('div', 'state-box state-box--empty');
  const ring = el('span', 'state-icon state-icon--empty');
  ring.setAttribute('aria-hidden', 'true');
  box.append(
    ring,
    el('h2', 'empty-title', t('אין לנו המלצה מאומתת להיום')),
    el('p', 'empty-sub', t('מחר יהיה כרטיס חדש.'))
  );
  todayBox.replaceChildren(box);
}

function showError() {
  shelfSection.hidden = true;
  const box = el('div', 'state-box state-box--error');
  box.setAttribute('role', 'alert');
  const mark = el('span', 'state-icon state-icon--error', '!');
  mark.setAttribute('aria-hidden', 'true');
  const retry = el('button', 'btn btn--primary', t('נסו שוב'));
  retry.type = 'button';
  retry.addEventListener('click', load);
  box.append(mark, el('p', 'error-text', t('משהו השתבש. נסו לרענן את הדף')), retry);
  todayBox.replaceChildren(box);
}

// The shelf filter (14.12.2026): "מקומות לבקר" shows everything except food, "אוכל" shows only food.
// The server sends all shelf places once. The filter works on the screen, without another request.
const FOOD = 'food';
const filterBox = document.getElementById('shelf-filter');
const shelfEmpty = document.getElementById('shelf-empty');
let shelfPlaces = [];
let countryPlaces = [];
let shelfFilter = 'visit';
// City and type chips (15.12.2026). 'all' = no limit. Works on the screen only, nothing is saved.
const areasBox = document.getElementById('shelf-areas');
const catsBox = document.getElementById('shelf-cats');
const tagsBox = document.getElementById('shelf-tags');
let shelfTag = 'all';
// "פתוח בשבת" (22.12.2026)
const saturdayBtn = document.getElementById('open-saturday');
let shelfSaturday = false;
// "מה בא לכם לאכול?" and "כשר" (24.12.2026, F52), only while "אוכל" is chosen
const foodsBox = document.getElementById('shelf-foods');
const kosherBtn = document.getElementById('only-kosher');
let shelfFood = 'all';
let shelfKosher = false;
// "טייק אוויי" (29.12.2026), only while "אוכל" is chosen
const takeawayBtn = document.getElementById('only-takeaway');
let shelfTakeaway = false;
// "סינון": every row opens on demand, the cities too since 22.12.2026
const moreBtn = document.getElementById('more-filters');
const moreBox = document.getElementById('more-filters-box');
const moreCount = moreBtn.querySelector('.more-count');
moreBtn.addEventListener('click', () => {
  const open = moreBtn.getAttribute('aria-expanded') !== 'true';
  moreBtn.setAttribute('aria-expanded', String(open));
  moreBox.hidden = !open;
});
// "קרוב אליי" state, in this page only
let nearOrigin = null;
let nearKm = new Map();
// "הכי קרובים אליך" (22.12.2026, F42): how far, in km, or 'all'
const rangeBox = document.getElementById('near-range');
const shelfTitle = document.getElementById('shelf-title');
const shelfTitleText = shelfTitle.textContent;
let shelfRange = 'all';
let shelfArea = 'all';
let shelfCat = 'all';
const NO_FOOD = t('אין לנו כרגע מקומות אוכל מאומתים');
// "הפתיעו אותי" (15.12.2026): opens a random verified place from the shelf as it is filtered now
const surpriseBtn = document.getElementById('surprise');
let shownPlaces = [];
surpriseBtn.addEventListener('click', () => openSurprise(() => shownPlaces, surpriseBtn));
const NO_MATCH = t('אין מקומות מאומתים שמתאימים לבחירה');

// A row in the box = its heading and its chips
const rowOf = box => box.closest('.filter-row');
const showRow = (box, on) => { rowOf(box).hidden = !on; };

function chipRow(box, values, current, labelOf, key) {
  const all = ['all', ...values];
  box.replaceChildren(...all.map(v => {
    // labelOf returns text, or [icon, text]: the icon is hidden from screen readers (17.12.2026)
    const label = v === 'all' ? t('הכל') : labelOf(v);
    const b = el('button', 'filter-btn filter-btn--sm');
    if (Array.isArray(label)) {
      const icon = el('span', '', label[0]);
      icon.setAttribute('aria-hidden', 'true');
      b.append(icon, ` ${label[1]}`);
    } else {
      b.textContent = label;
    }
    b.type = 'button';
    b.dataset[key] = v;
    b.setAttribute('aria-pressed', String(v === current));
    return b;
  }));
  // One value only: the row adds nothing, so it is not shown
  showRow(box, values.length >= 2);
}

// ---------- Favorites (22.12.2026, F41) ----------
// The shelf can show only the saved places, to visit and to eat together, with the same filters.
// Only places the server sent: a blocked place is not among them, so it is gone from here too.
const favsRow = document.getElementById('favs-row');
const favsCount = document.getElementById('favs-count');
const favsClear = document.getElementById('favs-clear');
const favsDelete = document.getElementById('fav-delete');
let favsOnly = false;
favsRow.prepend(heartIcon());
const favorites = () => [...placesById.values()].filter(p => isFavorite(p.id));

function showFavsRow() {
  const n = favorites().length;
  if (n === 0) favsOnly = false;
  favsRow.hidden = n === 0;
  favsCount.textContent = String(n);
  favsRow.setAttribute('aria-pressed', String(favsOnly));
  favsClear.hidden = !favsOnly;
  filterBox.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(!favsOnly && b.dataset.filter === shelfFilter)));
}

favsRow.addEventListener('click', () => {
  favsOnly = !favsOnly;
  // Start with the whole list, so the number on the row is the number on the shelf
  if (favsOnly) { shelfArea = 'all'; shelfCat = 'all'; shelfTag = 'all'; shelfFood = 'all'; shelfKosher = false; shelfTakeaway = false; shelfSaturday = false; shelfRange = 'all'; }
  showFavsRow();
  refreshShelf();
  shelf.scrollTo({ left: 0 });
});

document.addEventListener('favorites-changed', () => {
  const was = favsOnly;
  const inShelf = shelf.contains(document.activeElement);
  showFavsRow();
  // The normal shelf keeps its place; only its hearts change
  if (!was) return;
  refreshShelf();
  if (inShelf) (favsRow.hidden ? filterBox.querySelector('[data-filter]') : favsRow).focus();
});

favsClear.addEventListener('click', () => {
  favsDelete.showModal();
  favsDelete.querySelector('h2').focus();
});
favsDelete.querySelector('[data-delete-yes]').addEventListener('click', () => { clearFavorites(); favsDelete.close(); });
favsDelete.querySelector('[data-delete-no]').addEventListener('click', () => favsDelete.close());
favsDelete.addEventListener('click', e => { if (e.target === favsDelete) favsDelete.close(); });
favsDelete.addEventListener('close', () => (favsClear.hidden ? filterBox.querySelector('[data-filter]') : favsClear).focus());

function refreshShelf() {
  // Near me looks at the whole country: the nearest place may be in the next region
  const everything = favsOnly ? favorites() : nearOrigin ? countryPlaces : shelfPlaces;
  const kind = favsOnly ? 'all' : shelfFilter;
  // "קרוב אליי": distances only after the user allowed location. Nothing is saved.
  nearKm = sortByDistance(everything, nearOrigin).km;
  const inRange = p => shelfRange === 'all' || nearKm.get(p.id) <= shelfRange;
  if (!nearOrigin || !everything.some(p => matchesKind(p, kind) && inRange(p))) shelfRange = 'all';
  // The other rows offer only what is inside the chosen distance, so no press ends in an empty shelf
  const source = everything.filter(inRange);
  // With "פתוח בשבת" on, the other rows offer only what is open on Saturday, so no press switches it off
  if (shelfSaturday && !source.some(p => matchesKind(p, kind) && openOnSaturday(p))) shelfSaturday = false;
  const openPool = shelfSaturday ? source.filter(openOnSaturday) : source;
  // The same with "כשר"
  if (shelfKosher && !openPool.some(p => kind === FOOD && matchesKind(p, kind) && isKosher(p))) shelfKosher = false;
  const kosherPool = shelfKosher ? openPool.filter(isKosher) : openPool;
  // The same with "טייק אוויי"
  if (shelfTakeaway && !kosherPool.some(p => kind === FOOD && matchesKind(p, kind) && isTakeaway(p))) shelfTakeaway = false;
  const pool = shelfTakeaway ? kosherPool.filter(isTakeaway) : kosherPool;
  const areas = chipValues(pool, kind, 'area', areaOrder());
  if (!areas.includes(shelfArea)) shelfArea = 'all';
  chipRow(areasBox, areas, shelfArea, areaLabel, 'area');
  const indoor = indoorCategories();
  const cats = typeChips(pool, { kind, area: shelfArea, order: categoryOrder(), indoor });
  if (!cats.includes(shelfCat)) shelfCat = 'all';
  chipRow(catsBox, cats, shelfCat, id => (id === RAINY ? ['☔', t('יום גשום')] : id === EVENTS ? ['📅', t('אירועים')] : categoryShort(id)), 'cat');
  // "מתאים ל" (15.12.2026): only tags that a place in this city and type has
  const tags = tagChips(pool, { kind, area: shelfArea, category: shelfCat, indoor, order: tagOrder() });
  if (!tags.includes(shelfTag)) shelfTag = 'all';
  chipRow(tagsBox, tags, shelfTag, id => { const t = tagInfo(id); return t ? [t.icon, t.short] : id; }, 'tag');
  showRow(tagsBox, tags.length > 0);
  const foods = foodChips(pool, { kind, area: shelfArea, order: foodOrder() });
  if (!foods.includes(shelfFood)) shelfFood = 'all';
  chipRow(foodsBox, foods, shelfFood, id => { const t = tagInfo(id); return [t.icon, t.short]; }, 'food');
  const chosen = { kind, area: shelfArea, category: shelfCat, indoor, tag: shelfTag, food: shelfFood, kosher: shelfKosher, takeaway: shelfTakeaway };
  const hasKosher = kind === FOOD && filterShelf(source, { ...chosen, saturday: shelfSaturday }).some(isKosher);
  showRow(kosherBtn, hasKosher);
  kosherBtn.setAttribute('aria-pressed', String(shelfKosher));
  const hasTakeaway = kind === FOOD && filterShelf(source, { ...chosen, saturday: shelfSaturday }).some(isTakeaway);
  showRow(takeawayBtn, hasTakeaway);
  takeawayBtn.setAttribute('aria-pressed', String(shelfTakeaway));
  // Shown only when a place in this choice is open on Saturday
  const hasSaturday = filterShelf(source, chosen).some(openOnSaturday);
  showRow(saturdayBtn, hasSaturday);
  saturdayBtn.setAttribute('aria-pressed', String(shelfSaturday));
  const hasMore = [areasBox, catsBox, foodsBox, kosherBtn, takeawayBtn, tagsBox, saturdayBtn].some(box => !rowOf(box).hidden);
  moreBtn.hidden = !hasMore;
  moreBox.hidden = !hasMore || moreBtn.getAttribute('aria-expanded') !== 'true';
  // How many of these filters are on, so a closed box still shows that the shelf is filtered
  const active = [shelfArea !== 'all', shelfCat !== 'all', shelfTag !== 'all', shelfFood !== 'all', shelfKosher, shelfTakeaway, shelfSaturday].filter(Boolean).length;
  moreCount.textContent = active ? ` (${active})` : '';
  moreBtn.classList.toggle('is-on', active > 0);
  const filtered = filterShelf(source, { ...chosen, saturday: shelfSaturday });
  const sorted = sortByDistance(filtered, nearOrigin).list;
  const list = nearOrigin && kind === 'all' && !favsOnly ? mixFirst(sorted, nearKm) : sorted;
  showRanges(filterShelf(everything, { ...chosen, saturday: shelfSaturday }));
  shelfTitle.textContent = nearOrigin && !favsOnly ? t('הכי קרובים אליך') : shelfTitleText;
  shownPlaces = list;
  surpriseBtn.disabled = surpriseCandidates(list, getTodayDate()).length === 0;
  shelfEmpty.textContent = filterShelf(source, { kind }).length === 0 ? NO_FOOD : NO_MATCH;
  renderShelf(list);
}

// The distances under the buttons, only after a location and only when there is something to choose
function showRanges(places) {
  const steps = nearOrigin ? rangeSteps(places, nearKm, shelfRange) : [];
  rangeBox.hidden = steps.length === 0;
  rangeBox.replaceChildren(...[{ max: 'all' }, ...steps].map(({ max, count }) => {
    const b = el('button', 'filter-btn filter-btn--sm', max === 'all' ? t('כל מרחק') : t('עד {max} ק"מ ({count})', { max, count }));
    b.type = 'button';
    b.dataset.range = String(max);
    b.setAttribute('aria-pressed', String(max === shelfRange));
    return b;
  }));
}

function setShelfPlaces(places) {
  shelfPlaces = places;
  // No food place at all: the filter is not shown, and the shelf is as before
  filterBox.hidden = !places.some(p => p.category === FOOD);
  if (filterBox.hidden) shelfFilter = 'visit';
  if (places.length === 0) {
    shelfSection.hidden = true;
    return;
  }
  shelfSection.hidden = false;
  showFavsRow();
  refreshShelf();
}

filterBox.addEventListener('click', e => {
  const button = e.target.closest('[data-filter]');
  if (!button) return;
  const again = !favsOnly && button.dataset.filter === shelfFilter;
  if (again && !nearOrigin) return;
  // Near me: a second press goes back to places to visit and to eat together
  shelfFilter = again ? 'all' : button.dataset.filter;
  favsOnly = false;
  showFavsRow();
  refreshShelf();
  // The shelf starts again from its beginning (the right side)
  shelf.scrollTo({ left: 0 });
});

function onChip(box, key, set) {
  box.addEventListener('click', e => {
    const button = e.target.closest(`[data-${key}]`);
    if (!button) return;
    set(button.dataset[key]);
    refreshShelf();
    shelf.scrollTo({ left: 0 });
    box.querySelector(`[data-${key}="${button.dataset[key]}"]`)?.focus();
  });
}
onChip(areasBox, 'area', v => { shelfArea = v; });
onChip(catsBox, 'cat', v => { shelfCat = v; });
onChip(tagsBox, 'tag', v => { shelfTag = v; });
onChip(foodsBox, 'food', v => { shelfFood = v; });
kosherBtn.addEventListener('click', () => {
  shelfKosher = !shelfKosher;
  refreshShelf();
  shelf.scrollTo({ left: 0 });
});
takeawayBtn.addEventListener('click', () => {
  shelfTakeaway = !shelfTakeaway;
  refreshShelf();
  shelf.scrollTo({ left: 0 });
});
onChip(rangeBox, 'range', v => { shelfRange = v === 'all' ? v : Number(v); });
saturdayBtn.addEventListener('click', () => {
  shelfSaturday = !shelfSaturday;
  refreshShelf();
  shelf.scrollTo({ left: 0 });
});

// "קרוב אליי" (15.12.2026). The location stays in this page only (a variable), never sent or saved.
const nearBtn = document.getElementById('near-me');
const nearStatus = document.getElementById('near-status');
const NEAR_FAIL = t('לא קיבלנו מיקום, המדף נשאר בסדר הרגיל');
// The wait is the phone finding itself, not the site (measured 22.12.2026). A place from the last 15 minutes is
// good enough for distances of 10 km and more, so it is used at once. It lives in this page only.
const NEAR_FRESH = 15 * 60 * 1000;
let lastNear = null;
const nearWait = on => { nearBtn.disabled = on; nearBtn.classList.toggle('is-waiting', on); nearBtn.setAttribute('aria-busy', String(on)); };
const showNear = origin => setNear(origin, t('המרחק בקו אוויר. המיקום לא נשלח ולא נשמר.'));
function setNear(origin, text) {
  nearOrigin = origin;
  nearBtn.setAttribute('aria-pressed', String(Boolean(origin)));
  nearStatus.textContent = text;
  // Near me starts with places to visit and to eat together (22.12.2026, Max). Off: back to the usual shelf.
  if (origin) shelfFilter = 'all';
  else if (shelfFilter === 'all') shelfFilter = 'visit';
  shelfRange = 'all';
  showFavsRow();
  refreshShelf();
  shelf.scrollTo({ left: 0 });
}
nearBtn.addEventListener('click', () => {
  if (nearOrigin) { setNear(null, ''); return; }
  if (!('geolocation' in navigator)) { nearStatus.textContent = NEAR_FAIL; return; }
  if (lastNear && Date.now() - lastNear.at < NEAR_FRESH) { showNear(lastNear.origin); return; }
  nearWait(true);
  nearStatus.textContent = t('מחפשים את המיקום שלכם. זה לוקח כמה שניות.');
  navigator.geolocation.getCurrentPosition(
    pos => {
      nearWait(false);
      lastNear = { origin: { lat: pos.coords.latitude, lng: pos.coords.longitude }, at: Date.now() };
      showNear(lastNear.origin);
    },
    () => { nearWait(false); nearStatus.textContent = NEAR_FAIL; },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: NEAR_FRESH }
  );
});

// "3 מתוך 20" under the shelf (22.12.2026, in place of the dots). It follows the finger.
let shelfTotal = 0;
let countFrame = 0;
function updateCount() {
  countFrame = 0;
  const [first, second] = shelf.children;
  const step = first && second ? Math.abs(second.getBoundingClientRect().left - first.getBoundingClientRect().left) : 0;
  // In a right to left shelf scrollLeft is negative
  count.textContent = countText({
    total: shelfTotal, offset: Math.abs(shelf.scrollLeft), max: shelf.scrollWidth - shelf.clientWidth, step
  });
}
const askCount = () => { countFrame ||= requestAnimationFrame(updateCount); };
shelf.addEventListener('scroll', askCount, { passive: true });
window.addEventListener('resize', askCount);

const FIRST_CARDS = 6;
const NEXT_CARDS = 6;
let restTimer = 0;
// The card is one button, so the heart sits next to it and not inside it
function shelfItem(p) {
  const item = el('div', 'shelf-item');
  item.append(renderCard(p, { variant: 'shelf', distance: distanceText(nearKm.get(p.id)) }), heartButton(p));
  return item;
}

let shownOnce = false;
function renderShelf(places) {
  shelfTotal = places.length;
  shelfEmpty.hidden = places.length > 0;
  shelf.hidden = places.length === 0;
  count.hidden = places.length === 0;
  // The first cards at once, the rest in small groups right after, so a press answers fast also with
  // the whole country on a slow phone (24.12.2026). A newer drawing stops the older one.
  clearTimeout(restTimer);
  shelf.replaceChildren(...places.slice(0, FIRST_CARDS).map(shelfItem));
  const addRest = from => {
    shelf.append(...places.slice(from, from + NEXT_CARDS).map(shelfItem));
    if (from + NEXT_CARDS < places.length) restTimer = setTimeout(addRest, 0, from + NEXT_CARDS);
    else askCount();
  };
  if (places.length > FIRST_CARDS) restTimer = setTimeout(addRest, 0, FIRST_CARDS);
  askCount();
  // After a filter the screen reader hears how many places are left. Not on the first load.
  if (shownOnce) shelfStatus.textContent = places.length === 0 ? '' : countText({ total: places.length });
  shownOnce = true;
}

// Credits for the photos that are on the screen now (Wikimedia Commons, free licenses).
const creditsList = document.getElementById('credits-list');
const creditsBox = document.querySelector('.credits');
// Link to the license text, as CC BY-SA requires
function licenseLink(license) {
  const m = /^CC (BY(?:-SA)?) (\d\.\d)$/.exec(license);
  if (m) return `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/`;
  if (license === 'CC0') return 'https://creativecommons.org/publicdomain/zero/1.0/';
  return null;
}

// The list is long, so it is built only when somebody opens it (24.12.2026)
let creditPlaces = [];
function setCredits(places) {
  creditPlaces = places;
  creditsBox.hidden = places.length === 0;
  if (creditsBox.open) renderCredits(places);
}
creditsBox.addEventListener('toggle', () => { if (creditsBox.open) renderCredits(creditPlaces); });

function renderCredits(places) {
  const seen = new Set();
  const items = [];
  // Every photo on the site, also the extra ones in the details window (22.12.2026)
  for (const [p, file] of places.flatMap(p => placePhotos(p.image_file).map(file => [p, file]))) {
    const c = imageCredit(file);
    if (seen.has(file)) continue;
    seen.add(file);
    const files = placePhotos(p.image_file);
    const name = files.length > 1 ? t('{name}, תמונה {n}', { name: p.name, n: files.indexOf(file) + 1 }) : p.name;
    const li = el('li');
    if (c.illustration) {
      li.append(`${name}: ${c.author}. ${c.license}`);
      items.push(li);
      continue;
    }
    // A stock photo (food 14.12.2026, two leisure places 15.12.2026): a free photo of the style, not of the place itself.
    // From Pexels: no license to name. From Wikimedia Commons (23.12.2026): the license and the source, like every other photo.
    if (c.stock && /pexels\.com/.test(c.source_url)) {
      const link = el('a', '', 'Pexels');
      link.href = c.source_url;
      link.target = '_blank';
      link.rel = 'noopener';
      li.append(`${name}: ${t('תמונה להמחשה')}, ${c.author}, `, link);
      items.push(li);
      continue;
    }
    const link = el('a', '', 'Wikimedia Commons');
    link.href = c.source_url;
    link.target = '_blank';
    link.rel = 'noopener';
    li.append(`${name}: ${c.stock ? `${t('תמונה להמחשה')}, ` : ''}${c.author}, `);
    const licenseUrl = licenseLink(c.license);
    if (licenseUrl) {
      const lic = el('a', '', c.license);
      lic.href = licenseUrl;
      lic.target = '_blank';
      lic.rel = 'noopener';
      li.append(lic);
    } else {
      li.append(c.license);
    }
    li.append(', ', link);
    // The photo was edited (light, colour, crop): CC BY and CC BY-SA ask to say so (22.12.2026)
    if (c.edited) li.append(`, ${t('התמונה נערכה')}`);
    items.push(li);
  }
  creditsList.replaceChildren(...items);
}

// Today's card and the shelf of one region (23.12.2026). "all" = the whole country.
let home = null;
// One region's card, with the heart and "ואחרי זה לאכול"
function todayCard(today) {
  const card = renderCard(today.place, { variant: 'today', sentence: today.sentence });
  const food = foodNear(today.place);
  if (food) card.querySelector('.today__foot').append(foodRow(food, today.place));
  card.querySelector('.today__photo').append(heartButton(today.place));
  return card;
}
function noCardBox() {
  const box = el('div', 'state-box state-box--empty');
  const ring = el('span', 'state-icon state-icon--empty');
  ring.setAttribute('aria-hidden', 'true');
  box.append(ring, el('h2', 'empty-title', t('אין לנו המלצה מאומתת להיום')), el('p', 'empty-sub', t('מחר יהיה כרטיס חדש.')));
  return box;
}
// The new home (28.12.2026, stage 1): every region's card as a full-screen photo, swiped sideways.
// Built once. Moving to another region only scrolls it.
let hero = null;
function showHero(region, today) {
  const regions = liveRegions();
  const at = region === ALL ? regions.find(r => home.cards[r.id] === today)?.id : region;
  if (!hero) {
    hero = renderHero({
      regions,
      active: at,
      slideFor: id => {
        const card = home.cards[id];
        if (!card) return noCardBox();
        const node = todayCard(card);
        node.classList.add('card--hero');
        // The trust strip sits with the text, so it is read after the sentence and stays readable on the photo
        node.querySelector('.card__sentence').before(node.querySelector('.strip'));
        const kicker = el('p', 'hero__kicker', `${t('ההמלצה של היום')} · ${regions.find(r => r.id === id)?.label ?? ''}`);
        node.querySelector('.today__names').prepend(kicker);
        return node;
      },
      onPick: id => pickRegion(id)
    });
    todayBox.replaceChildren(hero.box);
  } else if (at) {
    hero.show(at);
  }
}
function showRegion(region) {
  const today = home.cards ? cardFor(home.cards, region, home.date) : home.today;
  if (home.cards && liveRegions().length > 1) {
    showHero(region, today);
  } else if (today) {
    todayBox.replaceChildren(todayCard(today));
  } else {
    showNoCard();
  }
  const rest = [...placesById.values()].filter(p => p.id !== today?.place.id);
  countryPlaces = rest;
  // A city, a type or a distance of another region means nothing here
  shelfArea = 'all'; shelfCat = 'all'; shelfTag = 'all'; shelfFood = 'all'; shelfKosher = false; shelfTakeaway = false; shelfRange = 'all'; shelfSaturday = false;
  setShelfPlaces(region === ALL ? rest : rest.filter(p => regionOf(p) === region));
  // The chat follows the region too: its examples, its day plan and its general answers
  const here = [...placesById.values()].filter(p => region === ALL || regionOf(p) === region);
  setKnownPlaces(here, liveRegions().length > 1 && region !== ALL ? region : null);
  // "שלי": the deck shows the places of this region; the trip may hold places from anywhere
  setPickPlaces(here);
  setTripPlaces(placesById, () => goTab('pick'));
  setWayPlaces(placesById, () => goTab(getTripLength() ? 'trip' : 'pick'));
  setMapPlaces(placesById);
  shelf.scrollTo({ left: 0 });
  setCredits([...(today ? [today.place] : []), ...rest]);
}

async function load() {
  showLoading();
  try {
    const [res] = await Promise.all([fetch('/api/trip?action=home'), loadLists(), loadPlaceTexts()]);
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    // Another language (25.12.2026): the place texts from data/places-<lang>.json, and the fixed sentence
    // of the category in place of the Hebrew AI sentence
    if (lang !== 'he') {
      data.shelf = (data.shelf ?? []).map(localPlace);
      for (const c of [data.today, ...Object.values(data.cards ?? {})]) {
        if (!c) continue;
        c.place = localPlace(c.place);
        c.sentence = templateSentence(c.place);
        c.template = true;
      }
    }

    placesById = new Map((data.shelf ?? []).map(p => [p.id, p]));
    if (data.today) placesById.set(data.today.place.id, data.today.place);

    setTodayDate(data.date);
    for (const c of Object.values(data.cards ?? {})) if (c) placesById.set(c.place.id, c.place);
    setFoodPlaces([...placesById.values()], data.date);
    home = data;
    // The page opens with the saved region, or the first one behind the window on a first visit
    showRegion(setupRegion({ regions: liveRegions(), places: [...placesById.values()], regionOf, onChange: showRegion }));
  } catch (err) {
    console.error(err);
    showError();
  } finally {
    main.removeAttribute('aria-busy');
  }
}

// "לפרטים" on today's card, or a shelf card, opens place details
main.addEventListener('click', e => {
  const button = e.target.closest('[data-details]');
  const id = button?.dataset.foodId || button?.closest('[data-place-id]')?.dataset.placeId;
  const place = placesById.get(id);
  if (place) openDetails(place, button);
});

load();
