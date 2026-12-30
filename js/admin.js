// Admin screen: sign-in (Supabase Auth only), places table, edit form, "blocked" switch.
// All data goes through /api/trip with the admin token. The browser never reads a table.
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';
import { loadLists, categoryLabel, areaLabel, formatDate } from './lists.js';
import { renderBadge } from './badge.js';
import { eventDatesError } from './events.js';

// Read the link from the email before the client clears it from the address
const linkParams = new URLSearchParams(location.hash.slice(1));
const isRecovery = linkParams.get('type') === 'recovery' && linkParams.has('access_token');
const linkFailed = linkParams.has('error');

const auth = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY).auth;

const $ = id => document.getElementById(id);
const loginView = $('login-view');
const placesView = $('places-view');
const logoutBtn = $('logout');
const tbody = $('places-body');
const savedMsg = $('saved');
const editDialog = $('edit-dialog');
const editForm = $('edit-form');
const confirmDialog = $('confirm-dialog');

// What admin_list returned
const state = { date: null, todayIds: [], places: [] };
let lists = null;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- calls to the function ----------
class AuthError extends Error {}

async function api(action, body) {
  const { data } = await auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new AuthError();

  const res = await fetch(`/api/trip?action=${action}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (res.status === 401) throw new AuthError();
  let json = null;
  try { json = await res.json(); } catch { /* not JSON */ }
  if (!res.ok || !json?.ok) throw new Error(json?.message || 'משהו השתבש. נסו שוב');
  return json;
}

// A 401 or a missing session: sign out and show the sign-in form
async function handleError(err, showMessage) {
  if (err instanceof AuthError) {
    await auth.signOut().catch(() => {});
    showLogin('צריך להיכנס שוב');
    return;
  }
  console.error(err);
  showMessage(err.message || 'משהו השתבש. נסו שוב');
}

// ---------- 8. sign-in ----------
function showLogin(message = '') {
  $('reset-view').hidden = true;
  $('login-info').textContent = '';
  placesView.hidden = true;
  logoutBtn.hidden = true;
  loginView.hidden = false;
  $('login-error').textContent = message;
  $('login-email').focus();
}

$('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('login-email').value.trim();
  const password = $('login-password').value;
  const errorBox = $('login-error');
  errorBox.textContent = '';
  if (!email || !password) {
    errorBox.textContent = 'צריך למלא מייל וסיסמה';
    return;
  }
  const submit = $('login-submit');
  submit.disabled = true;
  try {
    const { error } = await auth.signInWithPassword({ email, password });
    if (error) {
      errorBox.textContent = 'המייל או הסיסמה לא נכונים';
      return;
    }
    $('login-password').value = '';
    await showPlaces();
  } finally {
    submit.disabled = false;
  }
});

// ---------- 8b. forgotten password (22.12.2026) ----------
// The reply is the same for every address, so it does not reveal which one is the admin's.
$('forgot').addEventListener('click', async () => {
  const email = $('login-email').value.trim();
  $('login-error').textContent = '';
  $('login-info').textContent = '';
  if (!email) {
    $('login-error').textContent = 'קודם כתבו את המייל, ואז לחצו שוב';
    $('login-email').focus();
    return;
  }
  $('forgot').disabled = true;
  try {
    const { error } = await auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/admin.html` });
    if (error) $('login-error').textContent = 'המייל לא נשלח. נסו שוב בעוד שעה';
    else $('login-info').textContent = 'אם זה המייל של המנהל, נשלח אליו קישור. בדקו גם בספאם';
  } finally {
    $('forgot').disabled = false;
  }
});

function showReset() {
  loginView.hidden = true;
  placesView.hidden = true;
  logoutBtn.hidden = true;
  $('reset-view').hidden = false;
  $('reset-password').focus();
}

