// Languages (25.12.2026). The Hebrew text is the key: t('מקומות נוספים') returns the Russian line when the page is in Russian,
// and the same Hebrew line otherwise. A missing line falls back to Hebrew, and tests/i18n.test.js fails on it.
// {name} in a line is filled from vars. A Russian value can be a function of vars, for plural forms.
import { RU } from './lang-ru.js';
import { EN } from './lang-en.js';

const DICTS = { ru: RU, en: EN };
export const LANGS = [
  { id: 'he', name: 'עברית', short: 'עב' },
  { id: 'ru', name: 'Русский', short: 'RU' },
  { id: 'en', name: 'English', short: 'EN' }
];
// Node (tests) has no page: Hebrew
const pageLang = typeof document === 'undefined' ? 'he' : document.documentElement.lang;
export const lang = LANGS.some(l => l.id === pageLang) ? pageLang : 'he';
export const isRtl = lang === 'he';

const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m)) : s);

export function t(he, vars) {
  const v = DICTS[lang]?.[he];
  if (typeof v === 'function') return v(vars ?? {});
  return fill(v ?? he, vars);
}

// Static Hebrew in the page itself (index.html and the other pages): text and the readable attributes
const ATTRS = ['aria-label', 'placeholder', 'alt', 'title', 'content'];
export function translatePage(root = document) {
  if (lang === 'he') return;
  const dict = DICTS[lang];
  const walker = document.createTreeWalker(root.body ?? root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const key = n.nodeValue.trim();
    if (key && typeof dict[key] === 'string') n.nodeValue = n.nodeValue.replace(key, dict[key]);
  }
  for (const node of (root.querySelectorAll ? root : document).querySelectorAll('[aria-label],[placeholder],[alt],[title],meta[name="description"]')) {
    for (const a of ATTRS) {
      const key = node.getAttribute(a)?.trim();
      if (key && typeof dict[key] === 'string') node.setAttribute(a, dict[key]);
    }
  }
  if (typeof dict[document.title] === 'string') document.title = dict[document.title];
}

// The language button in the header opens this list. The choice is kept on this device and the page loads again.
export function setupLangButton() {
  const button = document.getElementById('lang-btn');
  const box = document.getElementById('lang-ask');
  if (!button || !box) return;
  // Hebrew page: the two other languages, so a visitor finds theirs. Another language: the way back to Hebrew.
  const shownText = lang === 'he' ? 'EN · RU' : 'עב';
  button.querySelector('.lang-btn__text').textContent = shownText;
  // The spoken name starts with the visible letters, so voice control finds the button (accessibility).
  button.setAttribute('aria-label', `${shownText} · ${t('שפה')}`);
  button.hidden = false;
  const list = box.querySelector('.lang-list');
  list.replaceChildren(...LANGS.map(l => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'region-option';
    b.lang = l.id;
    b.textContent = l.name;
    b.setAttribute('aria-pressed', String(l.id === lang));
    b.addEventListener('click', () => {
      try { localStorage.setItem('tov-lang', l.id); } catch { /* blocked: the address still carries it */ }
      const url = new URL(location.href);
      url.searchParams.set('lang', l.id);
      location.replace(url);
    });
    return b;
  }));
  button.addEventListener('click', () => box.showModal());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
}
