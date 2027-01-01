// Filters, saved and dismissed finds, and links to one card (/#agency).
import { covered, isFiltered, NO_FILTER, rank } from '../lib/feed.js';
import { current } from '../lib/site.js';
import { getFilter, getIds, setFilter, toggleId } from './store.js';

const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const finds = current(today), box = document.querySelector('[data-filter]'), status = document.querySelector('[data-status]');
if (box) {
const chips = [...box.querySelectorAll('[data-group]')], views = [...box.querySelectorAll('[data-view]')];
const lists = [...document.querySelectorAll('[data-section]')].map((root) => ({ root, ul: root.querySelector('ul'), empty: root.querySelector('[data-empty]'), items: Object.fromEntries([...root.querySelectorAll('li[id]')].map((el) => [el.id, el])) }));
let view = 'all', linked = '';

function render() {
  const stored = getFilter(), filter = Object.fromEntries(Object.keys(NO_FILTER).map((g) => [g, stored[g].filter((v) => chips.some((c) => c.dataset.group === g && c.dataset.value === v))]));
  const saved = getIds('saved'), dismissed = getIds('dismissed'), filtered = isFiltered(filter);
  const inView = (f) => (view === 'saved' ? saved.includes(f.id) : view === 'dismissed' ? dismissed.includes(f.id) : !dismissed.includes(f.id));

  for (const { root, ul, empty, items } of lists) {
    const mine = finds.filter((f) => f.section === root.dataset.section);
    const shown = rank(mine.filter((f) => inView(f) || f.id === linked), view === 'all' ? filter : NO_FILTER);
    const target = mine.find((f) => f.id === linked);
    if (target && !shown.includes(target)) shown.unshift(target);
    const order = shown.map((f) => items[f.id]).filter(Boolean);
    if (order.some((el, i) => ul.children[i] !== el)) {
      const focus = document.activeElement;
      ul.prepend(...order);
      if (ul.contains(focus)) focus.focus({ preventScroll: true });
    }
    for (const el of Object.values(items)) el.hidden = !order.includes(el);
    for (const f of shown) {
      const el = items[f.id];
      if (!el) continue;
      const score = el.querySelector('[data-score]'), save = el.querySelector('[data-save]'), drop = el.querySelector('[data-dismiss]');
      if (score) {
        score.hidden = !filter.skills.length || !f.skills.length;
        score.textContent = `${covered(f, filter.skills)} of ${f.skills.length} skills`;
      }
      if (save) {
        save.setAttribute('aria-pressed', saved.includes(f.id));
        save.textContent = saved.includes(f.id) ? 'Saved' : 'Save';
      }
      if (drop) drop.textContent = dismissed.includes(f.id) ? 'Bring back' : 'Dismiss';
      el.querySelectorAll('[data-skill]').forEach((s) => s.classList.toggle('is-mine', filter.skills.some((k) => k.toLowerCase() === s.dataset.skill.toLowerCase())));
    }
    ul.hidden = !shown.length;
    // Hide a section only when the feed itself has no finds. A filter can empty it; then say so.
    root.hidden = !mine.length;
    if (empty) {
      empty.hidden = shown.length > 0;
      if (!shown.length) empty.textContent = view === 'saved' ? 'Nothing saved here.' : view === 'dismissed' ? 'Nothing dismissed here.' : filtered ? 'Nothing here matches your filter.' : 'You have dismissed everything here.';
    }
  }

  chips.forEach((c) => c.setAttribute('aria-pressed', filter[c.dataset.group].includes(c.dataset.value)));
  const n = (name) => finds.filter((f) => getIds(name).includes(f.id)).length;
  views.forEach((v) => {
    v.setAttribute('aria-pressed', v.dataset.view === view);
    if (v.dataset.view !== 'all') v.textContent = `${v.dataset.view === 'saved' ? 'Saved' : 'Dismissed'} ${n(v.dataset.view)}`;
  });
  box.querySelector('[data-clear]').hidden = !filtered;
  box.querySelector('[data-skill-count]').textContent = filter.skills.length ? `Skills, ${filter.skills.length} picked` : 'Add skills';
}

const kept = (ok) => { status.textContent = ok ? '' : 'Your browser did not let us save. Leave private mode and try again.'; };
document.addEventListener('click', (e) => {
  const hit = (s) => e.target.closest(s);
  const chip = hit('[data-group]'), tab = hit('[data-view]'), card = hit('li[id]');
  if (chip) {
    const f = getFilter(), { group, value } = chip.dataset;
    linked = '';
    kept(setFilter({ ...f, [group]: f[group].includes(value) ? f[group].filter((v) => v !== value) : [...f[group], value] }));
  } else if (tab) { view = tab.dataset.view; linked = ''; render(); }
  else if (hit('[data-clear]')) { linked = ''; kept(setFilter(NO_FILTER)); box.querySelector('[data-group]').focus(); }
  else if (card && hit('[data-save]')) kept(toggleId('saved', card.id));
  else if (card && hit('[data-dismiss]')) {
    const root = card.closest('[data-section]');
    if (linked === card.id) linked = '';
    kept(toggleId('dismissed', card.id));
    if (card.hidden) (root.querySelector('li[id]:not([hidden]) [data-save]') ?? root.querySelector('h2')).focus();
  }
});

function follow() {
  const id = decodeURIComponent(location.hash.slice(1)), find = finds.find((f) => f.id === id);
  linked = find?.id ?? '';
  if (!find) return;
  view = 'all';
  render();
  const el = document.getElementById(id);
  const details = el?.querySelector('details');
  if (details) details.open = true;
  el?.scrollIntoView();
}
addEventListener('hashchange', follow);
addEventListener('fairlead:change', render);
render();
follow();
}
