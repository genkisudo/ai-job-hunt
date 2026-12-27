import { matches, skills, sampleSkills } from '../lib/site.js';
import { findSkills, FIT, score } from '../lib/match.js';
import { getResume, setResume } from './store.js';
import { readFile, ReadError } from './read-file.js';

const root = document.querySelector('[data-skills-box]'), $ = (s) => root.querySelector(s);
const file = $('#resume-file'), drop = $('[data-drop]'), form = $('[data-paste]'), status = $('[data-status]');
const chips = [...root.querySelectorAll('[data-skill]')], blocked = 'Your browser did not let us save. Leave private mode and try again.';
let job = 0;

const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('is-bad', bad); };
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function use(name, text) {
  const found = findSkills(text, skills);
  if (!found.length) return say('No skills from our list were found in this text. Check that it is your résumé, or pick your skills below.', true);
  if (!setResume({ name, skills: found, date: new Date().toISOString() })) return say(blocked, true);
  say(`Found ${count(found.length, 'skill', 'skills')}. Check them below.`);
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
  const box = form.elements.text;
  if (!box.value.trim()) { say('Paste the text of your résumé first.', true); box.focus(); return; }
  use('Pasted text', box.value);
});
root.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-skill]');
  if (!chip) return;
  const r = getResume() ?? { name: 'Skills you picked', skills: [], date: new Date().toISOString() }, s = chip.dataset.skill;
  if (!setResume({ ...r, skills: r.skills.includes(s) ? r.skills.filter((x) => x !== s) : [...r.skills, s] })) say(blocked, true);
});

function render() {
  const r = getResume(), have = r?.skills ?? [];
  chips.forEach((c) => c.setAttribute('aria-pressed', have.includes(c.dataset.skill)));
  const fits = matches.filter((m) => score(m, r ? have : sampleSkills) >= FIT).length;
  $('[data-now]').textContent = r
    ? `${r.name}: ${count(have.length, 'skill', 'skills')}, ${count(fits, 'match fits', 'matches fit')}.`
    : 'No résumé yet. Scores use a sample one.';
}
addEventListener('fairlead:change', render);
render();
