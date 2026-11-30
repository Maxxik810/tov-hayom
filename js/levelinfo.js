// "What does the badge mean?" (DESIGN.md screen 3): a <dialog> with the four levels,
// from data/verification-levels.json. Every text goes in with textContent only.
import { allLevels } from './lists.js';
import { levelIcon } from './badge.js';

const dialog = document.getElementById('level-info');
const list = dialog.querySelector('.level-rows');
let opener = null;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function open(from) {
  opener = from ?? document.activeElement;
  list.replaceChildren(...allLevels().map(level => {
    const li = el('li');
    const mark = el('span', `badge badge--${level.id}`);
    mark.setAttribute('aria-hidden', 'true');
    mark.append(levelIcon(level.id));
    const text = el('div');
    text.append(el('p', 'info-label', level.label), el('p', 'info-value', level.explanation));
    li.append(mark, text);
    return li;
  }));
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('.close-btn').focus();
}

document.addEventListener('open-level-info', e => open(e.detail?.from));

// X, a click on the dark background, and Esc (built into <dialog>) close it
dialog.querySelector('.close-btn').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  if (opener && document.contains(opener)) opener.focus();
  opener = null;
});
