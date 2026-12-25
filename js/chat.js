// The chatbot "מה עושים היום?" (F22, DESIGN.md screens 15 and 16).
// The conversation lives only in this page's memory. A refresh clears it. Nothing is saved on the server.
// Every text, from the user or from the server, goes in with textContent only.
import { loadLists } from './lists.js';
import { firstPlan, nextOption, knownRegion, knownPlaces, pickExamples, planAreas } from './plan.js';
import { renderCard } from './card.js';
import { openDetails } from './details.js';
import { enableDrag } from './drag.js';
import { t, isRtl } from './i18n.js';
import { localPlace, loadPlaceTexts } from './places-i18n.js';
import { localReply } from './chat-reply.js';

const MAX_MESSAGE = 200;
const GREETING = t('ספרו לי מה בא לכם, ואראה לכם מקומות מאומתים.');
const START_HERE = t('אפשר להתחיל מכאן:');
const NOT_UNDERSTOOD = t('לא הצלחתי להבין, נסו לבחור קטגוריה או אזור');
const NO_MATCH = t('אין לנו המלצה מאומתת לזה');
const FAILED = t('משהו השתבש. נסו שוב');

const openBtn = document.getElementById('chat-open');
enableDrag(openBtn, document.querySelector('.topbar'));
const dialog = document.getElementById('chat');
const log = document.getElementById('chat-log');
const form = document.getElementById('chat-form');
const input = document.getElementById('chat-input');
const sendBtn = document.getElementById('chat-send');

const placesById = new Map();
let started = false;
let busy = false;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function scrollToEnd() {
  log.scrollTop = log.scrollHeight;
}

function add(node) {
  log.append(node);
  scrollToEnd();
  return node;
}

const botBubble = () => el('div', 'bubble bubble--bot');

// The six category chips (food added 14.12.2026). A chip sends the category without text, so the model is not called.
function chips() {
  const row = el('div', 'chips');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', t('בחירה מהירה לפי קטגוריה'));
  return loadLists().then(lists => {
    for (const [id, item] of lists.categories) {
      const chip = el('button', 'chip', item.label);
      chip.type = 'button';
      chip.dataset.category = id;
      row.append(chip);
    }
    // "תכנן לי יום" (15.12.2026): asks for the area here, without a call to the server
    const plan = el('button', 'chip chip--plan', t('🗓️ תכנן לי יום'));
    plan.type = 'button';
    plan.dataset.planStart = '';
    row.append(plan);
    return row;
  });
}

async function greet() {
  const bubble = botBubble();
  // Ready questions (22.12.2026, F49), only ones that have a verified place now. No list yet: the chips are enough.
  const examples = pickExamples(knownPlaces());
  bubble.append(el('p', 'bubble__text', examples.length ? `${GREETING} ${START_HERE}` : GREETING));
  if (examples.length) {
    const list = el('div', 'examples');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', t('שאלות לדוגמה'));
    for (const { text } of examples) {
      const button = el('button', 'example');
      button.type = 'button';
      button.dataset.example = text;
      const arrow = el('span', '', isRtl ? '‹' : '›');
      arrow.setAttribute('aria-hidden', 'true');
      // The question is sent in Hebrew, so the code in lib/chat.js understands it at once. The button shows it translated.
      button.append(el('span', '', t(text)), arrow);
      list.append(button);
    }
    bubble.append(list, el('p', 'caption', t('או לבחור סוג:')));
  }
  try {
    bubble.append(await chips());
  } catch {
    // Without the lists the user can still type
  }
  add(bubble);
}

function emptyAnswer(text) {
  const bubble = botBubble();
  if (text === NO_MATCH) {
    const ring = el('span', 'state-icon state-icon--empty chat-ring');
    ring.setAttribute('aria-hidden', 'true');
    bubble.append(ring);
  }
  bubble.append(el('p', 'bubble__text', text));
  return bubble;
}

// The area chips for a day plan. A chip sends { plan: areaId }.
async function areaChips() {
  const lists = await loadLists();
  const row = el('div', 'chips');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', t('באיזה אזור לתכנן יום'));
  // Only areas with a place to visit (22.12.2026). The list did not load: all areas, and the server answers honestly.
  const all = [...lists.areas.keys()];
  const withPlaces = planAreas(all, knownPlaces());
  for (const id of withPlaces.length ? withPlaces : all) {
    const item = lists.areas.get(id);
    const chip = el('button', 'chip', item.label);
    chip.type = 'button';
    chip.dataset.planArea = id;
    row.append(chip);
  }
  return row;
}

const PLAN_ASK_AREA = t('באיזה אזור לתכנן לכם יום?');
const SLOTS = [
  { key: 'morning', label: t('☀️ בוקר'), name: t('בוקר'), from: 'visit' },
  { key: 'lunch', label: t('🍽️ צהריים'), name: t('צהריים'), from: 'food' },
  { key: 'afternoon', label: t('🌇 אחר הצהריים'), name: t('אחר הצהריים'), from: 'visit' }
];

