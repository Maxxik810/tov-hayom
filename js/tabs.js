// The bottom bar (28.12.2026, DESIGN.md "המראה החדש", navigation): היום, בוחרים, הטיול.
// A tab shows its screen in the same page. The choice is not kept; every visit opens on "היום".
import { getTrip } from './mine.js';
import { showPick } from './swipe.js';
import { renderTrip } from './trip.js';
import { renderWay } from './way.js';
import { renderMap } from './mymap.js';
import { t } from './i18n.js';

const main = document.getElementById('main');
const bar = document.getElementById('tabbar');
const count = bar.querySelector('.tabbar__count');
const tabs = [...bar.querySelectorAll('.tabbar__tab')];

export function goTab(name, { focus = true } = {}) {
  main.dataset.tab = name;
  for (const b of tabs) {
    if (b.dataset.tab === name) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  if (name === 'pick') showPick();
  if (name === 'trip') renderTrip();
  if (name === 'way') renderWay();
  if (name === 'map') renderMap();
  window.scrollTo({ top: 0 });
  // The new screen's heading gets the focus, so a screen reader hears where it is. "היום" keeps it on the tab.
  if (focus && name !== 'today') main.querySelector(`#${name}-screen h2`)?.focus({ preventScroll: true });
}

function showCount() {
  const n = getTrip().length;
  count.hidden = n === 0;
  // The spoken name keeps the visible words: "הטיול 3 תחנות" (accessibility: label in name)
  const word = document.createElement('span');
  word.className = 'sr-only';
  word.textContent = ` ${t('תחנות', { n })}`;
  count.replaceChildren(String(n), word);
  if (main.dataset.tab === 'trip') renderTrip();
  if (main.dataset.tab === 'map') renderMap();
  // "בדרך" draws itself again when its window closes, so the polaroid is not cut in the middle
  if (n && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    count.classList.remove('is-pop');
    void count.offsetWidth;
    count.classList.add('is-pop');
  }
}

for (const b of tabs) b.addEventListener('click', () => goTab(b.dataset.tab));
document.addEventListener('mine-changed', showCount);
main.dataset.tab = 'today';
showCount();
