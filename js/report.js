// "דווחו על טעות" (DESIGN.md screens 13 and 14), inside the place details dialog.
// Three radio rows, an optional text (required for "אחר"), and one POST to action=report.
// Every text goes in with textContent only.
import { t, isRtl } from './i18n.js';
const TYPES = [
  { id: 'hours', label: t('שעות לא נכונות') },
  { id: 'closed', label: t('המקום סגור') },
  { id: 'other', label: t('אחר') }
];
const MAX = 300;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function backButton(onBack) {
  // Back points right in Hebrew (17.12.2026). The arrow is decoration, so the button is read as "חזרה"
  const back = el('button', 'back-btn');
  const arrow = el('span', '', isRtl ? '›' : '‹');
  arrow.setAttribute('aria-hidden', 'true');
  back.append(arrow, ` ${t('חזרה')}`);
  back.type = 'button';
  back.addEventListener('click', onBack);
  return back;
}

// Screen 14: thanks, or "we already have reports" (blue i, not a red error)
function renderDone(body, place, limited, onBack) {
  const box = el('div', 'report-done');
  const mark = el('span', limited ? 'done-icon done-icon--info' : 'done-icon done-icon--ok', limited ? 'i' : '✓');
  mark.setAttribute('aria-hidden', 'true');
  const title = el('h2', 'done-title', limited ? t('כבר קיבלנו דיווחים על המקום הזה, תודה') : t('תודה, נבדוק'));
  title.id = 'details-title';
  const live = el('div');
  live.setAttribute('aria-live', 'polite');
  live.append(title);
  const back = el('button', 'btn btn--secondary', t('חזרה למקום'));
  back.type = 'button';
  back.addEventListener('click', onBack);
  box.append(mark, live);
  if (!limited) box.append(el('p', 'done-sub', t('אנחנו בודקים כל דיווח מול המקור הרשמי.')));
  box.append(back);
  body.replaceChildren(box);
  // Focus the title so a screen reader reads "תודה, נבדוק" first; "חזרה למקום" is the next Tab
  title.tabIndex = -1;
  title.focus();
}

export function renderReportForm(body, place, onBack) {
  const form = el('form', 'report-form');
  form.noValidate = true;

  const head = el('div', 'report-head');
  const name = el('p', 'report-place', place.name);
  head.append(backButton(onBack), name);

  const title = el('h2', 'sheet__title', t('מה לא נכון?'));
  title.id = 'details-title';

  const set = el('fieldset', 'choice-set');
  const legend = el('legend', 'sr-only', t('מה לא נכון?'));
  set.append(legend);
  for (const t of TYPES) {
    const label = el('label', 'choice');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'type';
    input.value = t.id;
    label.append(input, el('span', 'choice__dot'), el('span', 'choice__text', t.label));
    set.append(label);
  }

  const field = el('div', 'field');
  const textLabel = el('label', '', t('ספרו לנו בקצרה (לא חובה)'));
  textLabel.htmlFor = 'report-text';
  const area = document.createElement('textarea');
  area.id = 'report-text';
  area.maxLength = MAX;
  area.rows = 4;
  area.setAttribute('aria-describedby', 'report-hint report-count report-error');
  const helper = el('div', 'field-help');
  const hint = el('span', 'caption', t('בלי שם, טלפון או מייל'));
  hint.id = 'report-hint';
  const count = el('span', 'caption', `0/${MAX}`);
  count.id = 'report-count';
  const countLive = el('span', 'sr-only');
  countLive.setAttribute('aria-live', 'polite');
  helper.append(hint, count);
  field.append(textLabel, area, helper, countLive);

  const error = el('p', 'form-error');
  error.id = 'report-error';
  error.setAttribute('role', 'alert');
  // Always enabled: a missing choice is explained in words on submit (WCAG 3.3.1)
  const send = el('button', 'btn btn--primary btn--full', t('שליחה'));
  send.type = 'submit';
  let sending = false;

  const selected = () => form.querySelector('input[name="type"]:checked')?.value ?? null;
  const update = () => {
    const type = selected();
    const isOther = type === 'other';
    textLabel.textContent = isOther ? t('ספרו לנו בקצרה') : t('ספרו לנו בקצרה (לא חובה)');
    area.required = isOther;
    const len = area.value.length;
    count.textContent = `${len}/${MAX}`;
    // Read out only when 20 characters are left
    countLive.textContent = MAX - len <= 20 ? t('נשארו {n} תווים', { n: MAX - len }) : '';
    // Clear a "missing" message once the user fixed it
    if (type) set.removeAttribute('aria-invalid');
    if (!isOther || area.value.trim() !== '') area.removeAttribute('aria-invalid');
    const kind = error.dataset.kind;
    if ((kind === 'type' && type) || (kind === 'text' && (!isOther || area.value.trim() !== ''))) {
      error.textContent = '';
      delete error.dataset.kind;
    }
  };
  const missing = (kind, msg, target, invalidEl) => {
    error.textContent = msg;
    error.dataset.kind = kind;
    invalidEl.setAttribute('aria-invalid', 'true');
    target.focus();
  };
  form.addEventListener('change', update);
  area.addEventListener('input', update);

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
    const type = selected();
    if (!type) return missing('type', t('בחרו מה לא נכון'), set.querySelector('input'), set);
    if (type === 'other' && area.value.trim() === '') {
      return missing('text', t("כשבוחרים 'אחר', כתבו מה לא נכון"), area, area);
    }
    sending = true;
    send.disabled = true;
    send.textContent = t('שולח...');
    error.textContent = '';
    let status = 'error';
    try {
      const res = await fetch('/api/trip?action=report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ place_id: place.id, type: selected(), text: area.value.trim() })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) status = 'ok';
      else if (data.error === 'too_many_reports') status = 'limited';
    } catch {
      status = 'error';
    }
    if (!form.isConnected) return;
    if (status === 'error') {
      sending = false;
      send.disabled = false;
      error.textContent = t('משהו השתבש. נסו שוב');
      delete error.dataset.kind;
      send.textContent = t('שליחה');
      update();
      return;
    }
    // "שליחה" becomes "נשלח" with a check (28.12.2026), then the thanks screen
    if (status === 'ok' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      send.classList.add('is-sent');
      send.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
      send.append(t('נשלח'));
      await new Promise(r => setTimeout(r, 700));
      if (!form.isConnected) return;
    }
    renderDone(body, place, status === 'limited', onBack);
  });

  form.append(head, title, set, field, error, send);
  body.replaceChildren(form);
  set.querySelector('input').focus();
}
