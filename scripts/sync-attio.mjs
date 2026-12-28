// Copies the finds that are ticked "publish" in Attio into src/data/matches.json.
// Usage: ATTIO_API_KEY=... node scripts/sync-attio.mjs
//
// The other Attio fields, fit_score included, are the owner's private research. Only the fields named in toFind() are ever copied,
// and the log, which is public on GitHub, never mentions an entry that is not ticked.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expired, HANDLE, POST, problems, RESERVED, ROLES, SECTORS } from '../src/lib/feed.js';

const API = 'https://api.attio.com/v2', PAGE = 500;
const LISTS = ['target_startups', 'founders_intros'];
const FILE = fileURLToPath(new URL('../src/data/matches.json', import.meta.url));
const SKILLS = Object.values(JSON.parse(readFileSync(new URL('../src/data/skills.json', import.meta.url)))).flat();

// ---------- reading Attio values ----------

/** Attio returns every attribute as a list of values, and the shape depends on the attribute type. */
const plain = (v) => v?.option?.title ?? v?.status?.title ?? v?.full_name ?? v?.value ?? v?.option ?? v?.status ?? null;
const all = (values, key) => (values[key] ?? []).map(plain).filter((v) => v !== null && v !== '');
const text = (values, key) => all(values, key).map(String).join('\n').trim();
/** A multiselect, or a text field with commas. */
const many = (values, key) => all(values, key).flatMap((v) => String(v).split(/[,\n]/)).map((s) => s.trim()).filter(Boolean);
const isTicked = (values) => all(values, 'publish').some((v) => v === true);

// ---------- mapping ----------

const ROLE_WORDS = {
  Engineering: /engineer|develop|solidity|protocol|back.?end|front.?end|full.?stack|infra/i,
  Data: /\bdata\b|analy|quant|machine learning|\bml\b|research/i,
  Product: /product|design|\bpm\b/i,
  Ops: /\bops\b|operation|growth|market(?!s\b|\s+mak)|community|business|\bbd\b|sales|compliance|financ|support|chief of staff|recruit|talent/i,
};
const SECTOR_WORDS = {
  Crypto: /crypto|web3|defi|blockchain|on.?chain|stablecoin/i,
  Fintech: /fintech|payment|bank|lending|trading/i,
  AI: /\bai\b|\bllms?\b|machine learning|artificial/i,
};
const group = (words, names, values) => names.filter((n) => values.some((v) => words[n].test(v)));

function kindOf(value, list) {
  const v = value.toLowerCase();
  if (/not hiring|soon|stealth|pre.?hir|founder|watch/.test(v)) return 'Not hiring yet';
  if (/full/.test(v)) return 'Full-time';
  if (/part/.test(v)) return 'Part-time';
  if (/contract|gig|freelance/.test(v)) return 'Contract';
  return !v && list === 'founders_intros' ? 'Not hiring yet' : null;
}
const handle = (s) => s.trim().replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
const postUrl = (s) => s.trim().replace(/^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(\w+)\/status\/(\d+).*$/is, 'https://x.com/$1/status/$2');
const slug = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** One Attio entry as a find for the site. Only what is named here can become public. */
export function toFind({ values, name, list }, note = () => {}) {
  const people = text(values, 'public_people').split(/\n|\\n/).filter((l) => l.trim()).flatMap((line) => {
    const [who = '', role = '', at = '', ...why] = line.split('|').map((s) => s.trim());
    const person = { name: who, role, handle: handle(at), why: why.join(' | ') };
    if (who && HANDLE.test(person.handle)) return [person];
    note('left out a line of public_people: it needs "Name | Role | handle | why"');
    return [];
  });
  const skills = [...new Set(many(values, 'public_skills').flatMap((s) => {
    const known = SKILLS.find((k) => k.toLowerCase() === s.toLowerCase());
    if (!known) note(`left out the skill "${s}": it is not in skills.json`);
    return known ?? [];
  }))];
  const kind = kindOf(many(values, 'opportunity_type').join(' '), list);
  return {
    id: slug(name),
    section: kind === 'Not hiring yet' ? 'founders' : 'roles',
    kind,
    title: text(values, 'public_title'),
    firm: name,
    x_handle: handle(text(values, 'x_handle')),
    x_post_url: postUrl(text(values, 'x_post_url')),
    posted_at: text(values, 'posted_at').slice(0, 10),
    sectors: group(SECTOR_WORDS, SECTORS, many(values, 'sector')),
    stage: text(values, 'funding_stage') || null,
    roles: group(ROLE_WORDS, ROLES, many(values, 'target_roles')),
    pay: text(values, 'public_pay') || null,
    signal: text(values, 'public_signal'),
    research: text(values, 'public_research') || null,
    people,
    skills,
    project: text(values, 'public_project') || null,
    angle: text(values, 'public_angle') || null,
    profile_tip: text(values, 'public_profile_tip') || null,
  };
}

