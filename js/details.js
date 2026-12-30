// Place details (DESIGN.md screens 2 and 5): a <dialog> that opens from a card.
// Hours come from the home response. The rating is loaded only when the dialog opens.
// Every text from the data goes in with textContent only.
import { areaLabel, formatDate, placePhotos } from './lists.js';
import { gallery } from './gallery.js';
import { heartButton } from './favs.js';
import { renderBadge } from './badge.js';
import { metaText, foodRow, tagsEl, openEl, eventEl } from './card.js';
import { isEvent, fullDate } from './events.js';
import { foodNear } from './pair.js';
import { renderReportForm } from './report.js';
import { t } from './i18n.js';
import { addToTrip, inTrip, MAX_STOPS } from './mine.js';

const dialog = document.getElementById('details');
const body = dialog.querySelector('.sheet__body');
let opener = null;
let openId = 0; // a late rating answer for a place that is no longer open is ignored

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  clock: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 7v5l3 2' }]],
  star: [['path', { d: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z' }]],
  flag: [['path', { d: 'M5 21V4' }], ['path', { d: 'M5 4h11l-2 4 2 4H5' }]],
  pin: [['path', { d: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z' }], ['circle', { cx: 12, cy: 9.5, r: 2.5 }]],
  nav: [['path', { d: 'M3 11 21 3l-8 18-2-8z' }]],
  calendar: [['path', { d: 'M4 6h16v15H4z' }], ['path', { d: 'M4 10h16' }], ['path', { d: 'M8 3v4' }], ['path', { d: 'M16 3v4' }]],
  shield: [['path', { d: 'M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z' }], ['path', { d: 'm9 12 2 2 4-4' }]]
};
function icon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('focusable', 'false');
  for (const [tag, attrs] of ICONS[name]) {
    const part = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) part.setAttribute(k, v);
    svg.append(part);
  }
  return svg;
}

const noInfo = () => el('span', 'no-info', t('אין לנו מידע'));

function infoRow(iconName, label, value) {
  const li = el('li');
  const box = el('span', 'info-icon');
  box.setAttribute('aria-hidden', 'true');
  box.append(icon(iconName));
  const text = el('div');
  const valueBox = el('p', 'info-value');
  valueBox.append(value);
  text.append(el('p', 'info-label', label), valueBox);
  li.append(box, text);
  return { li, valueBox };
}

function ratingView(rating) {
  const frag = document.createDocumentFragment();
  const full = Math.round(rating);
  const stars = el('span', 'stars', '★'.repeat(full));
  stars.setAttribute('aria-hidden', 'true'); // the number already says the rating
  stars.append(el('span', 'stars-off', '★'.repeat(5 - full)));
  const source = el('span', 'g-maps', 'Google Maps');
  source.dir = 'ltr';
  frag.append(el('span', 'rating-num', rating.toFixed(1)), ' ', stars, ' ', source);
  return frag;
}

// Navigation buttons (F24): plain links, no API and no key.
// Coordinates win when the place has both. Otherwise the official address is used.
// A place whose point is only approximate (nav_by_address, 22.12.2026) navigates by its address,
// and its point is used only for the "קרוב אליי" distance. A place with neither shows no buttons.
const hasCoords = place => Number.isFinite(place.lat) && Number.isFinite(place.lng);
const hasAddress = place => typeof place.nav_address === 'string' && place.nav_address.trim() !== '';

function navLink(text, href, placeName) {
  const a = el('a', 'nav-btn');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  a.setAttribute('aria-label', t('ניווט ל{name} ב-{app}, נפתח בחלון חדש', { name: placeName, app: text }));
  const svg = icon('nav');
  svg.setAttribute('aria-hidden', 'true');
  const label = el('span', '', text);
  label.dir = 'ltr';
  a.append(svg, label);
  return a;
}

function addressUrls(place) {
  const q = encodeURIComponent(place.nav_address.trim());
  return {
    waze: `https://waze.com/ul?q=${q}&navigate=yes`,
    maps: `https://www.google.com/maps/dir/?api=1&destination=${q}`
  };
}

export function navUrls(place) {
  if (place.nav_by_address === true && hasAddress(place)) return addressUrls(place);
  if (hasCoords(place)) {
    const ll = `${place.lat},${place.lng}`;
    return {
      waze: `https://waze.com/ul?ll=${ll}&navigate=yes`,
      maps: `https://www.google.com/maps/dir/?api=1&destination=${ll}`
    };
  }
  if (hasAddress(place)) return addressUrls(place);
  return null;
}

function navButtons(place) {
  const urls = navUrls(place);
  if (!urls) return null;
  const box = el('div', 'nav-row');
  box.append(
    navLink('Waze', urls.waze, place.name),
    navLink('Google Maps', urls.maps, place.name)
  );
  return box;
}

// "Why trust?" (15.12.2026): the official source, the check date and a link to the official site.
// All three already sit in the table. Missing parts show "אין לנו מידע", never a guess.
export function trustBox(place) {
  const box = el('section', 'trust');
  box.setAttribute('aria-labelledby', 'trust-title');
  const head = el('div', 'trust__head');
  const svg = icon('shield');
  svg.setAttribute('aria-hidden', 'true');
  const title = el('h3', 'trust__title', t('למה לסמוך?'));
  title.id = 'trust-title';
  head.append(svg, title);
  box.append(head);

  const source = el('p', 'trust__line', `${t('בדקנו מול:')} `);
  source.append(place.verification_source ? el('strong', '', place.verification_source) : noInfo());
  const date = el('p', 'trust__line', t('שעות הפתיחה הושוו למקור ב-'));
  date.append(place.last_verified_at ? formatDate(place.last_verified_at) : noInfo());
  box.append(source, date);
  // Temporary event (F64): the dates were compared with the official page on the same check
  if (isEvent(place)) {
    const dates = el('p', 'trust__line', t('התאריכים הושוו לעמוד הרשמי ב-'));
    dates.append(place.last_verified_at ? formatDate(place.last_verified_at) : noInfo());
    box.append(dates);
  }

  if (place.source_url) {
    const a = el('a', 'trust__link', t('לאתר הרשמי'));
    a.href = place.source_url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', t('לאתר הרשמי של {name}, נפתח בחלון חדש', { name: place.name }));
    box.append(a);
  }
  return box;
}

async function loadRating(place, valueBox, id) {
  let view;
  try {
    const res = await fetch(`/api/trip?action=rating&place_id=${encodeURIComponent(place.id)}`);
    const data = await res.json();
    view = res.ok && data.ok && typeof data.rating === 'number' ? ratingView(data.rating) : noInfo();
  } catch {
    view = noInfo();
  }
  if (id === openId && dialog.open) valueBox.replaceChildren(view);
}

function tripButton(place) {
  const b = el('button', 'btn btn--primary trip-add');
  b.type = 'button';
  const mark = () => {
    const on = inTrip(place.id);
    b.textContent = on ? t('בטיול שלי ✓') : t('+ לטיול שלי');
    b.setAttribute('aria-pressed', String(on));
  };
  mark();
  b.addEventListener('click', () => {
    if (inTrip(place.id)) return;
    if (addToTrip(place.id, b) === 'full') b.textContent = t('בטיול יש כבר {n} תחנות', { n: MAX_STOPS });
    else mark();
  });
  return b;
}

export function openDetails(place, from) {
  openId += 1;
  opener = from ?? document.activeElement;

  const head = el('div', 'sheet__head');
  const title = el('h2', 'sheet__title', place.name);
  title.id = 'details-title';
  dialog.setAttribute('aria-labelledby', 'details-title');
  const check = el('div', 'card__check');
  check.append(renderBadge(place.verification_level, { interactive: true }),
    el('span', 'caption', t('נבדק לאחרונה: {date}', { date: formatDate(place.last_verified_at) })));
  head.append(title, el('p', 'card__meta', metaText(place)), check);
  const ev = eventEl(place);
  if (ev) check.append(ev);
  const open = openEl(place);
  if (open) check.append(open);
  const tags = tagsEl(place, { full: true });
  if (tags) head.append(tags);
  // "+ לטיול שלי" (28.12.2026, F56): the one main action of the window. Food places are not trip stops.
  if (place.category !== 'food') head.append(tripButton(place));

  const rows = el('ul', 'info-rows');
  const hours = infoRow('clock', t('שעות פתיחה'), place.opening_hours ? place.opening_hours : noInfo());
  hours.valueBox.classList.add('hours-text');
  // No rating for this place: the row is left out, so the sheet does not open on a missing fact (19.12.2026)
  const rating = place.has_rating ? infoRow('star', t('דירוג'), t('טוען...')) : null;
  if (rating) rating.valueBox.setAttribute('aria-live', 'polite');
  const area = infoRow('pin', t('אזור'), areaLabel(place.area));
  // Temporary event (F64): "מ-1.8.2026 עד 27.2.2027", next to the opening hours
  const when = isEvent(place) ? infoRow('calendar', t('תאריכים'), t('מ-{start} עד {end}', { start: fullDate(place.starts_on), end: fullDate(place.ends_on) })) : null;
  rows.append(...[when?.li, hours.li, rating?.li, area.li].filter(Boolean));

  const report = el('button', 'report-link');
  report.type = 'button';
  const flag = icon('flag');
  flag.setAttribute('aria-hidden', 'true');
  report.append(flag, el('span', '', t('דווחו על טעות')));
  const nav = navButtons(place);
  const trust = trustBox(place);
  // The photos (22.12.2026, F46). A place with no photo, or with no recorded source, has no photo row.
  const photos = placePhotos(place.image_file);
  const photoRow = photos.length ? gallery(place, photos) : null;
  // The heart sits on the photo, as on the cards. No photo: next to the badge.
  (photoRow ?? check).append(heartButton(place));
  // New look, stage 2 (28.12.2026, DESIGN.md "המראה החדש"): calm magazine order, the photo first, then the name.
  // 29.12.2026 (Max, UX rec 3): "how do I get there" right under the name, before the long hours text.
  const details = [photoRow, head, nav, rows, trust].filter(Boolean);
  // "And then, to eat" (15.12.2026): follows the place the user opened now
  const food = foodNear(place);
  if (food) {
    const next = foodRow(food, place);
    next.removeAttribute('data-details');
    next.addEventListener('click', () => openDetails(food, opener));
    details.push(next);
  }
  details.push(report);
  const backToDetails = () => {
    body.replaceChildren(...details);
    report.focus();
  };
  report.addEventListener('click', () => renderReportForm(body, place, backToDetails));

  const id = openId;
  const show = () => {
    // Pressed twice, or closed in the meantime: only the last press opens
    if (id !== openId) return;
    body.replaceChildren(...details);
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('.close-btn').focus();
    if (rating) loadRating(place, rating.valueBox, id);
  };
  growFrom(cardOf(from), show);
}

// The card on the main screen that was pressed. Inside another window (chat, surprise) there is no growing.
function cardOf(from) {
  if (dialog.open || from?.closest?.('dialog')) return null;
  return from?.closest?.('.card') ?? null;
}

// The window grows out of the card (22.12.2026). No support, or "reduce motion": it opens as before.
function growFrom(card, show) {
  if (!card || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { show(); return; }
  let shown = false;
  const showOnce = () => { if (!shown) { shown = true; show(); } };
  card.style.viewTransitionName = 'place';
  const move = document.startViewTransition(() => {
    card.style.viewTransitionName = '';
    dialog.style.viewTransitionName = 'place';
    if (!shown) dialog.classList.add('is-growing');
    showOnce();
  });
  // A busy phone may take long to prepare the movement. The window never waits for it more than 0.3 seconds.
  setTimeout(() => { if (!shown) { showOnce(); move.skipTransition(); } }, 300);
  const done = () => {
    dialog.style.viewTransitionName = '';
    // Leaves "is-growing" on while open, so the slide up does not start again. It goes when the window closes.
  };
  move.ready.catch(() => {}); // skipped by the browser (for example a hidden tab): the window is open anyway
  move.finished.then(done, done);
}

// X, a click on the dark background, and Esc (built into <dialog>) close it
dialog.querySelector('.close-btn').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  dialog.classList.remove('is-growing');
  openId += 1;
  if (opener && document.contains(opener)) opener.focus();
  opener = null;
});
