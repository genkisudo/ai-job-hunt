// Attio answers in the shape of its API. Companies and people here exist only in the tests.
const t = (value) => [{ attribute_type: 'text', value }];
const select = (...titles) => titles.map((title) => ({ attribute_type: 'select', option: { title } }));
/** A post number whose built-in time is noon on that day. */
export const post = (date, by = 'testco') => `https://x.com/${by}/status/${(BigInt(Date.parse(`${date}T12:00:00Z`)) - 1288834974657n) << 22n}`;

export const PRIVATE = 'PRIVATE-NOTE';
export function entry(over = {}) {
  return {
    publish: [{ attribute_type: 'checkbox', value: true }],
    pipeline_status: [{ attribute_type: 'status', status: { title: 'Researching' } }],
    sector: select('Crypto', 'AI'),
    funding_stage: select('Seed'),
    opportunity_type: select('Full-time'),
    target_roles: select('Data Engineer'),
    x_post_url: t(post('2026-12-20')),
    x_handle: t('@testco'),
    posted_at: [{ attribute_type: 'date', value: '2026-12-20' }],
    public_title: t('Data engineer'),
    public_signal: t('The founder asked for a first data engineer.'),
    public_research: t('Testco builds a test product. It has a small team.'),
    public_people: t('Test Person | Founder | @test_person | Posted the role\nSecond Person | CTO | https://x.com/second_p | Reviews code'),
    public_skills: t('sql, Onchain data, Juggling'),
    public_project: t('Build a small dashboard.'),
    public_angle: t('Ask how they check data quality.'),
    public_profile_tip: t('Pin a dashboard.'),
    // private
    fit_score: t(PRIVATE),
    fit_notes: t(PRIVATE), long_tail_skills: t(PRIVATE), proof_of_work_wedge: t(PRIVATE), signal_source: t(PRIVATE), intro_status: t(PRIVATE),
    former_company: t(PRIVATE), departure_signal: t(PRIVATE), intro_path: t(PRIVATE), outreach_status: t(PRIVATE), intro_notes: t(PRIVATE), person_role: t(PRIVATE),
    ...over,
  };
}
export const item = (over, more = {}) => ({ list: 'target_startups', name: 'Testco', created: '2026-12-20', values: entry(over), ...more });
export { t, select };