/** Picks, maps and checks the finds. entries: [{ list, name, created, values }] */
export function toFinds(entries, today, log = () => {}) {
  const used = new Set(), finds = [];
  const picked = entries.filter((e) => isTicked(e.values) && !all(e.values, 'pipeline_status').some((s) => /^passed$/i.test(String(s).trim())));
  // the oldest entry keeps the short id, so links to a card do not change when another one appears
  for (const e of picked.sort((a, b) => String(a.created).localeCompare(String(b.created)))) {
    const label = e.name || 'An entry without a name', find = toFind(e, (m) => log(`${label}: ${m}`));
    if (used.has(find.id) || RESERVED.includes(find.id)) find.id += `-${find.x_post_url.match(POST)?.[1].slice(-6) ?? 'x'}`;
    const bad = problems(find, SKILLS);
    if (used.has(find.id)) bad.push('it is a duplicate');
    if (bad.length) { log(`${label}: skipped, ${bad.join(', ')}`); continue; }
    if (expired(find, today)) { log(`${label}: skipped, the post is too old`); continue; }
    used.add(find.id);
    finds.push(find);
  }
  finds.sort((a, b) => b.posted_at.localeCompare(a.posted_at) || a.id.localeCompare(b.id));
  return { finds, picked: picked.length };
}

// ---------- Attio API ----------

async function query(path, body, key, fetcher) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetcher(API + path, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (res.ok) return (await res.json()).data;
    if (attempt < 3 && (res.status === 429 || res.status >= 500)) { await new Promise((r) => setTimeout(r, attempt * 2000)); continue; }
    const hint = { 401: 'the key is wrong', 403: 'the key lacks a permission, see the README', 404: 'it does not exist in this workspace' }[res.status];
    throw new Error(`Attio answered ${res.status} for ${path}${hint ? `: ${hint}` : ''}`);
  }
}

export async function readAttio(key, fetcher = fetch) {
  const entries = [];
  for (const list of LISTS) {
    const raw = [];
    for (let page; !page || page.length === PAGE;) {
      page = await query(`/lists/${list}/entries/query`, { limit: PAGE, offset: raw.length }, key, fetcher);
      raw.push(...page);
    }
    if (list === 'target_startups' && raw.length && !raw.some((e) => 'publish' in e.entry_values)) throw new Error('target_startups has no "publish" field, see the README');
    // names are in the company or person record, and only ticked entries need one
    const ticked = raw.filter((e) => isTicked(e.entry_values)), names = {};
    for (const object of new Set(ticked.map((e) => e.parent_object))) {
      const ids = [...new Set(ticked.filter((e) => e.parent_object === object).map((e) => e.parent_record_id))];
      for (let i = 0; i < ids.length; i += 100) {
        const records = await query(`/objects/${object}/records/query`, { filter: { record_id: { $in: ids.slice(i, i + 100) } }, limit: 100 }, key, fetcher);
        for (const r of records) names[r.id.record_id] = text(r.values, 'name');
      }
    }
    entries.push(...raw.map((e) => ({ list, name: names[e.parent_record_id] ?? '', created: e.created_at, values: e.entry_values })));
  }
  return entries;
}

/** Returns the new content of matches.json, or null when the last good one should stay. */
export function next(old, entries, today, log = () => {}) {
  if (!entries.length) { log('Attio returned no entries. Keeping the last feed.'); return null; }
  const { finds, picked } = toFinds(entries, today, log);
  if (picked && !finds.length && old.finds.some((f) => !expired(f, today))) throw new Error(`None of the ${picked} published entries can be shown. Keeping the last feed.`);
  log(`${finds.length} of ${picked} published entries are on the site.`);
  return JSON.stringify(finds) === JSON.stringify(old.finds) ? null : { updated: today, finds };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const key = process.env.ATTIO_API_KEY;
    if (!key) throw new Error('ATTIO_API_KEY is not set, see the README');
    const old = JSON.parse(readFileSync(FILE, 'utf8')), today = new Date().toISOString().slice(0, 10);
    const feed = next(old, await readAttio(key), today, console.log);
    if (feed) writeFileSync(FILE, `${JSON.stringify(feed, null, 2)}\n`);
    console.log(feed ? 'The feed changed.' : 'The feed did not change.');
  } catch (e) {
    console.error(`::error::${e.message}`);
    process.exitCode = 1;
  }
}
