// The shared card component: renderCard(place, { variant: 'today' | 'shelf', sentence })
// Every text from the data goes in with textContent only.
import { categoryLabel, categoryFallback, areaLabel, areaInLabel, formatDate, imageCredit, tagInfo } from './lists.js';
import { renderBadge } from './badge.js';
import { openState } from './open-days.js';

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
    img.alt = `איור: ${img.alt}`;
    box.append(el('span', 'card__illus', 'איור'));
  }
  // A free stock photo that shows the style, not the place itself (food 14.12.2026, two leisure places 15.12.2026)
  if (imageCredit(place.image_file).stock) {
    img.alt = `תמונה להמחשה: ${img.alt}`;
    box.append(el('span', 'card__illus', 'תמונה להמחשה'));
  }
  if (decorative) img.alt = '';
  return box;
}

// "And then, to eat" (15.12.2026): a small button under today's card and in place details.
// It opens the details of a verified food place in the same area. Text goes in with textContent only.
export function foodRow(food) {
  const row = el('button', 'food-next');
  row.type = 'button';
  row.dataset.details = '';
  row.dataset.foodId = food.id;
  const icon = el('span', 'food-next__icon', '🍽️');
  icon.setAttribute('aria-hidden', 'true');
  const text = el('span', 'food-next__text');
  text.append(el('span', 'food-next__label', 'ואחרי זה לאכול'), ' ', el('span', 'food-next__name', `${food.name} · ${areaLabel(food.area)}`));
  // No aria-label: the spoken name is the visible text, so voice control finds the button (WCAG 2.5.3).
  row.append(icon, text, ' ', renderBadge(food.verification_level));
  return row;
}

// "מתאים ל" (15.12.2026): small tags, or null when the place has none. full = the long label (details).
export function tagsEl(place, { full = false } = {}) {
  const tags = (place.tags ?? []).map(tagInfo).filter(Boolean);
  if (tags.length === 0) return null;
  const box = el('span', 'tags');
  box.setAttribute('aria-label', 'מתאים ל: ' + tags.map(t => t.label).join(', '));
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
  return el('span', `open-pill open-pill--${state}`, state === 'open' ? 'פתוח היום' : 'סגור היום');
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

  if (variant === 'today') {
    const card = el('article', 'card card--today');
    card.dataset.placeId = place.id;
    const body = el('div', 'card__body');
    const check = el('div', 'card__check');
    check.append(renderBadge(place.verification_level, { interactive: true }), el('span', 'caption', `נבדק לאחרונה: ${date}`));
    // The sun is decoration: hidden from screen readers (17.12.2026)
    const todayTag = el('span', 'tag-today');
    const sun = el('span', '', '☀');
    sun.setAttribute('aria-hidden', 'true');
    todayTag.append(sun, ' טיול היום');
    body.append(
      todayTag,
      el('h2', 'card__title', place.name),
      el('p', 'card__meta', metaText(place)),
      check,
      el('p', 'card__sentence', sentence)
    );
    const tags = tagsEl(place);
    if (tags) body.insertBefore(tags, check);
    const open = openEl(place);
    if (open) check.append(open);
    if (sentence && !isTemplateSentence(place, sentence)) {
      body.append(el('p', 'caption card__ai-note', 'המשפט נוסח בעזרת בינה מלאכותית'));
    }
    const more = el('button', 'link-btn', 'לפרטים ‹');
    more.type = 'button';
    more.dataset.details = '';
    body.append(more);
    card.append(media(place, { eager: true }), body);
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
    el('span', 'caption', `נבדק: ${date}`)
  );
  // "קרוב אליי" (15.12.2026): distance only when the user asked for it
  if (distance) label.append(el('span', 'near-dist', distance));
  const open = openEl(place);
  if (open) label.append(open);
  const tags = tagsEl(place);
  if (tags) label.append(tags);
  card.append(media(place, { eager: false, size: 'shelf', decorative: true }), label);
  return card;
}
