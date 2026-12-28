// Scoring. Used by the build (with the sample résumé) and by the browser (with the visitor's own).
export const FIT = 70;
export const KINDS = ['Open job', 'Contract', 'Gig', 'Startup', 'May hire soon'];
const plain = (s) => s.toLowerCase().normalize('NFC').replace(/[\s\-\u2010-\u2015]+/g, ' ');
const rx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Names of the skills that a text mentions, in the order of the skill list. */
export function findSkills(text, skills) {
  const t = plain(text);
  return Object.keys(skills).filter((name) =>
    new RegExp(`(?<![\\p{L}\\p{N}])(?:${skills[name].map((a) => rx(plain(a))).join('|')})(?![\\p{L}\\p{N}])`, 'u').test(t));
}

/** Share of the skill weight that is covered, out of 100. */
export function score(match, have) {
  let all = 0, got = 0;
  for (const [name, weight] of Object.entries(match.skills)) {
    all += weight;
    if (have.includes(name)) got += weight;
  }
  return Math.round((100 * got) / all);
}

/** The skills of a match, heaviest first, split into covered and missing. */
export function split(match, have) {
  const names = Object.keys(match.skills).sort((a, b) => match.skills[b] - match.skills[a]);
  return { got: names.filter((n) => have.includes(n)), miss: names.filter((n) => !have.includes(n)) };
}
export const listed = (names, none) => names.join(', ') || none;
export const best = (matches, have) => [...matches].sort((a, b) => score(b, have) - score(a, have));
