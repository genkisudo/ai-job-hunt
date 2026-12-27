// Replaces the sample scores in the page with the visitor's own.
import { firms, to } from '../lib/site.js';
import { FIT, firmFacts, score } from '../lib/match.js';
import { skillsHtml } from '../lib/skills-html.js';
import { addApp, currentSkills, getApps, getResume, getWatch, today, toggleWatch } from './store.js';

const bySlug = Object.fromEntries(firms.map((f) => [f.slug, f]));
const roleOf = (el) => { const [f, r] = el.dataset.role.split('/'); return [bySlug[f], bySlug[f].roles.find((x) => x.id === r)]; };
const put = (root, key, text) => root.querySelectorAll(`[data-${key}]`).forEach((el) => { el.textContent = text; });

function render() {
  const have = currentSkills(), mine = !!getResume(), watch = getWatch(), apps = getApps();

  document.querySelectorAll('[data-firm]').forEach((el) => {
    const slug = el.dataset.firm, facts = firmFacts(bySlug[slug], have), on = watch.includes(slug);
    put(el, 'best', facts.best); put(el, 'fit', facts.roles); put(el, 'top', facts.top);
    el.classList.toggle('no-fit', !facts.fits);
    Object.assign(el.dataset, { score: facts.score, pay: facts.pay });
    el.toggleAttribute('data-is-fits', !!facts.fits);
    el.toggleAttribute('data-is-watching', on);
    el.querySelectorAll('[data-watch]').forEach((b) => {
      b.textContent = on ? 'Watching' : 'Watch this firm';
      b.setAttribute('aria-pressed', on);
    });
  });

  document.querySelectorAll('[data-role]').forEach((el) => {
    const [firm, role] = roleOf(el), n = score(role, have);
    put(el, 'score-text', `${n} / 100`);
    el.dataset.score = n;
    el.toggleAttribute('data-is-fits', n >= FIT);
    el.querySelectorAll('[data-skills]').forEach((d) => { d.innerHTML = skillsHtml(role, have); });
    const tracked = apps.some((a) => !a.sample && a.role === role.title && a.firm === firm.name);
    el.querySelectorAll('[data-apply]').forEach((b) => { b.hidden = tracked; });
    el.querySelectorAll('[data-tracked]').forEach((a) => { a.hidden = !tracked; });
  });

  put(document, 'source', mine ? 'Scored against your résumé.' : 'Scored against a sample résumé.');
  put(document, 'source-link', mine ? 'Edit your skills' : 'Use your own');
  dispatchEvent(new Event('fairlead:scored'));
}

document.addEventListener('click', (e) => {
  const watch = e.target.closest('[data-watch]'), apply = e.target.closest('[data-apply]');
  if (watch) toggleWatch(watch.closest('[data-firm]').dataset.firm);
  if (apply) {
    const row = apply.closest('[data-role]'), [firm, role] = roleOf(row);
    if (addApp({ role: role.title, firm: firm.name, stage: 'Applied', sent: today(), next: '', top: role.top })) row.querySelector('[data-tracked]')?.focus();
    else location.href = to('/tracker/');
  }
});
addEventListener('fairlead:change', render);
render();
