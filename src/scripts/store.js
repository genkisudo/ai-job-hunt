// Everything a visitor saves stays in this browser.
import { firms, skills, sampleSkills } from '../lib/site.js';
import { clean } from '../lib/tracker.js';
import sampleApps from '../data/tracker-sample.json';

const KEYS = { resume: 'fairlead.resume', apps: 'fairlead.tracker', watch: 'fairlead.watch' };
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const changed = () => dispatchEvent(new Event('fairlead:change'));
/** Returns false when the browser refuses to save (private mode, full storage). */
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { return false; }
  changed();
  return true;
};

export const getResume = () => {
  const r = read(KEYS.resume);
  return Array.isArray(r?.skills) ? { ...r, skills: r.skills.filter((s) => Object.hasOwn(skills, s)) } : null;
};
export const setResume = (resume) => write(KEYS.resume, resume);
export const currentSkills = () => getResume()?.skills ?? sampleSkills;

export const getApps = () => { const a = read(KEYS.apps); return a ? clean(a) : sampleApps; };
export const setApps = (apps) => write(KEYS.apps, apps);
/** The first application of your own replaces the sample ones. */
export const addApp = (app) => setApps([...getApps().filter((a) => !a.sample), { ...app, id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}` }]);
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export const getWatch = () => { const w = read(KEYS.watch); return Array.isArray(w) ? w.filter((s) => firms.some((f) => f.slug === s)) : []; };
export const toggleWatch = (slug) => { const w = getWatch(); return write(KEYS.watch, w.includes(slug) ? w.filter((s) => s !== slug) : [...w, slug]); };

export function clearAll() {
  try { Object.values(KEYS).forEach((k) => localStorage.removeItem(k)); } catch { return false; }
  changed();
  return true;
}
// another tab changed something
addEventListener('storage', (e) => { if (!e.key || Object.values(KEYS).includes(e.key)) changed(); });
