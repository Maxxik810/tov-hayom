// "הפתיעו אותי" reel (15.12.2026): names and photos change fast for about 1.5 seconds, then stop on a
// random verified place (picked by code, not AI). "לפרטים" opens place details, "עוד פעם" spins again.
// With "reduce motion" in the phone settings the result shows at once. Text goes in with textContent only.
import { media, tileEl, metaText, getTodayDate } from './card.js';
import { renderBadge } from './badge.js';
import { pickSurprise, surpriseCandidates } from './shelf-filter.js';
import { openDetails } from './details.js';
import { t } from './i18n.js';

const dialog = document.getElementById('surprise-dialog');
const reel = dialog.querySelector('.reel');
const result = dialog.querySelector('.reel__result');
const actions = dialog.querySelector('.reel__actions');
const detailsBtn = dialog.querySelector('.reel__details');
const againBtn = dialog.querySelector('.reel__again');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let getPlaces = () => [];
let lastId = null;
let chosen = null;
let opener = null;
let timer = null;
let spinId = 0;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function frame(place, final) {
  const box = el('div', final ? 'reel__card reel__card--final' : 'reel__card');
  const body = el('div', 'reel__body');
  body.append(el('p', 'reel__name', place.name), el('p', 'card__meta', metaText(place)));
  if (final) body.append(renderBadge(place.verification_level));
  // While spinning: the category tile only, so the phone does not download every photo
  let top = media(place, { eager: true });
  if (!final) {
    top = el('div', 'card__media');
    top.append(tileEl(place));
  }
  box.append(top, body);
  return box;
}

function reveal(place) {
  dialog.classList.remove('is-rolling');
  chosen = place;
  reel.replaceChildren(el('p', 'reel__tada', t('🎉 יצא לכם:')), frame(place, true));
  result.textContent = t('יצא לכם: {name}, {meta}', { name: place.name, meta: metaText(place) });
  actions.hidden = false;
  detailsBtn.focus();
}

function spin() {
  // Only verified places that are open today, also in the spinning tiles (15.12.2026)
  const places = surpriseCandidates(getPlaces(), getTodayDate());
  const pick = pickSurprise(places, lastId);
  if (!pick) return;
  lastId = pick.id;
  spinId += 1;
  const id = spinId;
  clearTimeout(timer);
  actions.hidden = true;
  result.textContent = t('מגרילים...');
  if (reduceMotion.matches || places.length < 2) {
    reveal(pick);
    return;
  }
  // The dice in the title roll while the names change (18.12.2026). CSS turns it off with "reduce motion".
  dialog.classList.add('is-rolling');
  // Slows down toward the end, like a slot machine. Every frame is a real verified place.
  const delays = [60, 60, 60, 70, 70, 80, 90, 100, 120, 140, 170, 210, 260];
  let i = Math.floor(Math.random() * places.length);
  const step = n => {
    if (id !== spinId || !dialog.open) return;
    if (n >= delays.length) { reveal(pick); return; }
    i = (i + 1) % places.length;
    reel.replaceChildren(frame(places[i], false));
    timer = setTimeout(() => step(n + 1), delays[n]);
  };
  step(0);
}

// One short roll of the dice on the button that was pressed (18.12.2026)
function rollOnce(button) {
  const dice = button?.querySelector('.dice');
  if (!dice || reduceMotion.matches) return;
  dice.classList.remove('dice--once');
  void dice.offsetWidth; // restart the animation on a quick second press
  dice.classList.add('dice--once');
}

export function openSurprise(placesNow, from) {
  getPlaces = placesNow;
  rollOnce(from);
  opener = from ?? document.activeElement;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('.close-btn').focus();
  spin();
}

againBtn.addEventListener('click', spin);
detailsBtn.addEventListener('click', () => {
  const place = chosen;
  const back = opener;
  dialog.close();
  if (place) openDetails(place, back);
});
// X, a click on the dark background, and Esc (built into <dialog>) close it
dialog.querySelector('.close-btn').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  dialog.classList.remove('is-rolling');
  spinId += 1;
  clearTimeout(timer);
  if (opener && document.contains(opener) && !document.querySelector('dialog[open]')) opener.focus();
});
