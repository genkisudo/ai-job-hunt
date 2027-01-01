// Turns the public finds.json export, or a later matches.json sync, into the cards the page shows.
import { KINDS, RESERVED, ROLES, SECTORS } from './feed.js';

const ROLE_WORDS = {
  Engineering: /engineer|develop|solidity|protocol|back.?end|front.?end|full.?stack|infra|solutions/i,
  Data: /\bdata\b|analy|quant|machine learning|\bml\b|research|sql|dbt/i,
  Product: /product|design|\bpm\b/i,
  Ops: /\bops\b|operation|operator|growth|market(?!s\b|\s+mak)|community|business|\bbd\b|sales|compliance|financ|support|strategy/i,
};
const SECTOR_WORDS = {
  Crypto: /crypto|web3|defi|blockchain|on.?chain|stablecoin|prediction/i,
  Fintech: /fintech|payment|bank|lending|trading/i,
  AI: /\bai\b|\bllms?\b|machine learning|artificial/i,
};

export const slug = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const handleOf = (s) => String(s ?? '').trim().replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const list = (v) => (Array.isArray(v) ? v.map((x) => text(x)).filter(Boolean) : []);
const groups = (words, names, value) => names.filter((n) => words[n].test(value));
const https = (v) => (/^https:\/\//.test(text(v)) ? text(v) : '');

function uniqueId(base, used) {
  let id = slug(base) || 'find';
  if (RESERVED.includes(id)) id = `${id}-find`;
  let next = id, n = 2;
  while (used.has(next)) next = `${id}-${n++}`;
  used.add(next);
  return next;
}

function peopleOf(rows) {
  return (Array.isArray(rows) ? rows : []).flatMap((p) => {
    const handle = handleOf(p?.handle);
    if (!handle) return [];
    return [{ name: text(p.name), role: text(p.role), handle, why: text(p.why) }];
  });
}

/** One card from either finds.json or the Attio matches.json shape. Missing fields stay empty. */
export function asCard(raw, section, used) {
  const company = text(raw.company || raw.firm);
  const role = text(raw.role || (section === 'roles' ? raw.title : ''));
  const founder = text(raw.founder);
  const background = text(raw.background);
  const handle = handleOf(raw.handle || raw.x_handle);
  const sector = text(raw.sector) || list(raw.sectors).join(', ');
  const work = text(raw.work || raw.kind) || (section === 'founders' ? 'Not hiring yet' : '');
  const topic = text(raw.topic || raw.angle);
  const posted_at = text(raw.found || raw.posted_at);
  const people = peopleOf(raw.people);
  if (handle && !people.some((p) => p.handle.toLowerCase() === handle.toLowerCase())) {
    people.unshift({ name: founder, role: background, handle, why: '' });
  }
  const title = role || founder || company;
  const sectors = list(raw.sectors).filter((s) => SECTORS.includes(s));
  const roles = list(raw.roles).filter((r) => ROLES.includes(r));
  return {
    id: text(raw.id) && !used.has(raw.id) ? (used.add(raw.id), raw.id) : uniqueId(company || title, used),
    section,
    kind: KINDS.includes(work) ? work : (section === 'founders' ? 'Not hiring yet' : 'Full-time'),
    title,
    firm: company,
    company,
    role,
    founder,
    background,
    handle,
    x_handle: handle,
    sector,
    sectors: sectors.length ? sectors : groups(SECTOR_WORDS, SECTORS, sector),
    roles: roles.length ? roles : groups(ROLE_WORDS, ROLES, `${role} ${background} ${sector}`),
    work,
    location: text(raw.location),
    link: https(raw.link),
    x_post: https(raw.x_post || raw.x_post_url),
    x_post_url: https(raw.x_post || raw.x_post_url),
    people,
    signal: text(raw.signal),
    research: text(raw.research),
    project: text(raw.project),
    topic,
    angle: topic,
    profile_tip: text(raw.profile_tip),
    skills: list(raw.skills),
    posted_at,
    pay: text(raw.pay) || null,
    stage: text(raw.stage) || null,
  };
}

/** finds.json: { updated, open_roles, founders }. matches.json: { updated, finds }. */
export function fromExport(data) {
  const used = new Set();
  const open = Array.isArray(data?.open_roles) ? data.open_roles : [];
  const founders = Array.isArray(data?.founders) ? data.founders : [];
  return {
    updated: text(data?.updated) || null,
    finds: [
      ...open.map((row) => asCard(row, 'roles', used)),
      ...founders.map((row) => asCard(row, 'founders', used)),
    ],
  };
}

export function fromMatches(data) {
  const used = new Set();
  const finds = Array.isArray(data?.finds) ? data.finds : [];
  return {
    updated: text(data?.updated) || null,
    finds: finds.map((row) => asCard(row, row.section === 'founders' ? 'founders' : 'roles', used)),
  };
}

/** Prefer a non-empty Attio sync. Otherwise show the hand-exported finds.json. */
export function loadFeed(matches, exported) {
  if (Array.isArray(matches?.finds) && matches.finds.length) return fromMatches(matches);
  return fromExport(exported);
}
