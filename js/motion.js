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
  let target = null; // the real total
  let shown = null; // the number on the screen now
  let finalText = '';
  let frame = 0;
  // Our own writes come back to the observer later, so they are known by their text
  let mine = '';
  const read = text => {
    // Hebrew, Russian and English: "3 מתוך 20" / "3 из 20" / "3 of 20", "5 מקומות" / "5 мест" / "5 places", and one place
    const m = /(\d+)\s*(?:מתוך|из|of)\s*(\d+)/.exec(text) ?? /^(\d+)\s*(?:מקומות|мест|places)/.exec(text);
    if (m) return Number(m[2] ?? m[1]);
    return /מקום אחד|Одно место|One place/.test(text) ? 1 : null;
  };
  const step = (from, start) => t => {
    const k = Math.min(1, (t - start) / 500);
    shown = Math.round(from + (target - from) * (1 - (1 - k) ** 3));
    if (k < 1) {
      const next = finalText.replace(/\d+(?!.*\d)/, String(shown));
      if (next !== count.textContent) { mine = next; count.textContent = next; }
      frame = requestAnimationFrame(step(from, start));
    } else {
      frame = 0;
      mine = '';
      count.textContent = finalText;
    }
  };
  new MutationObserver(() => {
    const text = count.textContent;
    if (text === mine) return;
    const total = read(text);
    if (total === null) return;
    finalText = text;
    // The page wrote again with the same total (a scroll, a second pass): keep counting toward it
    if (total === target) return;
    const from = shown;
    target = total;
    cancelAnimationFrame(frame);
    frame = 0;
    if (from === null || reduce()) { shown = total; return; }
    frame = requestAnimationFrame(step(from, performance.now()));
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

// 5. Temporary events (F64, DESIGN.md): in the last 3 days the countdown on the tag rolls down once,
// when the card comes into view. Under "reduce motion" nothing moves.
if ('IntersectionObserver' in window) {
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      if (!reduce()) e.target.classList.add('is-rolling');
    }
  }, { threshold: 0.6 });
  const watch = root => root.querySelectorAll?.('.event-pill--hot:not(.is-rolling)').forEach(p => seen.observe(p));
  watch(document);
  const added = new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(watch)));
  added.observe(document.body, { childList: true, subtree: true });
}
