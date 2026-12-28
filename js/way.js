// "בדרך" (28.12.2026, F57, DESIGN.md "המראה החדש" screen 5): the next stop of my trip on a full photo.
// "הייתי כאן": hold the button for a moment and get a stamp. A plain tap or the keyboard asks once instead,
// so the hold is never the only way. Then the polaroid: an own photo, a short sentence and "מה אהבתם כאן?",
// and a similar verified place in Israel. Text goes in with textContent only.
import { t } from './i18n.js';
import { media, metaText } from './card.js';
import { getTrip, getBeen, beenAt, markBeen, addToTrip, inTrip, isSaved, NOTE_MAX } from './mine.js';
import { cleanPhoto, putPhoto } from './photos.js';
import { openSheet, closeSheet } from './trip.js';
import { distanceKm } from './near.js';

const details = () => import('./details.js');

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- Pure ----------
const point = p => (Number.isFinite(p?.lat) && Number.isFinite(p?.lng) ? { lat: p.lat, lng: p.lng } : null);
const fits = (like, p) => (like.tag ? (p.tags ?? []).includes(like.tag) : (like.categories ?? []).includes(p.category));
// A verified place like the one they loved: the first chosen like, else the same category. Nearest first.
export function similarPlace(place, chosen, likes, places, skip) {
  const rules = chosen.map(id => likes.find(l => l.id === id)).filter(Boolean);
  if (!rules.length) rules.push({ categories: [place.category] });
  const at = point(place);
  for (const rule of rules) {
    const found = places
      .filter(p => p.id !== place.id && !skip.has(p.id) && p.verification_level === 'verified' && fits(rule, p))
      .map(p => ({ p, km: at && point(p) ? distanceKm(at, point(p)) : Infinity }))
      .sort((a, b) => a.km - b.km)[0];
    if (found) return { place: found.p, like: rule.label ?? null };
  }
  return null;
}

// ---------- Screen ----------
const box = typeof document !== 'undefined' ? document.getElementById('way-screen') : null;
let byId = new Map();
let likes = [];
let toTrip = () => {};
const ready = box ? fetch('data/likes.json').then(r => r.json()).then(l => { likes = l; }).catch(() => {}) : Promise.resolve();
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function setWayPlaces(map, goTrip) {
  byId = map;
  toTrip = goTrip;
  if (box && box.offsetParent) renderWay();
}

export async function renderWay() {
  await ready;
  const trip = getTrip().map(id => byId.get(id)).filter(Boolean);
  const next = trip.find(p => !beenAt(p.id));
  const title = el('h2', 'way__title', t('בדרך'));
  title.tabIndex = -1;
  if (!next) {
    const empty = el('div', 'trip__empty');
    const go = el('button', 'btn btn--primary', trip.length ? t('לטיול שלי') : t('לבנות טיול'));
    go.type = 'button';
    go.addEventListener('click', () => toTrip());
    empty.append(el('p', '', trip.length ? t('סימנתם את כל התחנות. כל הכבוד!') : t('עוד אין טיול. בוחרים תחנות, והתחנה הבאה תופיע כאן.')), go);
    box.replaceChildren(title, empty);
    return;
  }
  const n = trip.indexOf(next) + 1;
  const stage = el('article', 'way__stage');
  stage.append(media(next, { eager: true, size: 'today' }));
  const body = el('div', 'way__body');
  body.append(el('p', 'way__kicker', t('התחנה הבאה · {n} מתוך {all}', { n, all: trip.length })),
    el('h3', 'way__name', next.name), el('p', 'way__meta', metaText(next)));
  stage.append(body);

  const { navUrls } = await details();
  const urls = navUrls(next);
  const navRow = el('div', 'nav-row way__nav');
  if (urls) {
    for (const [name, href] of [['Waze', urls.waze], ['Google Maps', urls.maps]]) {
      const a = el('a', 'nav-btn', name);
      a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.dir = 'ltr';
      a.setAttribute('aria-label', t('ניווט ל{name} ב-{app}, נפתח בחלון חדש', { name: next.name, app: name }));
      navRow.append(a);
    }
  }
  const more = el('button', 'way__more', t('לפרטים'));
  more.type = 'button';
  more.addEventListener('click', async () => (await details()).openDetails(next, more));

  const hold = el('button', 'way__hold');
  hold.type = 'button';
  const ring = el('span', 'way__ring');
  ring.setAttribute('aria-hidden', 'true');
  hold.append(ring, el('span', 'way__hold-text', t('הייתי כאן')));
  holdButton(hold, ring, () => arrive(next, hold), () => confirmArrive(next, hold));

  box.replaceChildren(title, stage, hold, el('p', 'way__hint', t('מחזיקים את הכפתור רגע, או לוחצים עליו פעם אחת.')), navRow, more);
}

// Hold = done. A short tap, Enter or Space = the question. Leaving the button before the end cancels.
function holdButton(button, ring, done, ask) {
  const LONG = 800;
  let timer = 0, start = 0, held = false;
  button.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    held = false; start = performance.now();
    button.classList.add('is-holding');
    if (!reduce()) ring.style.animationDuration = `${LONG}ms`;
    timer = setTimeout(() => { held = true; button.classList.remove('is-holding'); done(); }, LONG);
  });
  const stop = () => { clearTimeout(timer); button.classList.remove('is-holding'); };
  button.addEventListener('pointerup', stop);
  button.addEventListener('pointerleave', stop);
  button.addEventListener('pointercancel', stop);
  button.addEventListener('contextmenu', e => e.preventDefault());
  button.addEventListener('click', e => {
    if (held) { held = false; return; }
    if (e.detail === 0 || performance.now() - start < LONG) ask();
  });
}

