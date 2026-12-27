// The tracker table. The same rows are written by the build (sample) and by the browser.
import { money } from './match.js';

export const STAGES = {
  Applied: 'Sent, waiting on them',
  Interview: 'In conversation',
  Offer: 'Waiting on you',
  Closed: 'No further action',
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const day = (iso) => {
  const [, m, d] = String(iso).split('-').map(Number);
  return MONTHS[m - 1] && d ? `${MONTHS[m - 1]} ${d}` : 'Not set';
};
export const badge = (stage) => `<span class="badge badge-${stage.toLowerCase()}">${stage}</span>`;

/** Open applications first, newest first, closed ones at the end. */
export const sorted = (apps) => [...apps].sort((a, b) =>
  (a.stage === 'Closed') - (b.stage === 'Closed') || b.sent.localeCompare(a.sent));

/** Keeps only well-formed applications, because what is saved in a browser can be edited or outdated. */
export const clean = (apps) => (Array.isArray(apps) ? apps : [])
  .filter((a) => a && a.id && a.role && a.firm && Object.hasOwn(STAGES, a.stage))
  .map((a) => ({ ...a, sent: String(a.sent ?? ''), next: String(a.next ?? ''), top: Number(a.top) || null }));

export function rows(apps, { selected, editable } = {}) {
  return sorted(apps).map((a) => {
    const title = `${esc(a.role)}, ${esc(a.firm)}`;
    return `<tr role="row" class="${a.stage === 'Closed' ? 'is-closed' : ''}${a.id === selected ? ' is-selected' : ''}" data-id="${esc(a.id)}">
<td role="cell" class="c-sent">${day(a.sent)}</td>
<th role="rowheader" scope="row" class="c-role">${editable ? `<button type="button" data-edit aria-expanded="${a.id === selected}">${title}</button>` : title}</th>
<td role="cell" class="c-stage">${badge(a.stage)}</td>
<td role="cell" class="c-next">${esc(a.next) || 'None'}</td>
<td role="cell" class="c-top">${money(a.top)}</td>
</tr>`;
  }).join('');
}