$('reset-form').addEventListener('submit', async e => {
  e.preventDefault();
  const password = $('reset-password').value;
  const errorBox = $('reset-error');
  errorBox.textContent = '';
  if (password.length < 12) { errorBox.textContent = 'הסיסמה קצרה מדי. צריך לפחות 12 תווים'; return; }
  if (password !== $('reset-again').value) { errorBox.textContent = 'שתי הסיסמאות לא זהות'; return; }
  const submit = $('reset-submit');
  submit.disabled = true;
  try {
    const { error } = await auth.updateUser({ password });
    if (error) {
      errorBox.textContent = error.code === 'same_password' ? 'זו הסיסמה הקודמת. בחרו סיסמה אחרת' : 'הסיסמה לא נשמרה. בקשו קישור חדש ונסו שוב';
      return;
    }
    $('reset-form').reset();
    $('reset-view').hidden = true;
    await auth.signOut({ scope: 'others' }).catch(() => {});
    await showPlaces();
    showSaved('הסיסמה הוחלפה');
  } finally {
    submit.disabled = false;
  }
});

logoutBtn.addEventListener('click', async () => {
  await auth.signOut().catch(() => {});
  showLogin();
});

// ---------- 9. places table ----------
const byName = (a, b) => a.name.localeCompare(b.name, 'he');
// Open reports of a place, newest first
const openReportList = place => (Array.isArray(place.reports) ? place.reports : [])
  .filter(r => r && (r.status ?? 'open') === 'open')
  .sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')));
const isUrgent = r => r?.ai?.urgency === 'urgent';

async function showPlaces() {
  loginView.hidden = true;
  logoutBtn.hidden = false;
  placesView.hidden = false;
  $('list-error').textContent = '';
  tbody.replaceChildren(rowMessage('טוען...'));
  try {
    const [data] = await Promise.all([api('admin_list'), loadLists().then(l => { lists = l; }), loadReportTypes()]);
    state.date = data.date;
    state.todayIds = data.today_place_ids ?? [];
    state.places = data.places.sort(byName);
    renderTable();
  } catch (err) {
    tbody.replaceChildren();
    await handleError(err, msg => { $('list-error').textContent = msg; });
  }
}

function rowMessage(text) {
  const tr = el('tr');
  const td = el('td', 'caption', text);
  td.colSpan = 7;
  tr.append(td);
  return tr;
}

function renderTable() {
  tbody.replaceChildren(...state.places.map(renderRow));
  $('count').textContent = `${state.places.length} מקומות`;
}

function renderRow(place) {
  const tr = el('tr');
  tr.dataset.id = place.id;
  if (place.is_blocked || place.verification_level === 'unsafe') tr.classList.add('is-muted');

  // Name: a real button, so the row opens with the keyboard too
  const nameCell = el('td');
  const nameWrap = el('div', 'cell-name__inner');
  nameCell.append(nameWrap);
  const nameBtn = el('button', 'name-btn', place.name);
  nameBtn.type = 'button';
  nameBtn.addEventListener('click', () => openEdit(place.id));
  nameWrap.append(nameBtn);
  if (state.todayIds.includes(place.id)) nameWrap.append(el('span', 'tag-today', 'היום'));

  const levelCell = el('td');
  levelCell.append(renderBadge(place.verification_level));

  const open = openReportList(place);
  const reportsCell = el('td');
  if (open.length > 0) {
    const urgent = open.some(isUrgent);
    const pill = el('span', `reports-pill${urgent ? ' reports-pill--urgent' : ''}`);
    pill.append(flagIcon(), el('span', '', String(open.length)));
    if (urgent) pill.append(el('span', '', 'דחוף'));
    pill.setAttribute('aria-label', `${open.length} דיווחים פתוחים${urgent ? ', אחד מהם דחוף' : ''}`);
    reportsCell.append(pill);
  } else {
    reportsCell.textContent = '—';
  }

  const blockCell = el('td');
  blockCell.append(renderSwitch(place));

  tr.append(
    nameCell,
    el('td', '', categoryLabel(place.category)),
    el('td', '', areaLabel(place.area)),
    levelCell,
    el('td', 'cell-date', place.last_verified_at ? formatDate(place.last_verified_at) : '—'),
    reportsCell,
    blockCell
  );
  // A click anywhere on the row (except the switch) opens the edit form
  tr.addEventListener('click', e => {
    if (!e.target.closest('button')) openEdit(place.id);
  });
  return tr;
}