function confirmArrive(place, from) {
  const yes = el('button', 'btn btn--primary', t('כן, הייתי כאן'));
  const no = el('button', 'btn btn--secondary', t('עוד לא'));
  yes.type = no.type = 'button';
  yes.addEventListener('click', () => { closeSheet(); arrive(place, from); });
  no.addEventListener('click', () => closeSheet());
  const acts = el('div', 'stop__acts');
  acts.append(yes, no);
  openSheet([el('h2', 'sheet__title', t('לסמן שהייתם ב{name}?', { name: place.name })), acts], from);
}

// The stamp, then the polaroid
function arrive(place, from) {
  markBeen(place.id);
  try { navigator.vibrate?.([30, 40, 60]); } catch { /* no vibration */ }
  const stamp = el('div', 'way__stamp', t('הייתי כאן ✓'));
  stamp.setAttribute('aria-hidden', 'true');
  box.append(stamp);
  const live = el('p', 'sr-only');
  live.setAttribute('role', 'status');
  box.append(live);
  live.textContent = t('סומן: הייתם ב{name}', { name: place.name });
  setTimeout(() => { stamp.remove(); memo(place, from); }, reduce() ? 0 : 700);
}

function memo(place, from) {
  const chosen = new Set(beenAt(place.id)?.likes ?? []);
  let photo = null;
  const title = el('h2', 'sheet__title', t('שומרים את הרגע?'));
  const sub = el('p', 'caption', isSaved() ? t('הזיכרון נשמר רק בדפדפן הזה. התמונה לא נשלחת לשום מקום.') : t('בלי אישור לשמירה, הזיכרון נשאר רק עד שסוגרים את הדף.'));
  const pol = el('div', 'polaroid');
  const pic = el('div', 'polaroid__pic');
  pic.append(media(place, { size: 'today', decorative: true }));
  const fileId = 'memo-photo';
  const label = el('label', 'btn btn--secondary polaroid__add', t('+ תמונה שלכם'));
  label.htmlFor = fileId;
  const input = el('input', 'sr-only');
  input.type = 'file'; input.accept = 'image/*'; input.id = fileId;
  input.addEventListener('change', async () => {
    const f = input.files?.[0];
    if (!f) return;
    try {
      photo = await cleanPhoto(f);
      const img = el('img', 'polaroid__own');
      img.src = photo;
      img.alt = t('התמונה שלכם');
      pic.replaceChildren(img);
      label.textContent = t('להחליף תמונה');
      label.append(input);
    } catch { label.textContent = t('לא הצלחנו לפתוח את התמונה'); label.append(input); }
  });
  label.append(input);
  const noteId = 'memo-note';
  const noteLabel = el('label', 'polaroid__label', t('משפט קצר על הרגע'));
  noteLabel.htmlFor = noteId;
  const note = el('textarea', 'polaroid__note');
  note.id = noteId; note.maxLength = NOTE_MAX; note.rows = 2;
  note.value = beenAt(place.id)?.note ?? '';
  note.placeholder = t('למשל: השקיעה מהתצפית');
  pol.append(pic, noteLabel, note);

  const likeTitle = el('h3', 'stop__sub', t('מה אהבתם כאן?'));
  likeTitle.id = 'memo-likes';
  const chips = el('div', 'pick__moods memo__likes');
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-labelledby', 'memo-likes');
  for (const l of likes) {
    const b = el('button', 'pick__mood', t(l.label));
    b.type = 'button';
    b.setAttribute('aria-pressed', String(chosen.has(l.id)));
    b.addEventListener('click', () => {
      chosen.has(l.id) ? chosen.delete(l.id) : chosen.add(l.id);
      b.setAttribute('aria-pressed', String(chosen.has(l.id)));
    });
    chips.append(b);
  }
  const save = el('button', 'btn btn--primary', t('לשמור את הרגע'));
  const skip = el('button', 'btn btn--secondary', t('דילוג'));
  save.type = skip.type = 'button';
  save.addEventListener('click', async () => {
    markBeen(place.id, { likes: [...chosen], note: note.value.trim() });
    if (photo) await putPhoto(place.id, photo, isSaved());
    after(place, [...chosen], from);
  });
  skip.addEventListener('click', () => after(place, [], from));
  const acts = el('div', 'stop__acts');
  acts.append(save, skip);
  openSheet([title, sub, pol, label, likeTitle, chips, acts], from);
}

// "אהבתם X? אולי גם Y": a similar verified place in Israel, never abroad
function after(place, chosen, from) {
  const skip = new Set([...getTrip(), ...getBeen().map(b => b.id)]);
  const sim = similarPlace(place, chosen, likes, [...byId.values()], skip);
  if (!sim) { closeSheet(); renderWay(); return; }
  const card = el('div', 'similar');
  const pic = el('div', 'similar__pic');
  pic.append(media(sim.place, { size: 'today', decorative: true }));
  const text = el('div', 'similar__text');
  text.append(el('p', 'caption', sim.like ? t('אהבתם {like}? אולי גם:', { like: t(sim.like) }) : t('אולי גם:')),
    el('p', 'similar__name', sim.place.name), el('p', 'caption', metaText(sim.place)));
  card.append(pic, text);
  const add = el('button', 'btn btn--primary', inTrip(sim.place.id) ? t('בטיול שלי ✓') : t('+ לטיול שלי'));
  const done = el('button', 'btn btn--secondary', t('להמשיך'));
  add.type = done.type = 'button';
  add.addEventListener('click', () => { addToTrip(sim.place.id, add); add.textContent = t('בטיול שלי ✓'); });
  done.addEventListener('click', () => { closeSheet(); renderWay(); });
  const acts = el('div', 'stop__acts');
  acts.append(add, done);
  openSheet([el('h2', 'sheet__title', t('נשמר במפה שלכם')), card, acts], from);
}
