// "בוחרים" (28.12.2026, F55, DESIGN.md "המראה החדש" screen 3): a deck of verified places by mood.
// Right = to my trip, left = not today (only skipped, never saved), up = want to go (the favorites heart).
// Every gesture has a button too, and the buttons work with the keyboard. Text goes in with textContent only.
import { t } from './i18n.js';
import { media, metaText } from './card.js';
import { addToTrip, inTrip, MAX_STOPS } from './mine.js';
import { heartButton, isFavorite } from './favs.js';
// Loaded when used, so the tests can import the pure parts without a page
const openDetails = (...a) => import('./details.js').then(m => m.openDetails(...a));

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- Pure ----------
// The places of a mood: a list of categories or one tag. Only verified places to visit, never food.
export function moodPlaces(mood, places) {
  return places.filter(p => p.verification_level === 'verified' && p.category !== 'food'
    && (mood.tag ? (p.tags ?? []).includes(mood.tag) : (mood.categories ?? []).includes(p.category)));
}
// A drag -> what it means. Small moves mean nothing, so a tap still opens the card.
export function dragAction(dx, dy, limit = 90) {
  if (dy < -limit && Math.abs(dy) > Math.abs(dx)) return 'want';
  if (dx > limit) return 'trip';
  if (dx < -limit) return 'skip';
  return null;
}

// ---------- Screen ----------
const box = typeof document !== 'undefined' ? document.getElementById('pick-screen') : null;
let moods = [];
let places = [];
let mood = 0;
const skipped = new Set(); // this visit only

async function loadMoods() {
  try { moods = await (await fetch('data/moods.json')).json(); } catch { moods = []; }
}
const ready = typeof document !== 'undefined' && box ? loadMoods() : Promise.resolve();

export async function setPickPlaces(list) {
  places = list;
  await ready;
  if (!box.hidden) render();
}
export const showPick = () => ready.then(render);

const queue = () => moodPlaces(moods[mood] ?? {}, places).filter(p => !skipped.has(p.id) && !inTrip(p.id));
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function say(text) {
  const live = box.querySelector('.pick__live');
  live.textContent = '';
  requestAnimationFrame(() => { live.textContent = text; });
}

function render() {
  const head = el('div', 'pick__head');
  const title = el('h2', 'pick__title', t('מה בא לכם היום?'));
  title.tabIndex = -1;
  head.append(title);
  const chips = el('div', 'pick__moods');
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', t('מצב רוח'));
  moods.forEach((m, i) => {
    const n = moodPlaces(m, places).length;
    if (!n) return;
    const b = el('button', 'pick__mood', t(m.label));
    b.type = 'button';
    b.setAttribute('aria-pressed', String(i === mood));
    b.addEventListener('click', () => { mood = i; render(); box.querySelector('.pick__mood[aria-pressed=true]')?.focus(); });
    chips.append(b);
  });
  if (!moodPlaces(moods[mood] ?? {}, places).length) mood = Math.max(0, moods.findIndex(m => moodPlaces(m, places).length));
  head.append(chips);

  const deck = el('div', 'deck-pick');
  const q = queue();
  if (!q.length) {
    const end = el('div', 'deck-pick__end');
    end.append(el('p', 'deck-pick__end-title', t('ראיתם את כל המקומות כאן')),
      el('p', '', t('בחרו מצב רוח אחר, או אזור אחר בראש המסך.')));
    deck.append(end);
  } else {
    q.slice(0, 3).reverse().forEach((p, k, arr) => deck.append(cardOf(p, k === arr.length - 1)));
  }

  const actions = el('div', 'pick__actions');
  const top = q[0];
  const skip = el('button', 'btn btn--secondary pick__skip', t('לא היום'));
  const trip = el('button', 'btn btn--primary pick__trip', t('+ לטיול שלי'));
  skip.type = trip.type = 'button';
  skip.disabled = trip.disabled = !top;
  skip.addEventListener('click', () => act('skip'));
  trip.addEventListener('click', () => act('trip'));
  actions.append(skip);
  if (top) actions.append(heartButton(top));
  actions.append(trip);

  box.replaceChildren(head, deck, actions, el('p', 'pick__hint', t('אפשר גם להחליק: ימינה לטיול, שמאלה לא היום, למעלה לרוצה להגיע.')), live());
}
function live() {
  const p = el('p', 'pick__live sr-only');
  p.setAttribute('aria-live', 'polite');
  return p;
}

