// What a visitor saves stays in this browser.
import { skills, sampleSkills } from '../lib/site.js';

const KEY = 'fairlead.resume';
const changed = () => dispatchEvent(new Event('fairlead:change'));

export function getResume() {
  try {
    const r = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(r?.skills) ? { ...r, skills: r.skills.filter((s) => Object.hasOwn(skills, s)) } : null;
  } catch { return null; }
}
/** Returns false when the browser refuses to save (private mode, full storage). */
export function setResume(resume) {
  try { localStorage.setItem(KEY, JSON.stringify(resume)); } catch { return false; }
  changed();
  return true;
}
export function clearAll() {
  try { localStorage.removeItem(KEY); } catch { return false; }
  changed();
  return true;
}
export const currentSkills = () => getResume()?.skills ?? sampleSkills;
// another tab changed something
addEventListener('storage', (e) => { if (!e.key || e.key === KEY) changed(); });
