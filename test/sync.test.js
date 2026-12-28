import test from 'node:test';
import assert from 'node:assert/strict';
import { next, readAttio, toFinds } from '../scripts/sync-attio.mjs';
import { entry, item, post, PRIVATE, select, t } from './fixtures.js';

const TODAY = '2026-12-28';
const run = (...items) => { const log = []; return { ...toFinds(items, TODAY, (m) => log.push(m)), log }; };

test('an entry becomes a find', () => {
  const { finds: [f], log } = run(item());
  assert.deepEqual(f, {
    id: 'testco', section: 'roles', kind: 'Full-time', title: 'Data engineer', firm: 'Testco', x_handle: 'testco',
    x_post_url: post('2026-12-20'), posted_at: '2026-12-20', sectors: ['Crypto', 'AI'], stage: 'Seed', roles: ['Engineering', 'Data'],
    pay: null, signal: 'The founder asked for a first data engineer.', research: 'Testco builds a test product. It has a small team.',
    people: [{ name: 'Test Person', role: 'Founder', handle: 'test_person', why: 'Posted the role' }, { name: 'Second Person', role: 'CTO', handle: 'second_p', why: 'Reviews code' }],
    skills: ['SQL', 'Onchain data'], project: 'Build a small dashboard.', angle: 'Ask how they check data quality.', profile_tip: 'Pin a dashboard.',
  });
  assert.deepEqual(log, ['Testco: left out the skill "Juggling": it is not in skills.json']);
});

test('private notes never reach the feed or the log', () => {
  const { finds, log } = run(item(), item({ public_title: [] }, { name: 'Broken' }));
  assert.equal(finds.length, 1);
  assert.ok(!JSON.stringify([finds, log]).includes(PRIVATE));
});

test('only ticked entries that were not passed on are published', () => {
  const { finds, picked, log } = run(
    item({ publish: [{ value: false }] }, { name: 'Secret one' }),
    item({ publish: [] }, { name: 'Secret two' }),
    item({ publish: undefined }, { name: 'Secret three' }),
    item({ pipeline_status: [{ status: { title: 'Passed' } }] }, { name: 'Secret four' }),
    item({}, { name: 'Shown' }),
  );
  assert.deepEqual([finds.map((f) => f.firm), picked], [['Shown'], 1]);
  assert.ok(!log.join().includes('Secret'));
});

test('invalid entries are skipped with a reason', () => {
  const why = (over) => { const { finds, log } = run(item({ public_skills: [], ...over })); assert.equal(finds.length, 0); return log.join(); };
  assert.match(why({ x_post_url: t('https://example.com/a/status/2136535800309489852') }), /not a link to an X post/);
  assert.match(why({ x_post_url: t(post('2026-11-02')) }), /does not match the date/);
  assert.match(why({ posted_at: [] }), /posted_at/);
  assert.match(why({ x_handle: t('not a handle') }), /x_handle/);
  assert.match(why({ public_signal: [] }), /signal is empty/);
  assert.match(why({ opportunity_type: select('Mystery') }), /type is not one of/);
});

test('links and types are tidied up', () => {
  const { finds: [f] } = run(item({ x_post_url: t(`${post('2026-12-20').replace('x.com', 'twitter.com')}?s=20`), opportunity_type: select('Freelance gig') }));
  assert.deepEqual([f.x_post_url, f.kind], [post('2026-12-20'), 'Contract']);
});

test('founders without a company come from founders_intros', () => {
  const { finds: [f] } = run(item({ opportunity_type: undefined }, { list: 'founders_intros', name: 'Test Person' }));
  assert.deepEqual([f.section, f.kind, f.firm], ['founders', 'Not hiring yet', 'Test Person']);
});

test('roles expire after 30 days and founders after 60', () => {
  const at = (date, type) => run(item({ posted_at: [{ value: date }], x_post_url: t(post(date)), opportunity_type: select(type) })).finds.length;
  assert.deepEqual([at('2026-11-28', 'Full-time'), at('2026-11-27', 'Full-time')], [1, 0]);
  assert.deepEqual([at('2026-10-29', 'Not hiring yet'), at('2026-10-28', 'Not hiring yet')], [1, 0]);
});

test('ids are unique and never clash with the page', () => {
  const { finds } = run(item(), item({}, { created: '2026-12-21' }), item({ x_post_url: t(post('2026-12-20', 'other')), posted_at: [{ value: '2026-12-20' }] }, { name: 'Alerts' }));
  assert.equal(new Set(finds.map((f) => f.id)).size, 3);
  assert.ok(finds.some((f) => f.id === 'testco') && !finds.some((f) => f.id === 'alerts'));
});

test('the last good feed stays when Attio has nothing or everything is broken', () => {
  const old = { updated: '2026-12-27', finds: run(item()).finds };
  assert.equal(next(old, [], TODAY), null);
  assert.throws(() => next(old, [item({ public_title: [] })], TODAY), /Keeping the last feed/);
  assert.equal(next(old, [item()], TODAY), null, 'no change, no commit');
  assert.deepEqual(next(old, [item({ publish: [] })], TODAY), { updated: TODAY, finds: [] }, 'unticking removes a find');
});

test('Attio is read page by page, and names only for ticked entries', async () => {
  const calls = [];
  const raw = (id, values) => ({ parent_object: 'companies', parent_record_id: id, created_at: '2026-12-20', entry_values: values });
  const many = Array.from({ length: 501 }, (_, i) => raw(`r${i}`, entry(i ? { publish: [] } : {})));
  const fake = async (url, { body, headers }) => {
    const b = JSON.parse(body); calls.push(url);
    assert.equal(headers.Authorization, 'Bearer key');
    const data = url.includes('target_startups') ? many.slice(b.offset, b.offset + b.limit)
      : url.includes('founders_intros') ? []
      : b.filter.record_id.$in.map((id) => ({ id: { record_id: id }, values: { name: t(`Name ${id}`) } }));
    return { ok: true, json: async () => ({ data }) };
  };
  const entries = await readAttio('key', fake);
  assert.equal(entries.length, 501);
  assert.deepEqual([entries[0].name, entries[1].name], ['Name r0', '']);
  assert.equal(calls.length, 4);
  await assert.rejects(readAttio('key', async () => ({ ok: false, status: 401 })), /401.*key is wrong/);
});