// ---------- 11. "blocked" switch ----------
function renderSwitch(place) {
  const btn = el('button', 'switch');
  btn.type = 'button';
  btn.setAttribute('role', 'switch');
  btn.setAttribute('aria-checked', String(place.is_blocked));
  btn.setAttribute('aria-label', `חסום: ${place.name}`);
  const track = el('span', 'switch__track');
  track.setAttribute('aria-hidden', 'true');
  track.append(el('span', 'switch__thumb'));
  const word = el('span', 'switch__word', place.is_blocked ? 'כן' : 'לא');
  word.setAttribute('aria-hidden', 'true');
  btn.append(track, word);
  btn.addEventListener('click', () => toggleBlocked(place.id, btn));
  return btn;
}

async function toggleBlocked(id, btn) {
  const place = state.places.find(p => p.id === id);
  if (!place) return;
  const next = !place.is_blocked;
  // 10. Blocking today's place asks first. "Cancel" leaves the switch as it was.
  if (next && state.todayIds.includes(id) && !(await confirmBlockToday())) {
    btn.focus();
    return;
  }
  btn.disabled = true;
  const saved = await savePlace(id, { is_blocked: next }, msg => showSaved(msg, true));
  if (saved) {
    showSaved('נשמר');
    tbody.querySelector(`button[role="switch"][aria-label="${CSS.escape(`חסום: ${saved.name}`)}"]`)?.focus();
  } else {
    btn.disabled = false;
  }
}

function confirmBlockToday() {
  return new Promise(resolve => {
    const yes = $('confirm-yes');
    const no = $('confirm-no');
    const done = value => {
      yes.removeEventListener('click', onYes);
      no.removeEventListener('click', onNo);
      confirmDialog.removeEventListener('close', onClose);
      if (confirmDialog.open) confirmDialog.close();
      resolve(value);
    };
    const onYes = () => done(true);
    const onNo = () => done(false);
    const onClose = () => done(false); // Esc
    yes.addEventListener('click', onYes);
    no.addEventListener('click', onNo);
    confirmDialog.addEventListener('close', onClose);
    confirmDialog.showModal();
    no.focus(); // Enter must not block by mistake
  });
}

// Sends admin_update, puts the returned row in the table. Returns the row, or null on error.
async function savePlace(id, fields, onError) {
  try {
    const { place } = await api('admin_update', { id, fields });
    const i = state.places.findIndex(p => p.id === id);
    if (i >= 0) state.places[i] = place;
    state.places.sort(byName);
    renderTable();
    return place;
  } catch (err) {
    await handleError(err, onError);
    return null;
  }
}

let savedTimer = null;
function showSaved(text, isError = false) {
  clearTimeout(savedTimer);
  savedMsg.textContent = text;
  savedMsg.classList.toggle('saved--error', isError);
  if (!isError) savedTimer = setTimeout(() => { savedMsg.textContent = ''; }, 4000);
}

// ---------- 11. edit form ----------
let editingId = null;

function fillSelect(select, map) {
  select.replaceChildren(...[...map.values()].map(item => {
    const opt = el('option', '', item.label);
    opt.value = item.id;
    return opt;
  }));
}

function setFieldError(input, errorId, message) {
  const box = $(errorId);
  box.textContent = message ? `! ${message}` : '';
  input.classList.toggle('is-invalid', Boolean(message));
  input.setAttribute('aria-invalid', String(Boolean(message)));
}

function clearErrors() {
  setFieldError($('f-date'), 'f-date-error', '');
  setFieldError($('f-coords'), 'f-coords-error', '');
  setFieldError($('f-image'), 'f-image-error', '');
  setFieldError($('f-url'), 'f-url-error', '');
  setFieldError($('f-starts'), 'f-event-error', '');
  $('f-ends').classList.remove('is-invalid');
  $('f-ends').setAttribute('aria-invalid', 'false');
  $('edit-error').textContent = '';
}

