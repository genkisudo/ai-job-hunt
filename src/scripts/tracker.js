import { rows } from '../lib/tracker.js';
import { addApp, getApps, setApps, today } from './store.js';

const body = document.querySelector('[data-rows]'), page = document.querySelector('[data-tracker]');
const form = page?.querySelector('form'), status = page?.querySelector('[data-status]'), undo = page?.querySelector('[data-undo]');
let selected = null, stage = null, removed = null;

function render() {
  const apps = getApps(), list = stage ? apps.filter((a) => a.stage === stage) : apps;
  body.innerHTML = rows(list, { selected, editable: !!page });
  document.querySelectorAll('[data-sample-note]').forEach((el) => { el.hidden = !apps.some((a) => a.sample); });
  document.querySelectorAll('[data-no-rows]').forEach((el) => {
    el.hidden = list.length > 0;
    el.textContent = apps.length ? `Nothing in the ${stage} stage.` : 'Nothing sent yet. Applications you add show up here.';
  });
  page?.querySelectorAll('[data-stage]').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.stage === stage);
    b.querySelector('[data-count]').textContent = apps.filter((a) => a.stage === b.dataset.stage).length;
  });
}

if (page) {
  const f = form.elements;
  const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('is-bad', bad); undo.hidden = !removed; };
  const openForm = (app) => {
    selected = app?.id ?? null;
    form.querySelector('h2').textContent = app ? 'Edit application' : 'Add application';
    form.querySelector('[data-remove]').hidden = !app;
    for (const k of ['role', 'firm', 'next', 'top']) f[k].value = app?.[k] ?? '';
    f.stage.value = app?.stage ?? 'Applied';
    f.sent.value = app?.sent ?? today();
    form.hidden = false;
    render();
    f[app ? 'stage' : 'role'].focus();
    form.scrollIntoView({ block: 'nearest' });
  };
  const close = () => {
    const id = selected;
    selected = null; form.hidden = true; render();
    ([...body.children].find((tr) => tr.dataset.id === id)?.querySelector('button') ?? page.querySelector('[data-add]')).focus();
  };
  const failed = 'Your browser did not let us save. Leave private mode and try again.';

  page.addEventListener('click', (e) => {
    const row = e.target.closest('[data-rows] tr'), tab = e.target.closest('[data-stage]');
    if (row) row.dataset.id === selected ? close() : openForm(getApps().find((a) => a.id === row.dataset.id));
    if (tab) { stage = stage === tab.dataset.stage ? null : tab.dataset.stage; render(); }
    if (e.target.closest('[data-add]')) openForm();
    if (e.target.closest('[data-cancel]')) close();
    if (e.target.closest('[data-remove]')) {
      const app = getApps().find((a) => a.id === selected);
      if (!app || !setApps(getApps().filter((a) => a.id !== selected))) return say(failed, true);
      removed = app;
      say(`Removed ${app.role}, ${app.firm}.`);
      close();
    }
    if (e.target.closest('[data-undo]') && removed) {
      if (!setApps([...getApps(), removed])) return say(failed, true);
      const back = removed; removed = null;
      say(`${back.role}, ${back.firm} is back.`);
      page.querySelector('[data-add]').focus();
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const app = { role: f.role.value.trim(), firm: f.firm.value.trim(), stage: f.stage.value, sent: f.sent.value, next: f.next.value.trim(), top: Number(f.top.value) || null };
    if (!app.role || !app.firm) { const bad = app.role ? f.firm : f.role; bad.value = ''; bad.reportValidity(); return; }
    const ok = selected ? setApps(getApps().map((a) => (a.id === selected ? { ...a, ...app } : a))) : addApp(app);
    removed = null;
    if (!ok) return say(failed, true);
    if (stage && stage !== app.stage) stage = null;
    say(`Saved ${app.role}, ${app.firm}.`);
    close();
  });
  form.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}
addEventListener('fairlead:change', render);
render();
