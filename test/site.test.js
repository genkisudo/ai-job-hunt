import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { covered, NO_FILTER, postTime, problems, rank, ROLES } from '../src/lib/feed.js';
import * as config from '../src/config.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const feed = load('matches'), skills = load('skills'), training = load('training'), weekly = load('weekly');

test('every find in matches.json can be shown', () => {
  const names = Object.values(skills).flat();
  for (const f of feed.finds) assert.deepEqual(problems(f, names), [], f.id);
  assert.equal(new Set(feed.finds.map((f) => f.id)).size, feed.finds.length);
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

test('links in config.js are empty or https, and match a platform', () => {
  assert.deepEqual(Object.keys(config.referrals).sort(), training.map((p) => p.id).sort());
  for (const url of [config.telegramUrl, config.emailFormUrl, ...Object.values(config.referrals)]) assert.match(url, /^$|^https:\/\/./);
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