function openEdit(id) {
  const place = state.places.find(p => p.id === id);
  if (!place || !lists) return;
  editingId = id;
  clearErrors();
  fillSelect($('f-category'), lists.categories);
  fillSelect($('f-area'), lists.areas);
  fillSelect($('f-level'), lists.levels);

  $('f-name').value = place.name ?? '';
  $('f-category').value = place.category;
  $('f-area').value = place.area;
  $('f-level').value = place.verification_level;
  $('f-date').value = place.last_verified_at ?? '';
  $('f-date').max = state.date ?? '';
  $('f-source').value = place.verification_source ?? '';
  $('f-hours').value = place.opening_hours ?? '';
  $('f-coords').value = place.lat != null && place.lng != null ? `${place.lat}, ${place.lng}` : '';
  $('f-navaddr').value = place.nav_address ?? '';
  $('f-gplace').value = place.google_place_id ?? '';
  $('f-image').value = place.image_file ?? '';
  $('f-url').value = place.source_url ?? '';
  $('f-starts').value = place.starts_on ?? '';
  $('f-ends').value = place.ends_on ?? '';
  renderTagChecks(place.tags ?? [], place.category);
  renderDayChecks(place.open_days);
  // "נבדק היום" needs the date from admin_list. Without it: disabled, type the date by hand.
  $('f-today').disabled = !state.date;
  renderReports(place);
  $('report-saved').textContent = '';
  editDialog.showModal();
  $('f-name').focus();
}

// Only fills the field. Nothing is saved until "שמירה".
// A phone date picker cannot empty a date field, so one button empties both (turns an event back into a place)
$('f-clear-dates').addEventListener('click', () => {
  $('f-starts').value = '';
  $('f-ends').value = '';
  for (const id of ['f-starts', 'f-ends']) {
    $(id).classList.remove('is-invalid');
    $(id).removeAttribute('aria-invalid');
  }
  $('f-event-error').textContent = '';
  $('f-starts').focus();
});

$('f-today').addEventListener('click', () => {
  if (state.date) $('f-date').value = state.date;
});

// "מתאים ל" (15.12.2026): one checkbox per tag from data/tags.json
// Food type and kosher (24.12.2026, F52): only for a food place, or when already saved
function renderTagChecks(selected, category) {
  const box = $('f-tags');
  const shown = [...(lists?.tags?.values() ?? [])].filter(t => !t.group || category === 'food' || selected.includes(t.id));
  box.replaceChildren(...shown.map(t => {
    const label = el('label', 'tags-check');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = t.id;
    input.checked = selected.includes(t.id);
    label.append(input, document.createTextNode(` ${t.icon} ${t.label}`));
    return label;
  }));
}

// Opening days (15.12.2026): 0 = Sunday ... 6 = Saturday. Nothing checked = unknown (null).
const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
function renderDayChecks(days) {
  const set = Array.isArray(days) ? days.map(Number) : [];
  $('f-days').replaceChildren(...DAY_NAMES.map((name, i) => {
    const label = el('label', 'tags-check');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = String(i);
    input.checked = set.includes(i);
    label.append(input, document.createTextNode(` ${name}`));
    return label;
  }));
}
function readDays() {
  const days = [...$('f-days').querySelectorAll('input:checked')].map(i => Number(i.value));
  return days.length === 0 ? null : days;
}

const closeEdit = () => { editingId = null; editDialog.close(); };
$('edit-close').addEventListener('click', closeEdit);
$('edit-cancel').addEventListener('click', closeEdit);

const textOrNull = v => (v.trim() === '' ? null : v.trim());

