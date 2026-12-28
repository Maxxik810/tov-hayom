// "שלי" (28.12.2026, F56-F57, product-10 "אזור שלי"): the trip the visitor builds, kept only in this browser.
// Same rule as the favorites: nothing is stored before a yes, and the key itself is the consent.
// Without a yes the trip lives only until the page closes. Nothing is sent to a server, to AI or to n8n.
import { t } from './i18n.js';
import { clearPhotos } from './photos.js';
export const KEY = 'tov-hayom-mine';
export const MAX_STOPS = 6;

// The stored text -> a clean trip, or null when there was no yes. Pure, so tests run it without a browser.
export function readMine(raw) {
  if (raw === null || raw === undefined) return null;
  try {
    const data = JSON.parse(raw);
    const trip = data?.trip;
    return {
      trip: Array.isArray(trip) ? [...new Set(trip.filter(id => typeof id === 'string'))].slice(0, MAX_STOPS) : [],
      been: cleanBeen(data?.been)
    };
  } catch {
    return { trip: [], been: [] };
  }
}
// "הייתי כאן" entries: place id, date, the chosen likes and a short sentence. One entry per place.
export function cleanBeen(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.filter(b => b && typeof b.id === 'string' && !seen.has(b.id) && seen.add(b.id)).map(b => ({
    id: b.id,
    at: typeof b.at === 'string' ? b.at.slice(0, 10) : '',
    likes: Array.isArray(b.likes) ? b.likes.filter(x => typeof x === 'string').slice(0, 6) : [],
    note: typeof b.note === 'string' ? b.note.slice(0, NOTE_MAX) : ''
  }));
}
export const NOTE_MAX = 120;

// Pure list moves, used by the trip screen and tested on their own
export const withStop = (trip, id) => (trip.includes(id) || trip.length >= MAX_STOPS ? trip : [...trip, id]);
export const withoutStop = (trip, id) => trip.filter(x => x !== id);
export const earlier = (trip, id) => {
  const i = trip.indexOf(id);
  if (i <= 0) return trip;
  const next = [...trip];
  [next[i - 1], next[i]] = [next[i], next[i - 1]];
  return next;
};
export const swapped = (trip, id, to) => (trip.includes(to) ? trip : trip.map(x => (x === id ? to : x)));

function load() {
  try { return readMine(localStorage.getItem(KEY)); } catch { return null; }
}
let saved = load();               // null = no yes yet
let memory = saved?.trip ?? [];   // the trip right now, saved or not
let been = saved?.been ?? [];     // the "הייתי כאן" entries right now

export const getTrip = () => memory;
export const inTrip = id => memory.includes(id);
export const isSaved = () => saved !== null;
export const getBeen = () => been;
export const beenAt = id => been.find(b => b.id === id) ?? null;

function changed() {
  document.dispatchEvent(new CustomEvent('mine-changed'));
}
function persist() {
  if (saved === null) return;
  try { localStorage.setItem(KEY, JSON.stringify({ trip: memory, been })); saved = { trip: memory, been }; } catch { /* stays in memory */ }
}
function write(next) {
  memory = next;
  persist();
  changed();
}
// "הייתי כאן" (stage 5): kept the same way as the trip, after the same yes
export function markBeen(id, { likes = [], note = '' } = {}, today = new Date().toISOString()) {
  been = cleanBeen([{ id, at: beenAt(id)?.at || today, likes, note }, ...been.filter(b => b.id !== id)]);
  persist();
  changed();
}

// ---------- The question on the first add ----------
const askBox = () => document.getElementById('mine-ask');
let pending = null;
let askedThisVisit = false;

// Adds a place. The first time, the question opens; "לא עכשיו" keeps the trip for this visit only.
export function addToTrip(id, from) {
  if (memory.includes(id)) return 'already';
  if (memory.length >= MAX_STOPS) return 'full';
  write(withStop(memory, id));
  if (saved === null && !askedThisVisit && askBox()) {
    askedThisVisit = true;
    pending = { from };
    askBox().showModal();
    askBox().querySelector('h2').focus();
  }
  return 'added';
}
export const removeFromTrip = id => write(withoutStop(memory, id));
export const moveEarlier = id => write(earlier(memory, id));
export const replaceStop = (id, to) => write(swapped(memory, id, to));

export function clearMine() {
  try { localStorage.removeItem(KEY); } catch { /* nothing was stored */ }
  clearPhotos();
  saved = null;
  askedThisVisit = false;
  memory = [];
  been = [];
  changed();
}

function setup() {
  const box = askBox();
  if (!matchMedia('(pointer: coarse)').matches) box.querySelector('h2').textContent = t('לשמור את הטיול במחשב הזה?');
  box.querySelector('[data-mine-yes]').addEventListener('click', () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ trip: memory, been }));
      saved = { trip: memory, been };
    } catch { /* blocked: the trip stays for this visit */ }
    box.close();
  });
  box.querySelector('[data-mine-close]').addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => {
    const from = pending?.from;
    pending = null;
    if (from && document.contains(from)) from.focus();
  });
  window.addEventListener('storage', e => {
    if (e.key !== KEY && e.key !== null) return;
    saved = load();
    memory = saved?.trip ?? memory;
    been = saved?.been ?? been;
    changed();
  });
}
if (typeof document !== 'undefined' && askBox()) setup();
