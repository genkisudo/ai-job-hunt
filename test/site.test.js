import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findSkills, firmFacts, score } from '../src/lib/match.js';
import { clean, day, rows, sorted } from '../src/lib/tracker.js';
import { readView, writeView } from '../src/lib/view.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const firms = load('firms'), skills = load('skills'), apps = load('tracker-sample');
const have = findSkills(load('sample-resume').text, skills);
const facts = (slug) => { const { best, roles, top } = firmFacts(firms.find((f) => f.slug === slug), have); return [best, roles, top]; };

test('firm cards show the figures from the design', () => {
  assert.deepEqual(facts('halden-pay'), ['91 / 100', '2 of 14', '$150,000']);
  assert.deepEqual(facts('orrin-health'), ['81 / 100', '1 of 9', '$135,000']);
  assert.deepEqual(facts('tessaly'), ['None yet', '0 of 6', 'Not listed']);
});

test('firms.json is complete', () => {
  assert.equal(new Set(firms.map((f) => f.slug)).size, firms.length);
  for (const f of firms) {
    assert.match(f.slug, /^[a-z0-9-]+$/);
    assert.ok(f.roles.length, f.name);
    assert.equal(new Set(f.roles.map((r) => r.id)).size, f.roles.length, `${f.name}: role ids repeat`);
    for (const r of f.roles) {
      assert.ok(r.top === null || r.top > 0, `${f.name}, ${r.title}: top`);
      assert.ok(Object.keys(r.skills).length, `${f.name}, ${r.title}: no skills`);
      for (const [s, w] of Object.entries(r.skills)) assert.ok(skills[s] && [1, 2, 3].includes(w), `${f.name}, ${r.title}: ${s}`);
    }
  }
});

test('skills are found as whole words, in any spelling', () => {
  const find = (t) => findSkills(t, skills);
  assert.deepEqual(find('JavaScript'), ['JavaScript']);
  assert.deepEqual(find('NODE.JS, A/B\n testing'), ['A/B testing', 'Node.js']);
  assert.deepEqual(find('Machine-learning and Design-Systems'), ['Design systems', 'Machine learning']);
  assert.deepEqual(find('capital reactor postgraduate'), []);
});

test('scores run from 0 to 100', () => {
  const role = { skills: { Figma: 3, SQL: 1 } };
  assert.deepEqual([score(role, []), score(role, ['Figma']), score(role, ['Figma', 'SQL'])], [0, 75, 100]);
});

test('tracker: order, dates and safe text', () => {
  assert.deepEqual(sorted(apps).map((a) => a.firm), ['Quillmark', 'Orrin Health', 'Halden Pay', 'Castellan']);
  assert.deepEqual([day('2026-03-06'), day('')], ['Mar 6', 'Not set']);
  const html = rows([{ ...apps[0], role: '<img src=x onerror=alert(1)>', next: '"&' }]);
  assert.ok(!html.includes('<img') && html.includes('&#60;img'));
  assert.deepEqual(clean([null, { id: 1, role: 'a', firm: 'b', stage: 'constructor' }]), []);
  assert.deepEqual(clean('x'), []);
});

test('a view survives the address', () => {
  const offer = { flags: ['fits', 'pay'], sorts: ['match', 'pay'] };
  const v = { flags: ['fits', 'pay'], sort: 'pay', q: 'ux designer' };
  assert.deepEqual(readView(writeView('?ref=x', v, offer), offer), v);
  assert.equal(writeView('?ref=x', { flags: [], sort: 'match', q: '' }, offer), '?ref=x');
  assert.deepEqual(readView('?filter=nope&sort=nope', offer), { flags: [], sort: 'match', q: '' });
});
