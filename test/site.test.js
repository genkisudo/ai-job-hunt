import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { covered, NO_FILTER, postTime, problems, rank, ROLES } from '../src/lib/feed.js';
import { fromExport, loadFeed } from '../src/lib/finds.js';
import * as config from '../src/config.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const cardsNamed = (finds, company) => finds.some((f) => f.company === company);
const feed = load('matches'), exported = load('finds'), skills = load('skills'), training = load('training'), weekly = load('weekly');

test('every find in matches.json can be shown', () => {
  const names = Object.values(skills).flat();
  for (const f of feed.finds) assert.deepEqual(problems(f, names), [], f.id);
  assert.equal(new Set(feed.finds.map((f) => f.id)).size, feed.finds.length);
});

test('finds.json has the real open roles and founders, with no guessed pay or stage', () => {
  assert.equal(exported.open_roles.length, 8);
  assert.equal(exported.founders.length, 8);
  assert.equal(exported.updated, '2027-01-01');
  const cards = fromExport(exported).finds;
  assert.equal(cards.length, 16);
  assert.equal(new Set(cards.map((f) => f.id)).size, 16);
  for (const row of exported.open_roles) {
    for (const key of ['company', 'role', 'sector', 'work', 'location', 'link', 'signal', 'project', 'topic', 'found']) assert.ok(row[key], `${row.company} ${key}`);
    assert.ok(Array.isArray(row.skills) && row.skills.length, row.company);
    assert.equal(row.pay, undefined);
    assert.equal(row.stage, undefined);
  }
  for (const row of exported.founders) {
    for (const key of ['company', 'sector', 'signal', 'project', 'topic', 'found']) assert.ok(row[key], `${row.company} ${key}`);
    assert.ok(row.x_post || row.handle, `${row.company} needs a source or handle`);
    assert.equal(row.pay, undefined);
    assert.equal(row.stage, undefined);
  }
  const dune = cards.find((f) => f.id === 'dune');
  assert.equal(dune.company, 'Dune');
  assert.equal(dune.topic, 'What do bank and fund customers ask Dune for first?');
  assert.equal(dune.link, exported.open_roles[0].link);
  const lyd = cards.find((f) => f.company === 'Lyd Markets');
  assert.equal(lyd.handle, '');
  assert.match(lyd.x_post, /^https:\/\/dealroom\.co\//);
});

test('an empty matches.json falls back to finds.json, and a later sync can replace it', () => {
  const fallback = loadFeed({ updated: null, finds: [] }, exported);
  assert.equal(fallback.finds.length, 16);
  assert.ok(cardsNamed(fallback.finds, 'Agency') && cardsNamed(fallback.finds, 'Supertake') && cardsNamed(fallback.finds, 'Concept') && cardsNamed(fallback.finds, 'Commtrac'));
  const synced = loadFeed({ updated: '2027-01-02', finds: [{ id: 'tickreef', section: 'founders', kind: 'Not hiring yet', title: 'A find', firm: 'TickReef', x_handle: 'TickReef', posted_at: '2027-01-02', sectors: ['Crypto'], roles: ['Data'], skills: ['SQL'], signal: 'Launched.', people: [] }] }, exported);
  assert.deepEqual(synced.finds.map((f) => f.id), ['tickreef']);
});

test('skills are grouped by role and listed once', () => {
  assert.deepEqual(Object.keys(skills), ROLES);
  const names = Object.values(skills).flat();
  assert.equal(new Set(names).size, names.length);
});

test('weekly.json is empty or has the three parts', () => {
  if (!Object.keys(weekly).length) return;
  for (const key of ['learn', 'meet', 'project']) {
    assert.ok(weekly[key]?.text, key);
    if (weekly[key].url) assert.match(weekly[key].url, /^https:\/\//);
  }
});

test('the job-search-loop skill is in the repo and in the public folder', () => {
  const repo = readFileSync(new URL('../skills/job-search-loop/SKILL.md', import.meta.url), 'utf8');
  const served = readFileSync(new URL('../public/skills/job-search-loop/SKILL.md', import.meta.url), 'utf8');
  assert.equal(served, repo);
  assert.match(repo, /^---\nname: job-search-loop\n/);
  assert.match(repo, /Never apply for jobs/);
  assert.match(repo, /Step 4b/);
  assert.match(repo, /Scout founders who just left top companies/);
  assert.match(repo, /short tailored video/);
});

test('links in config.js are empty or https, and match a platform', () => {
  assert.deepEqual(Object.keys(config.referrals).sort(), training.map((p) => p.id).sort());
  for (const url of [config.telegramUrl, config.emailFormUrl, config.pilotFormUrl, config.ownerXUrl, config.pilotHref, ...Object.values(config.referrals)]) assert.match(url, /^$|^https:\/\/./);
  assert.equal(config.ownerXUrl, 'https://x.com/genki_sudo132');
  assert.equal(config.pilotHref, config.pilotFormUrl || config.ownerXUrl);
});

test('ranking: newest first, then by the filter', () => {
  const find = (id, posted_at, over) => ({ id, posted_at, kind: 'Full-time', roles: ['Data'], sectors: ['Crypto'], skills: ['SQL', 'Python'], ...over });
  const finds = [find('old', '2026-12-01'), find('new', '2026-12-20'), find('ops', '2026-12-10', { roles: ['Ops'] }), find('unknown', '2026-12-15', { roles: [] }), find('sql', '2026-12-05', { skills: ['SQL'] })];
  const ids = (filter) => rank(finds, { ...NO_FILTER, ...filter }).map((f) => f.id);
  assert.deepEqual(ids({}), ['new', 'unknown', 'ops', 'sql', 'old']);
  assert.deepEqual(ids({ roles: ['Data'] }), ['new', 'sql', 'old', 'unknown'], 'other roles go, unknown roles sink');
  assert.deepEqual(ids({ roles: ['Data'], skills: ['SQL'] }), ['sql', 'new', 'old', 'unknown']);
  assert.equal(covered(finds[0], ['SQL', 'Rust']), 1);
});

test('the time of a post is read from its link', () => {
  assert.equal(new Date(postTime('https://x.com/jack/status/1000000000000000000')).toJSON().slice(0, 10), '2018-05-25');
});
