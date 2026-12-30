// The shared card component: renderCard(place, { variant: 'today' | 'shelf', sentence })
// Every text from the data goes in with textContent only.
import { distanceKm } from './near.js';
import { categoryLabel, categoryFallback, areaLabel, areaInLabel, formatDate, imageCredit, tagInfo } from './lists.js';
import { renderBadge } from './badge.js';
import { openState, weekday } from './open-days.js';
import { t } from './i18n.js';
import { eventTag, fullDate } from './events.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Category tile with its icon. It shows when there is no photo, when the photo has no recorded
// source, or when the photo file does not load.
export function tileEl(place) {
  const tile = el('div', `tile tile--${place.category}`);
  tile.setAttribute('aria-hidden', 'true');
  const img = el('img');
  img.src = `img/icons/${place.category}.svg`;
  img.alt = '';
  img.onerror = () => img.remove();
  tile.append(img);
  return tile;
}

// The photo comes from img/places/. Fixed width and height, so the page does not jump while it loads.
// Small WebP copies (320, 480, 720 and 960 pixels wide) sit in img/places/<width>/, so the phone
// downloads only the size it shows (Lighthouse, 15.12.2026). The original stays as the fallback.
const SIZES = {
  // Place details (22.12.2026): 3:2, up to 480px wide
  detail: '(max-width: 480px) calc(113vw - 36px), 506px',
  // Today's card (22.12.2026): the photo is cropped to 3:2 (phone) or taller (computer), so ask for a bit more than its width
  hero: '(max-width: 480px) calc(113vw - 59px), (min-width: 900px) 600px, 500px',
  today: '(max-width: 480px) calc(100vw - 32px), (min-width: 900px) 456px, 448px',
  shelf: '(max-width: 480px) 42vw, (min-width: 900px) 300px, 190px'
};

export const WIDTHS = [320, 480, 720, 960];

export function imageSrcset(file) {
  const stem = file.replace(/\.(jpg|webp)$/, '');
  return WIDTHS.map(w => `img/places/${w}/${stem}.webp ${w}w`).join(', ');
}

// decorative: the image sits inside a button that already says the name (shelf card), so the screen
// reader gets an empty alt and does not read the name twice (17.12.2026)
export function media(place, { eager, size = 'today', decorative = false }) {
  const box = el('div', 'card__media');
  if (!imageCredit(place.image_file)) {
    box.append(tileEl(place));
    return box;
  }
  const img = el('img', 'card__img');
  img.alt = `${place.name}, ${categoryLabel(place.category)}`;
  img.width = 1600;
  img.height = 900;
  img.loading = eager ? 'eager' : 'lazy';
  img.decoding = 'async';
  // Today's card is the largest thing on the screen: ask for it first
  if (eager) img.fetchPriority = 'high';
  img.sizes = SIZES[size] ?? SIZES.today;
  img.srcset = imageSrcset(place.image_file);
  img.src = `img/places/${place.image_file}`;
  // No small copy yet (a new photo): use the original. The original does not load either: the tile.
  img.onerror = () => {
    if (img.srcset) {
      img.removeAttribute('srcset');
      img.removeAttribute('sizes');
      img.src = `img/places/${place.image_file}`;
    } else {
      img.replaceWith(tileEl(place));
    }
  };
  box.append(img);
  // An illustration, not a photo of the place: say so on the image
  if (imageCredit(place.image_file).illustration) {
    img.alt = `${t('איור')}: ${img.alt}`;
    box.append(el('span', 'card__illus', t('איור')));
  }
  // A free stock photo that shows the style, not the place itself (food 14.12.2026, two leisure places 15.12.2026)
  if (imageCredit(place.image_file).stock) {
    img.alt = `${t('תמונה להמחשה')}: ${img.alt}`;
    box.append(el('span', 'card__illus', t('תמונה להמחשה')));
  }
  if (decorative) img.alt = '';
  return box;
}