function cardOf(place, isTop) {
  const card = el('article', 'deck-pick__card');
  card.dataset.id = place.id;
  if (!isTop) { card.inert = true; card.setAttribute('aria-hidden', 'true'); }
  const pic = media(place, { eager: isTop, size: 'today' });
  const body = el('div', 'deck-pick__body');
  const more = el('button', 'deck-pick__name', place.name);
  more.type = 'button';
  more.setAttribute('aria-label', t('לפרטים: {name}', { name: place.name }));
  more.addEventListener('click', () => openDetails(place, more));
  body.append(more, el('p', 'deck-pick__meta', metaText(place)));
  card.append(pic, body);
  if (isTop) {
    card.classList.add('is-top');
    for (const [k, text] of [['trip', t('לטיול')], ['skip', t('לא היום')], ['want', t('רוצה להגיע')]]) {
      const lab = el('span', `deck-pick__lab deck-pick__lab--${k}`, text);
      lab.setAttribute('aria-hidden', 'true');
      card.append(lab);
    }
    drag(card);
  }
  return card;
}

function drag(card) {
  let x0 = 0, y0 = 0, dx = 0, dy = 0, on = false;
  card.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    on = true; x0 = e.clientX; y0 = e.clientY; dx = dy = 0;
    card.setPointerCapture(e.pointerId);
    card.classList.add('is-dragging');
  });
  card.addEventListener('pointermove', e => {
    if (!on) return;
    dx = e.clientX - x0; dy = e.clientY - y0;
    card.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 20}deg)`;
    const a = dragAction(dx, dy, 40);
    card.dataset.hint = a ?? '';
  });
  const end = () => {
    if (!on) return;
    on = false;
    card.classList.remove('is-dragging');
    const a = dragAction(dx, dy);
    if (a) { act(a, card, dx, dy); return; }
    card.style.transform = '';
    card.dataset.hint = '';
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
}

function act(kind, card = box.querySelector('.deck-pick__card.is-top'), dx = 0, dy = 0) {
  const id = card?.dataset.id;
  const place = places.find(p => p.id === id);
  if (!place) return;
  if (kind === 'want') {
    if (!isFavorite(id)) box.querySelector('.pick__actions .heart')?.click();
    else say(t('{name} כבר במועדפים', { name: place.name }));
    card.style.transform = '';
    card.dataset.hint = '';
    return;
  }
  if (kind === 'trip') {
    const r = addToTrip(id, box.querySelector('.pick__trip'));
    if (r === 'full') { say(t('בטיול יש כבר {n} תחנות. אפשר להוציא אחת במסך הטיול.', { n: MAX_STOPS })); card.style.transform = ''; return; }
    say(t('{name} נוסף לטיול שלכם', { name: place.name }));
  } else {
    skipped.add(id);
    say(t('דילגנו על {name}', { name: place.name }));
  }
  const go = () => { render(); box.querySelector(kind === 'trip' ? '.pick__trip' : '.pick__skip')?.focus(); };
  if (reduce()) { go(); return; }
  const w = kind === 'trip' ? 1 : -1;
  card.style.transition = 'transform .25s ease-in, opacity .25s ease-in';
  card.style.transform = `translate(${(dx || w * 40) + w * 400}px, ${dy}px) rotate(${w * 18}deg)`;
  card.style.opacity = '0';
  setTimeout(go, 230);
}
