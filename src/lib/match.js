// Scoring. Used by the build (with the sample résumé) and by the browser (with the visitor's own).
export const FIT = 70;
const plain = (s) => s.toLowerCase().normalize('NFC').replace(/[\s\-\u2010-\u2015]+/g, ' ');
const rx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Names of the skills that a text mentions, in the order of the skill list. */
export function findSkills(text, skills) {
  const t = plain(text);
  return Object.keys(skills).filter((name) =>
    new RegExp(`(?<![\\p{L}\\p{N}])(?:${skills[name].map((a) => rx(plain(a))).join('|')})(?![\\p{L}\\p{N}])`, 'u').test(t));
}

/** Share of the role's skill weight that is covered, out of 100. */
export function score(role, have) {
  let all = 0, got = 0;
  for (const [name, weight] of Object.entries(role.skills)) {
    all += weight;
    if (have.includes(name)) got += weight;
  }
  return Math.round((100 * got) / all);
}

export const money = (n) => (n ? `$${n.toLocaleString('en-US')}` : 'Not listed');

/** What a firm card shows. Pay belongs to the best matching role. */
export function firmFacts(firm, have) {
  const ranked = firm.roles.map((role) => ({ role, score: score(role, have) })).sort((a, b) => b.score - a.score);
  const [best] = ranked, fits = ranked.filter((r) => r.score >= FIT).length;
  return {
    fits,
    score: best.score,
    pay: best.role.top ?? 0,
    best: fits ? `${best.score} / 100` : 'None yet',
    roles: `${fits} of ${firm.roles.length}`,
    top: money(best.role.top),
  };
}