// "And then, to eat" (15.12.2026): a small button under today's card and in place details.
// It opens the details of a verified food place in the same area. Text goes in with textContent only.
// `after` = the place it follows. A food place 10 km away or more says so, also on the daily card.
export function foodRow(food, after = null) {
  const row = el('button', 'food-next');
  row.type = 'button';
  row.dataset.details = '';
  row.dataset.foodId = food.id;
  // A fork and knife drawn as a line icon (29.12.2026, Max): it takes the text colour, so it fits on the photo too
  const icon = el('span', 'food-next__icon');
  icon.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 3-3 6v3h3v9');
  svg.append(path);
  icon.append(svg);
  const text = el('span', 'food-next__text');
  const name = el('span', 'food-next__name', food.name);
  const km = Number.isFinite(after?.lat) && Number.isFinite(food.lat) ? distanceKm(after, food) : 0;
  const far = km >= 10;
  name.append(el('span', 'food-next__area', ` · ${areaLabel(food.area)}${far ? t(', כ-{km} ק"מ משם', { km: Math.round(km) }) : ''}`));
  if (far) row.classList.add('food-next--far');
  text.append(el('span', 'food-next__label', t('ואחרי זה לאכול')), ' ', name);
  // No aria-label: the spoken name is the visible text, so voice control finds the button (WCAG 2.5.3).
  row.append(icon, text, ' ', renderBadge(food.verification_level));
  return row;
}

// "22 דצמבר, יום שלישי" (22.12.2026): a small calendar page that says this is the pick of today.
// The date is the Israel date from the server. No valid date: no page.
const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'].map(m => t(m));
const WEEKDAYS = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת'].map(d => t(d));
export function calendarParts(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? '');
  if (!m || !MONTHS[m[2] - 1]) return null;
  return { day: String(Number(m[3])), month: MONTHS[m[2] - 1], weekday: WEEKDAYS[weekday(date)] };
}
function calendarEl(date) {
  const parts = calendarParts(date);
  if (!parts) return null;
  const box = el('time', 'cal');
  box.dateTime = date;
  // One sentence for the screen reader, three lines for the eyes
  box.append(el('span', 'sr-only', t('{weekday}, {day} ב{month}', parts)));
  for (const key of ['month', 'day', 'weekday']) {
    const line = el('span', `cal__${key}`, parts[key]);
    line.setAttribute('aria-hidden', 'true');
    box.append(line);
  }
  return box;
}

// The strip under today's photo (22.12.2026): the badge, the source and the check date in one place.
// No recorded source: only the badge and the date, never a guess.
function trustStrip(place) {
  const strip = el('div', `strip strip--${place.verification_level}`);
  const what = el('span', 'strip__what');
  what.append(renderBadge(place.verification_level, { interactive: true }));
  if (place.verification_source) what.append(' ', el('span', 'strip__source', t('מול {source}', { source: place.verification_source })));
  const date = el('span', 'strip__date', t('נבדק'));
  // The phone has no room for the word "לאחרונה": hidden from the eyes there, still read aloud
  date.append(el('span', 'strip__last', ` ${t('לאחרונה')}`), `: ${formatDate(place.last_verified_at)}`);
  strip.append(what, ' ', date);
  return strip;
}

// "מתאים ל" (15.12.2026): small tags, or null when the place has none. full = the long label (details).
export function tagsEl(place, { full = false } = {}) {
  // Food type and kosher are only for the filter (24.12.2026, F52), not pills on the card
  const tags = (place.tags ?? []).map(tagInfo).filter(t => t && !t.group);
  if (tags.length === 0) return null;
  const box = el('span', 'tags');
  box.setAttribute('aria-label', t('מתאים ל: ') + tags.map(x => x.label).join(', '));
  box.setAttribute('role', 'note');
  for (const t of tags) {
    const pill = el('span', 'tag-pill');
    pill.setAttribute('aria-hidden', 'true');
    pill.append(el('span', 'tag-pill__icon', t.icon), document.createTextNode(full ? t.label : t.short));
    box.append(pill);
  }
  return box;
}

// "פתוח היום / סגור היום" (15.12.2026). The date is the Israel date from the server (data.date).
let todayDate = '';
export const setTodayDate = d => { todayDate = d ?? ''; };
export const getTodayDate = () => todayDate;
export function openEl(place) {
  const state = openState(place, todayDate);
  if (!state) return null;
  return el('span', `open-pill open-pill--${state}`, state === 'open' ? t('פתוח היום') : t('סגור היום'));
}

