import { firms, skills, sampleSkills } from '../lib/site.js';
import { firmFacts, findSkills } from '../lib/match.js';
import { getResume, setResume } from './store.js';
import { readFile, ReadError } from './read-file.js';

const $ = (s) => document.querySelector(s);
const file = $('#resume-file'), drop = $('[data-drop]'), form = $('[data-paste]'), status = $('[data-status]');
const chips = [...document.querySelectorAll('[data-skill]')];
let job = 0;

const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('is-bad', bad); };

function use(name, text) {
  const found = findSkills(text, skills);
  if (!found.length) return say('No skills from our list were found in this text. Check that it is your résumé, or pick your skills below.', true);
  if (!setResume({ name, skills: found, date: new Date().toISOString() })) return say('Your browser did not let us save. Leave private mode and try again.', true);
  say(`Found ${found.length} ${found.length === 1 ? 'skill' : 'skills'}. Check them below.`);
}
async function open(f) {
  if (!f) return;
  const mine = ++job;
  say(`Reading ${f.name}`);
  try {
    const text = await readFile(f);
    if (mine === job) use(f.name, text);
  } catch (e) {
    if (mine === job) say(e instanceof ReadError ? e.message : 'This file could not be read. Paste the text instead.', true);
  }
}

file.addEventListener('change', () => { open(file.files[0]); file.value = ''; });
['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('is-over'); }));
drop.addEventListener('drop', (e) => open(e.dataTransfer.files[0]));
form.addEventListener('submit', (e) => {
  e.preventDefault();
  job++;
  const text = form.elements.text.value;
  if (!text.trim()) { say('Paste the text of your résumé first.', true); form.elements.text.focus(); return; }
  use('Pasted text', text);
});

document.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-skill]');
  if (!chip) return;
  const r = getResume() ?? { name: 'Skills you picked', skills: [], date: new Date().toISOString() }, s = chip.dataset.skill;
  if (!setResume({ ...r, skills: r.skills.includes(s) ? r.skills.filter((x) => x !== s) : [...r.skills, s] })) say('Your browser did not let us save. Leave private mode and try again.', true);
});

function render() {
  const r = getResume(), have = r?.skills ?? [];
  chips.forEach((c) => c.setAttribute('aria-pressed', have.includes(c.dataset.skill)));
  const facts = firms.map((f) => firmFacts(f, r ? have : sampleSkills)), n = facts.reduce((a, f) => a + f.fits, 0);
  $('[data-now]').textContent = r
    ? `${r.name}: ${have.length} ${have.length === 1 ? 'skill' : 'skills'}, ${n} ${n === 1 ? 'role fits' : 'roles fit'}.`
    : 'No résumé yet. Scores use a sample one.';
}
addEventListener('fairlead:change', render);
render();
