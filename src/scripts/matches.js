// Scores the matches with the visitor's skills, best first, and filters them by type.
import { matches } from '../lib/site.js';
import { best, FIT, listed, score, split } from '../lib/match.js';
import { currentSkills, getResume } from './store.js';

const root = document.querySelector('[data-matches]'), list = root.querySelector('ul');
const items = Object.fromEntries([...list.children].map((el) => [el.id, el]));
const tabs = [...root.querySelectorAll('[data-kind-tab]')];
let kind = '';

function render() {
  const have = currentSkills(), mine = !!getResume(), order = best(matches, have).map((m) => items[m.id]);
  // moving elements drops focus, so only touch the page when the order really changes
  if (order.some((el, i) => list.children[i] !== el)) {
    const focus = document.activeElement;
    list.append(...order);
    if (list.contains(focus)) focus.focus({ preventScroll: true });
  }
  for (const m of matches) {
    const el = items[m.id], n = score(m, have), { got, miss } = split(m, have);
    el.classList.toggle('is-fit', n >= FIT);
    el.querySelector('[data-score]').textContent = `${n} / 100`;
    el.querySelector('[data-got]').textContent = listed(got, 'None yet');
    el.querySelector('[data-miss]').textContent = listed(miss, 'Nothing');
    el.hidden = !!kind && el.dataset.kind !== kind;
  }
  tabs.forEach((t) => t.setAttribute('aria-pressed', t.dataset.kindTab === kind));
  root.querySelector('[data-source]').textContent = mine ? 'Scored against your skills.' : 'Scored against a sample résumé.';
  root.querySelector('[data-source-link]').textContent = mine ? 'Edit them' : 'Use your own';
}
root.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-kind-tab]');
  if (tab) { kind = tab.dataset.kindTab; render(); }
});
addEventListener('fairlead:change', render);
render();
