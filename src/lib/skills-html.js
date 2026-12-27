// Skill names come from skills.json and firms.json, never from visitors.
const list = (names) => names.map((n) => `<li>${n}</li>`).join('');
export function skillsHtml(role, have) {
  const names = Object.keys(role.skills).sort((a, b) => role.skills[b] - role.skills[a]);
  const got = names.filter((n) => have.includes(n)), miss = names.filter((n) => !have.includes(n));
  return `<div><dt>On the résumé</dt><dd>${got.length ? `<ul>${list(got)}</ul>` : 'None of the skills this role asks for'}</dd></div>`
    + `<div><dt>Missing</dt><dd>${miss.length ? `<ul>${list(miss)}</ul>` : 'Nothing'}</dd></div>`;
}