// Temporary event (F64, DESIGN.md): "עד 15.2", and in the last 3 days a countdown in the dark look.
// A regular place: null. The date is the same Israel date as "פתוח היום".
const SVG_NS = 'http://www.w3.org/2000/svg';
export function calendarIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const d of ['M4 6h16v15H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4']) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}
export function eventEl(place) {
  const tag = eventTag(place, todayDate);
  if (!tag) return null;
  const pill = el('span', `event-pill${tag.hot ? ' event-pill--hot' : ''}`);
  pill.dataset.left = String(tag.left);
  // The screen reader hears the whole fact, also in the countdown days
  pill.setAttribute('aria-label', t('אירוע זמני, עד {date}', { date: fullDate(place.ends_on) }));
  pill.setAttribute('role', 'note');
  const text = el('span', 'event-pill__text', t(tag.key, tag.vars));
  text.setAttribute('aria-hidden', 'true');
  pill.append(calendarIcon(), text);
  return pill;
}

export const metaText = place => `${categoryLabel(place.category)} · ${areaLabel(place.area)}`;

// The fixed sentences from lib/template.js, new and old form. They are not written by AI, so they get no AI note.
const isTemplateSentence = (place, sentence) => {
  const text = categoryFallback(place.category);
  return (text !== '' && sentence === `${place.name}: ${text}`)
    || sentence === `${place.name}, ${categoryLabel(place.category)} ${areaInLabel(place.area)}`.trim();
};

export function renderCard(place, { variant, sentence = '', distance = '' }) {
  const date = formatDate(place.last_verified_at);

  // Today's card (22.12.2026, Max chose direction ד): framed photo, trust strip, calendar page
  if (variant === 'today') {
    const card = el('article', 'card card--today');
    card.dataset.placeId = place.id;
    const photo = el('div', 'today__photo');
    photo.append(media(place, { eager: true, size: 'hero' }), trustStrip(place));

    const body = el('div', 'card__body');
    // The sun is decoration: hidden from screen readers (17.12.2026)
    const todayTag = el('span', 'tag-today');
    const sun = el('span', '', '☀');
    sun.setAttribute('aria-hidden', 'true');
    todayTag.append(sun, ` ${t('טיול היום')}`);
    const names = el('div', 'today__names');
    names.append(todayTag, el('h2', 'card__title', place.name), el('p', 'card__meta', metaText(place)));
    const head = el('div', 'today__head');
    const cal = calendarEl(todayDate);
    if (cal) head.append(cal);
    head.append(names);
    body.append(head);

    const facts = el('div', 'today__facts');
    const open = openEl(place);
    if (open) facts.append(open);
    const tags = tagsEl(place);
    if (tags) facts.append(tags);
    if (facts.childElementCount) body.append(facts);

    body.append(el('p', 'card__sentence', sentence));
    if (sentence && !isTemplateSentence(place, sentence)) {
      body.append(el('p', 'caption card__ai-note', t('המשפט נוסח בעזרת בינה מלאכותית')));
    }
    const more = el('button', 'link-btn', t('לפרטים ‹'));
    more.type = 'button';
    more.dataset.details = '';
    // main.js adds "ואחרי זה לאכול" to this row
    const foot = el('div', 'today__foot');
    foot.append(more);
    body.append(foot);
    card.append(photo, body);
    return card;
  }

  // Shelf card: the whole card is one button that opens place details
  const card = el('button', 'card card--shelf');
  card.type = 'button';
  card.dataset.placeId = place.id;
  card.dataset.details = '';
  const label = el('span', 'card__body');
  label.append(
    el('span', 'card__title', place.name),
    el('span', 'card__meta', metaText(place)),
    renderBadge(place.verification_level),
    el('span', 'caption', t('נבדק: {date}', { date }))
  );
  // "קרוב אליי" (15.12.2026): distance only when the user asked for it
  if (distance) label.append(el('span', 'near-dist', distance));
  const ev = eventEl(place);
  if (ev) label.append(ev);
  const open = openEl(place);
  if (open) label.append(open);
  const tags = tagsEl(place);
  if (tags) label.append(tags);
  card.append(media(place, { eager: false, size: 'shelf', decorative: true }), label);
  return card;
}
