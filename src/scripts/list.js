// Search, filters and sorting for the firms on the homepage and the roles on /matching.
import { readView, writeView } from '../lib/view.js';

document.querySelectorAll('[data-list]').forEach((root) => {
  const box = root.querySelector('[data-items]'), items = [...box.children];
  const chips = [...root.querySelectorAll('[data-flag]')], input = root.querySelector('input[type=search]');
  const select = root.querySelector('select'), empty = root.querySelector('[data-empty]'), shown = root.querySelector('[data-shown]');
  const offer = { flags: chips.map((c) => c.dataset.flag), sorts: [...select.options].map((o) => o.value) };
  const view = readView(location.search, offer);
  const by = {
    match: (a, b) => b.dataset.score - a.dataset.score,
    pay: (a, b) => b.dataset.pay - a.dataset.pay,
    name: (a, b) => a.dataset.name.localeCompare(b.dataset.name),
  };

  function show() {
    const words = view.q.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    items.forEach((el) => {
      const ok = view.flags.every((f) => el.hasAttribute(`data-is-${f}`)) && words.every((w) => el.dataset.find.includes(w));
      el.hidden = !ok;
      n += ok;
    });
    const order = [...items].sort((a, b) => by[view.sort](a, b) || by.name(a, b));
    // moving elements drops focus, so only touch the page when the order really changes
    if (order.some((el, i) => box.children[i] !== el)) {
      const focus = document.activeElement;
      box.append(...order);
      if (box.contains(focus)) focus.focus({ preventScroll: true });
    }
    chips.forEach((c) => c.setAttribute('aria-pressed', view.flags.includes(c.dataset.flag)));
    shown.textContent = n;
    empty.hidden = n > 0;
  }
  function update() {
    show();
    history.replaceState(null, '', location.pathname + writeView(location.search, view, offer) + location.hash);
  }

  input.value = view.q;
  select.value = view.sort;
  input.addEventListener('input', () => { view.q = input.value.trim(); update(); });
  select.addEventListener('change', () => { view.sort = select.value; update(); });
  root.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-flag]');
    if (chip) { const f = chip.dataset.flag; view.flags = view.flags.includes(f) ? view.flags.filter((x) => x !== f) : [...view.flags, f]; update(); }
    if (e.target.closest('[data-reset]')) { Object.assign(view, { flags: [], q: '' }); input.value = ''; update(); input.focus(); }
  });
  addEventListener('fairlead:scored', show);
  show();
});
