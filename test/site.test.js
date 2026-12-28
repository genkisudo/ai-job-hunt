import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { best, findSkills, KINDS, score, split } from '../src/lib/match.js';
import * as config from '../src/config.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const matches = load('matches'), skills = load('skills'), training = load('training');
const have = findSkills(load('sample-resume').text, skills);

test('the sample résumé gives the scores from the design', () => {
  const of = (id) => score(matches.find((m) => m.id === id), have);
  assert.equal(of('halden-pay-product-designer'), 91);
  assert.equal(of('orrin-health-senior-ux-designer'), 81);
  assert.equal(best(matches, have)[0].id, 'halden-pay-product-designer');
});

test('every match has a full brief', () => {
  assert.equal(new Set(matches.map((m) => m.id)).size, matches.length);
  assert.deepEqual(new Set(matches.map((m) => m.kind)), new Set(KINDS));
  for (const m of matches) {
    assert.match(m.id, /^[a-z0-9-]+$/);
    for (const key of ['title', 'firm', 'about', 'pay', 'signal', 'research', 'project', 'profile', 'network']) assert.ok(m[key], `${m.id}: ${key}`);
    assert.ok(m.people.length && m.people.every(([who, why]) => who && why), `${m.id}: people`);
    assert.ok(Object.keys(m.skills).length, `${m.id}: skills`);
    for (const [s, w] of Object.entries(m.skills)) assert.ok(skills[s] && [1, 2, 3].includes(w), `${m.id}: ${s}`);
  }
});

test('links in config.js are empty or https, and match a platform', () => {
  assert.deepEqual(Object.keys(config.referrals).sort(), training.map((p) => p.id).sort());
  for (const url of [config.telegramUrl, config.emailFormUrl, ...Object.values(config.referrals)]) assert.match(url, /^$|^https:\/\/./);
});

test('skills are found as whole words, in any spelling', () => {
  const find = (t) => findSkills(t, skills);
  assert.deepEqual(find('JavaScript'), ['JavaScript']);
  assert.deepEqual(find('NODE.JS, A/B\n testing'), ['A/B testing', 'Node.js']);
  assert.deepEqual(find('Machine-learning and Design-Systems'), ['Design systems', 'Machine learning']);
  assert.deepEqual(find('capital reactor postgraduate'), []);
});

test('scores run from 0 to 100', () => {
  const m = { skills: { SQL: 1, Figma: 3 } };
  assert.deepEqual([score(m, []), score(m, ['Figma']), score(m, ['Figma', 'SQL'])], [0, 75, 100]);
  assert.deepEqual(split(m, ['SQL']), { got: ['SQL'], miss: ['Figma'] });
});
