// What a visitor chooses stays in this browser.
import { NO_FILTER } from '../lib/feed.js';

const KEYS = { filter: 'fairlead.filter', saved: 'fairlead.saved', dismissed: 'fairlead.dismissed' };
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const changed = () => dispatchEvent(new Event('fairlead:change'));
/** Returns false when the browser refuses to save (private mode, full storage). */
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { return false; }
  changed();
  return true;
};
const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

export const getFilter = () => { const f = read(KEYS.filter); return Object.fromEntries(Object.keys(NO_FILTER).map((k) => [k, strings(f?.[k])])); };
export const setFilter = (filter) => write(KEYS.filter, filter);
export const getIds = (name) => strings(read(KEYS[name]));
export const toggleId = (name, id) => { const ids = getIds(name); return write(KEYS[name], ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]); };

export function clearAll() {
  try { Object.values(KEYS).forEach((k) => localStorage.removeItem(k)); } catch { return false; }
  changed();
  return true;
}
// the first version of the site kept a list of skills under this name
try { localStorage.removeItem('fairlead.resume'); } catch { /* storage is blocked */ }
// another tab changed something
addEventListener('storage', (e) => { if (!e.key || Object.values(KEYS).includes(e.key)) changed(); });
