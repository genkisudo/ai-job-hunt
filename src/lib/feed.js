// Rules of the feed. Shared by the Attio sync, the build, the browser and the tests.
export const ROLES = ['Engineering', 'Data', 'Product', 'Ops'];
export const SECTORS = ['Crypto', 'Fintech', 'AI'];
export const KINDS = ['Full-time', 'Contract', 'Part-time', 'Not hiring yet'];
/** Days that a find stays on the site after its post. */
export const MAX_AGE = { roles: 30, founders: 60 };
/** Anchors of the page. A find cannot use them as its id. */
export const RESERVED = ['top', 'finds', 'roles', 'founders', 'week', 'alerts', 'training', 'questions', 'offer', 'pilot', 'skill'];

const DAY = 86400000;
export const HANDLE = /^[A-Za-z0-9_]{1,15}$/;
export const POST = /^https:\/\/x\.com\/[A-Za-z0-9_]{1,15}\/status\/(\d{10,20})$/;
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toJSON()?.slice(0, 10) === s;
/** X post numbers carry the time of the post, so a made-up link can be caught. */
export const postTime = (url) => Number((BigInt(url.match(POST)[1]) >> 22n) + 1288834974657n);
export const xUrl = (handle) => `https://x.com/${handle}`;

/** today is YYYY-MM-DD */
export const expired = (find, today) => (Date.parse(today) - Date.parse(find.posted_at)) / DAY > MAX_AGE[find.section];

/** Reasons why a find cannot be shown. Empty when it is fine. */
export function problems(find, skillNames) {
  const bad = [], text = (v) => typeof v === 'string' && v.trim() !== '';
  const allIn = (list, allowed) => Array.isArray(list) && list.every((x) => allowed.includes(x));
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(find.id ?? '') || RESERVED.includes(find.id)) bad.push('id is not usable');
  if (!Object.hasOwn(MAX_AGE, find.section)) bad.push('section is not roles or founders');
  if (!KINDS.includes(find.kind)) bad.push(`type is not one of ${KINDS.join(', ')}`);
  else if ((find.section === 'founders') !== (find.kind === 'Not hiring yet')) bad.push('type does not belong in this section');
  for (const key of ['title', 'firm', 'signal']) if (!text(find[key])) bad.push(`${key} is empty`);
  if (!HANDLE.test(find.x_handle ?? '')) bad.push('x_handle is not an X handle');
  if (!isDate(find.posted_at ?? '')) bad.push('posted_at is not a date');
  if (!POST.test(find.x_post_url ?? '')) bad.push('x_post_url is not a link to an X post');
  else if (isDate(find.posted_at ?? '') && Math.abs(postTime(find.x_post_url) - Date.parse(find.posted_at) - DAY / 2) > 2 * DAY) bad.push('posted_at does not match the date of the X post');
  if (!allIn(find.sectors, SECTORS)) bad.push('sectors are not valid');
  if (!allIn(find.roles, ROLES)) bad.push('roles are not valid');
  if (!allIn(find.skills, skillNames)) bad.push('skills are not in skills.json');
  if (!Array.isArray(find.people) || !find.people.every((p) => text(p.name) && HANDLE.test(p.handle))) bad.push('people are not valid');
  return bad;
}

export const NO_FILTER = { roles: [], sectors: [], kinds: [], skills: [] };
export const isFiltered = (f) => Object.values(f).some((v) => v.length);
export const covered = (find, skills) => {
  const want = skills.map((s) => s.toLowerCase());
  return find.skills.filter((s) => want.includes(s.toLowerCase())).length;
};
const share = (find, skills) => (find.skills.length ? covered(find, skills) / find.skills.length : 0);
const newest = (a, b) => b.posted_at.localeCompare(a.posted_at) || a.id.localeCompare(b.id);

/**
 * Newest first without a filter. With one, finds that clearly do not match a chosen role, sector or type
 * are left out, and the rest is ranked. A find with no data for a group stays, below those that match.
 */
export function rank(finds, filter) {
  if (!isFiltered(filter)) return [...finds].sort(newest);
  const groups = [[filter.roles, (f) => f.roles], [filter.sectors, (f) => f.sectors], [filter.kinds, (f) => [f.kind]]].filter(([want]) => want.length);
  return finds
    .map((find) => {
      const hits = groups.map(([want, of]) => (of(find).length ? Number(of(find).some((x) => want.includes(x))) : null));
      return { find, out: hits.includes(0), hits: hits.filter(Boolean).length, share: share(find, filter.skills) };
    })
    .filter((x) => !x.out)
    .sort((a, b) => b.hits - a.hits || b.share - a.share || newest(a.find, b.find))
    .map((x) => x.find);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const day = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${MONTHS[m - 1]} ${d}`; };