// A day plan (15.12.2026): three slots, each with "החלף" that moves to another verified option.
// The plan lives only on this screen. Nothing is saved.
function planAnswer(reply, plan) {
  const bubble = botBubble();
  bubble.append(el('p', 'bubble__text', reply));
  const chosen = firstPlan(plan);
  const list = el('ol', 'plan');
  for (const slot of SLOTS) {
    const options = plan[slot.from] ?? [];
    if (!chosen[slot.key]) {
      if (slot.key === 'lunch') {
        const li = el('li', 'plan__slot');
        li.append(el('p', 'plan__label', slot.label), el('p', 'plan__none', t('אין לנו מקום אוכל מאומת באזור')));
        list.append(li);
      }
      continue;
    }
    const li = el('li', 'plan__slot');
    const head = el('div', 'plan__head');
    head.append(el('p', 'plan__label', slot.label));
    const cardBox = el('div', 'plan__card');
    const show = place => {
      placesById.set(place.id, place);
      cardBox.replaceChildren(renderCard(place, { variant: 'shelf' }));
    };
    show(chosen[slot.key]);
    const others = SLOTS.filter(o => o.key !== slot.key && o.from === slot.from).map(o => o.key);
    if (options.length > 1 + others.filter(k => chosen[k]).length) {
      const swap = el('button', 'plan__swap', t('🔄 החלף'));
      swap.type = 'button';
      swap.setAttribute('aria-label', t('החלפת המקום של {slot}', { slot: slot.name }));
      swap.addEventListener('click', () => {
        chosen[slot.key] = nextOption(options, chosen[slot.key], others.map(k => chosen[k]));
        show(chosen[slot.key]);
      });
      head.append(swap);
    }
    li.append(head, cardBox);
    list.append(li);
  }
  bubble.append(list);
  return bubble;
}

function placesAnswer(reply, places) {
  const bubble = botBubble();
  bubble.append(el('p', 'bubble__text', reply));
  const row = el('div', 'shelf chat-shelf');
  for (const place of places) {
    placesById.set(place.id, place);
    row.append(renderCard(place, { variant: 'shelf' }));
  }
  bubble.append(row);
  return bubble;
}

async function ask(body, shownText) {
  if (busy) return;
  busy = true;
  sendBtn.disabled = true;

  const mine = el('div', 'bubble bubble--user');
  mine.append(el('p', 'bubble__text', shownText));
  add(mine);

  const waiting = botBubble();
  waiting.classList.add('bubble--waiting');
  const dotsBox = el('span', 'typing');
  dotsBox.setAttribute('aria-hidden', 'true');
  dotsBox.append(el('span'), el('span'), el('span'));
  waiting.append(dotsBox, el('span', 'bubble__text', t('מחפש...')));
  add(waiting);

  let answer;
  try {
    const res = await fetch('/api/trip?action=chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // The chosen region goes with a general question only. A day plan names its own area.
      body: JSON.stringify(knownRegion() && !body.plan ? { ...body, region: knownRegion() } : body)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    await Promise.all([loadLists(), loadPlaceTexts()]);
    // Another language (25.12.2026): the fixed line and the place texts
    data.reply = localReply(data.reply);
    if (Array.isArray(data.places)) data.places = data.places.map(localPlace);
    if (data.plan) data.plan = { ...data.plan, visit: (data.plan.visit ?? []).map(localPlace), food: (data.plan.food ?? []).map(localPlace) };
    if (data.understood && data.ask_area) {
      answer = botBubble();
      answer.append(el('p', 'bubble__text', data.reply || PLAN_ASK_AREA), await areaChips());
    } else if (data.understood && data.plan) {
      answer = planAnswer(data.reply, data.plan);
    } else if (!data.understood) {
      answer = emptyAnswer(NOT_UNDERSTOOD);
      answer.append(await chips());
    } else if (!Array.isArray(data.places) || data.places.length === 0) {
      answer = emptyAnswer(data.reply || NO_MATCH);
      answer.append(await chips());
    } else {
      answer = placesAnswer(data.reply, data.places);
    }
  } catch {
    answer = emptyAnswer(FAILED);
    try { answer.append(await chips()); } catch { /* the user can still type */ }
  }

  waiting.remove();
  add(answer);
  busy = false;
  sendBtn.disabled = false;
}

form.addEventListener('submit', e => {
  e.preventDefault();
  const message = input.value.trim();
  if (!message || busy) return;
  if (Array.from(message).length > MAX_MESSAGE) return; // maxlength already stops it
  input.value = '';
  input.focus();
  ask({ message }, message);
});

// A chip asks by category. A card opens place details, and X there returns here.
log.addEventListener('click', async e => {
  if (e.target.closest('[data-plan-start]')) {
    if (busy) return;
    const mine = el('div', 'bubble bubble--user');
    mine.append(el('p', 'bubble__text', t('תכנן לי יום')));
    add(mine);
    const bubble = botBubble();
    bubble.append(el('p', 'bubble__text', PLAN_ASK_AREA));
    try { bubble.append(await areaChips()); } catch { /* the user can still type */ }
    add(bubble);
    return;
  }
  const example = e.target.closest('[data-example]');
  if (example) {
    ask({ message: example.dataset.example }, t(example.dataset.example));
    input.focus();
    return;
  }
  const areaChip = e.target.closest('[data-plan-area]');
  if (areaChip) {
    ask({ plan: areaChip.dataset.planArea }, t('תכנן לי יום {area}', { area: areaChip.textContent }));
    return;
  }
  const chip = e.target.closest('[data-category]');
  if (chip) {
    ask({ category: chip.dataset.category }, chip.textContent);
    input.focus();
    return;
  }
  const card = e.target.closest('[data-details]');
  const place = placesById.get(card?.closest('[data-place-id]')?.dataset.placeId);
  if (place) openDetails(place, card);
});

openBtn.addEventListener('click', async () => {
  dialog.showModal();
  input.focus();
  if (!started) {
    started = true;
    await greet();
  }
});

// X, a click on the dark background, and Esc (built into <dialog>) close it. The conversation stays.
dialog.querySelector('.close-btn').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => openBtn.focus());
