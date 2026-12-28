// Small motions (28.12.2026, Max approved from two reels): the filter highlight slides,
// the place count runs to its new number, the heart pops, and the chat X turns in.
// Every motion is skipped under "reduce motion". Only looks: no data, no state.
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. "לבקר / אוכל": one highlight that slides to the pressed button
const group = document.getElementById('shelf-filter');
if (group) {
  const pill = document.createElement('span');
  pill.className = 'filter-pill';
  pill.setAttribute('aria-hidden', 'true');
  group.prepend(pill);
  group.classList.add('has-pill');
  let first = true;
  const place = () => {
    const on = group.querySelector('.filter-btn[aria-pressed="true"]');
    if (!on || group.hidden) return;
    if (first || reduce()) pill.classList.add('no-anim');
    pill.style.width = `${on.offsetWidth}px`;
    pill.style.transform = `translateX(${on.offsetLeft}px)`;
    if (first || reduce()) { void pill.offsetWidth; pill.classList.remove('no-anim'); }
    first = false;
  };
  new MutationObserver(place).observe(group, { attributes: true, subtree: true, attributeFilter: ['aria-pressed', 'hidden'] });
  const groupSize = new ResizeObserver(place);
  groupSize.observe(group);
}

// 2. "3 מתוך 20": when the total changes, it counts up or down for half a second
const count = document.getElementById('shelf-count');
if (count) {
  let total = null;
  let frame = 0;
  let writing = false;
  const read = text => {
    const m = /(\d+)\s*מתוך\s*(\d+)/.exec(text) ?? /^(\d+)\s*מקומות/.exec(text);
    if (m) return { total: Number(m[2] ?? m[1]), text };
    return /מקום אחד/.test(text) ? { total: 1, text } : null;
  };
  new MutationObserver(() => {
    if (writing) return;
    const now = read(count.textContent);
    if (!now) { total = null; return; }
    const from = total;
    total = now.total;
    if (from === null || from === now.total || reduce()) return;
    cancelAnimationFrame(frame);
    const finalText = now.text;
    const start = performance.now();
    const step = t => {
      const k = Math.min(1, (t - start) / 500);
      const n = Math.round(from + (now.total - from) * (1 - (1 - k) ** 3));
      writing = true;
      count.textContent = k < 1 ? finalText.replace(/\d+(?!.*\d)/, String(n)) : finalText;
      writing = false;
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }).observe(count, { childList: true, characterData: true, subtree: true });
}

// 3. The heart pops when a place is saved (not when it is removed)
document.addEventListener('click', e => {
  const heart = e.target.closest?.('.heart');
  if (!heart || reduce()) return;
  requestAnimationFrame(() => {
    if (heart.getAttribute('aria-pressed') !== 'true') return;
    heart.classList.remove('is-popping');
    void heart.offsetWidth;
    heart.classList.add('is-popping');
  });
});
document.addEventListener('animationend', e => {
  if (e.animationName === 'heart-pop') e.target.closest('.heart')?.classList.remove('is-popping');
});

// 4. The chat: its X turns in when it opens, and the button's bubble turns back when it closes
const chat = document.getElementById('chat');
const fab = document.getElementById('chat-open');
if (chat && fab) {
  const replay = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };
  new MutationObserver(() => {
    if (reduce()) return;
    if (chat.open) replay(chat.querySelector('.close-btn'), 'is-turning');
    else replay(fab, 'is-turning');
  }).observe(chat, { attributes: true, attributeFilter: ['open'] });
}