// Reads the form. Returns { fields } or null when a field is wrong (the error is shown).
function readForm() {
  clearErrors();
  let ok = true;
  const fields = {
    name: $('f-name').value.trim(),
    category: $('f-category').value,
    area: $('f-area').value,
    verification_level: $('f-level').value,
    last_verified_at: $('f-date').value || null,
    verification_source: textOrNull($('f-source').value),
    opening_hours: textOrNull($('f-hours').value),
    nav_address: textOrNull($('f-navaddr').value),
    google_place_id: textOrNull($('f-gplace').value),
    image_file: textOrNull($('f-image').value),
    source_url: textOrNull($('f-url').value),
    tags: [...$('f-tags').querySelectorAll('input:checked')].map(i => i.value),
    open_days: readDays(),
    starts_on: $('f-starts').value || null,
    ends_on: $('f-ends').value || null
  };

  if (!fields.name) {
    $('edit-error').textContent = 'צריך שם למקום';
    ok = false;
  }
  if (['verified', 'checked'].includes(fields.verification_level) && !fields.last_verified_at) {
    const label = fields.verification_level === 'verified' ? 'מאומת' : 'נבדק';
    setFieldError($('f-date'), 'f-date-error', `לרמה "${label}" צריך תאריך בדיקה`);
    ok = false;
  } else if (fields.last_verified_at && state.date && fields.last_verified_at > state.date) {
    setFieldError($('f-date'), 'f-date-error', 'תאריך הבדיקה לא יכול להיות בעתיד');
    ok = false;
  }

  // Coordinates: one field "lat, lng", split into two columns
  const coords = $('f-coords').value.trim();
  if (coords === '') {
    fields.lat = null;
    fields.lng = null;
  } else {
    const parts = coords.split(',').map(s => Number(s.trim()));
    if (parts.length !== 2 || parts.some(n => !Number.isFinite(n)) ||
        Math.abs(parts[0]) > 90 || Math.abs(parts[1]) > 180) {
      setFieldError($('f-coords'), 'f-coords-error', 'כותבים שני מספרים עם פסיק ביניהם, למשל 31.8044, 34.6553');
      ok = false;
    } else {
      [fields.lat, fields.lng] = parts;
    }
  }

  if (fields.image_file && !/^[a-z0-9-]+\.(jpg|webp)$/.test(fields.image_file)) {
    setFieldError($('f-image'), 'f-image-error', 'אותיות קטנות באנגלית, ספרות ומקף, וסיומת jpg או webp');
    ok = false;
  }
  if (fields.source_url && !fields.source_url.startsWith('https://')) {
    setFieldError($('f-url'), 'f-url-error', 'הקישור חייב להתחיל ב-https://');
    ok = false;
  }
  // Temporary event (F64): both dates or neither, and the end not before the start
  const eventErr = eventDatesError(fields.starts_on, fields.ends_on);
  if (eventErr) {
    setFieldError($('f-starts'), 'f-event-error', eventErr);
    $('f-ends').classList.add('is-invalid');
    $('f-ends').setAttribute('aria-invalid', 'true');
    ok = false;
  }
  if (!ok) {
    editForm.querySelector('[aria-invalid="true"]')?.focus();
    return null;
  }
  return fields;
}

// Only the fields that changed are sent
function changedFields(place, fields) {
  const same = (a, b) => (Array.isArray(a) || Array.isArray(b)) ? [...(a ?? [])].sort().join() === [...(b ?? [])].sort().join() : (a ?? null) === (b ?? null) ||
    (typeof a === 'number' || typeof b === 'number' ? Number(a) === Number(b) && a != null && b != null : false);
  const changes = Object.fromEntries(Object.entries(fields).filter(([k, v]) => !same(place[k], v)));
  // The two event dates are checked as a pair, so a change in one sends both
  if ('starts_on' in changes || 'ends_on' in changes) {
    changes.starts_on = fields.starts_on;
    changes.ends_on = fields.ends_on;
  }
  return changes;
}

editForm.addEventListener('submit', async e => {
  e.preventDefault();
  const place = state.places.find(p => p.id === editingId);
  if (!place) return;
  const fields = readForm();
  if (!fields) return;
  const changes = changedFields(place, fields);
  if (Object.keys(changes).length === 0) {
    closeEdit();
    return;
  }
  const saveBtn = $('edit-save');
  saveBtn.disabled = true;
  const saved = await savePlace(place.id, changes, msg => { $('edit-error').textContent = msg; });
  saveBtn.disabled = false;
  if (saved) {
    closeEdit();
    showSaved('נשמר');
  }
});

// ---------- 11. open reports in the edit form (F23) ----------
let reportTypes = new Map();
async function loadReportTypes() {
  if (reportTypes.size) return;
  try {
    const res = await fetch('data/report-types.json');
    if (res.ok) reportTypes = new Map((await res.json()).map(t => [t.id, t.label]));
  } catch { /* labels fall back to the id */ }
}
const reportTypeLabel = id => reportTypes.get(id) ?? id ?? '';

function flagIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('flag-icon');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'M5 21V4m0 0h11l-2 4 2 4H5');
  svg.append(path);
  return svg;
}

// ISO time -> "15.11.2026 · 12:55" in Israel time
const reportParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
function formatReportTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = Object.fromEntries(reportParts.formatToParts(d).map(x => [x.type, x.value]));
  return `${p.day}.${p.month}.${p.year} · ${p.hour}:${p.minute}`;
}

// All report text goes in with textContent, never as HTML
function renderReports(place) {
  const box = $('reports-box');
  const open = openReportList(place);
  box.replaceChildren();
  box.hidden = open.length === 0;
  if (open.length === 0) return;

  const head = el('div', 'reports-head');
  head.append(el('h3', 'reports-title', `דיווחים פתוחים (${open.length})`));
  if (place.source_url) {
    const link = el('a', 'link-btn', 'פתיחת המקור הרשמי ‹');
    link.href = place.source_url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    head.append(link);
  }
  const list = el('ul', 'reports-list');
  for (const report of open) list.append(renderReport(place, report));
  box.append(head, list, el('p', 'report-msg form-error'));
  box.lastChild.setAttribute('role', 'alert');
}

function renderReport(place, report) {
  const li = el('li', 'report-item');
  const main = el('div', 'report-item__main');
  const meta = el('p', 'report-item__meta');
  meta.append(el('span', '', formatReportTime(report.created_at)), el('span', 'report-item__type', reportTypeLabel(report.type)));
  main.append(meta);
  if (report.text) {
    const text = el('p', 'report-item__text', report.text);
    text.dir = 'auto';
    main.append(text);
  }

  const ai = el('p', 'report-item__ai');
  ai.append(el('span', 'report-item__ai-label', 'סיווג:'));
  if (report.ai && typeof report.ai.summary === 'string') {
    const urgent = isUrgent(report);
    ai.append(el('span', `urgency urgency--${urgent ? 'urgent' : 'normal'}`, urgent ? 'דחוף' : 'רגיל'),
      el('span', '', report.ai.summary));
  } else {
    ai.append(el('span', 'report-item__none', 'לא סווג'));
  }
  main.append(ai);

  const actions = el('div', 'report-item__actions');
  for (const [status, label] of [['handled', 'טופל'], ['rejected', 'נדחה']]) {
    const btn = el('button', 'btn btn--secondary btn--sm', label);
    btn.type = 'button';
    btn.setAttribute('aria-label', `${label}: ${reportTypeLabel(report.type)} מ-${formatReportTime(report.created_at)}`);
    btn.addEventListener('click', () => setReportStatus(place.id, report.id, status, li));
    actions.append(btn);
  }
  li.append(main, actions);
  return li;
}

// Saved right away, without the form's "שמירה"
async function setReportStatus(placeId, reportId, status, li) {
  const buttons = li.querySelectorAll('button');
  buttons.forEach(b => { b.disabled = true; });
  const msg = $('reports-box').querySelector('.report-msg');
  if (msg) msg.textContent = '';
  $('report-saved').textContent = '';
  try {
    const { place } = await api('admin_report', { place_id: placeId, report_id: reportId, status });
    const i = state.places.findIndex(p => p.id === placeId);
    if (i >= 0) state.places[i] = place;
    renderTable();
    renderReports(place);
    showSaved('נשמר');
    $('report-saved').textContent = 'נשמר';
    (($('reports-box').querySelector('.report-item button')) ?? $('edit-save')).focus();
  } catch (err) {
    buttons.forEach(b => { b.disabled = false; });
    await handleError(err, m => { if (msg) msg.textContent = m; });
  }
}

// ---------- start ----------
const { data } = await auth.getSession();
if (data.session && isRecovery) {
  showReset();
} else if (data.session) {
  await showPlaces();
} else {
  showLogin(linkFailed || isRecovery ? 'הקישור מהמייל פג או כבר נוצל. בקשו קישור חדש' : '');
}
