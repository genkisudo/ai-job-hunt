# Fairlead

[genkisudo.github.io/ai-job-hunt](https://genkisudo.github.io/ai-job-hunt/) helps data, ops and analyst people get in early at crypto, prediction-market, fintech and AI startups, before a role is posted. The main feed is founders and early-stage startups. Open roles are a small secondary list.

**For visitors** it is a free, open page. No account, no key, no Attio. Filters and saved finds stay in the visitor's browser. The main call to action is a free 1:1 pilot call.

**For the owner** it is the public side of a research bot:

```
X posts and public job pages -> HR bot (a Grok bot) -> your Attio -> daily sync -> this site -> everyone
```

Until the Attio sync has published finds, the site reads `src/data/finds.json`. When `src/data/matches.json` has finds, those take over, so a later sync can overwrite the feed without a site rewrite.

## The feed file

`src/data/finds.json` is the public export of the tracker. It holds only public information.

```json
{
  "updated": "2027-01-01",
  "open_roles": [{ "company": "", "role": "", "sector": "", "work": "", "location": "", "link": "", "x_post": "", "people": [{ "handle": "", "why": "" }], "signal": "", "project": "", "topic": "", "skills": [], "found": "" }],
  "founders": [{ "company": "", "founder": "", "handle": "", "background": "", "sector": "", "x_post": "", "signal": "", "project": "", "topic": "", "found": "" }]
}
```

Leave a field empty when you do not know. Do not add pay or stage unless a public source states it. `topic` is one conversation subject, labelled "Ask them about" on the page. It is never a drafted message.

Founder finds are the main feed. Open roles stay in the file so that list can still be filled, and they appear lower on the page as compact rows. A section with no finds is hidden. The page shows the `updated` date.

## Agent skill

The reusable job-search loop lives at `skills/job-search-loop/SKILL.md`. The site also serves a copy at `/skills/job-search-loop/SKILL.md` (under the GitHub Pages base path). Any agent can run it. It never applies for jobs.

## Pilot form

Set `pilotFormUrl` in `src/config.js` to the short application form (X handle, role, top 2–3 skills, job/contract/gig). While it is empty, **Apply for a free pilot call** opens `https://x.com/genki_sudo132`.

## Run your own copy

You need a GitHub account, an [Attio](https://attio.com) workspace and a bot that can write to it.

1. **Copy the repository.** Fork it, or use **Use this template** if the button is there. Keep it public for free GitHub Pages. In a fork, open **Actions** and enable workflows.
2. **Turn on the site.** **Settings → Pages → Source → GitHub Actions**, then **Actions → Site → Run workflow**. The address appears in the run.
3. **Set up Attio** (next section).
4. **Tell your bot** what to write (the section after it).
5. **Make it yours.** Change the links in `src/config.js`, above all `pilotFormUrl` and `contactUrl`, and the texts in `src/pages/`.

No Attio? Edit `src/data/finds.json` by hand and leave `src/data/matches.json` as `{ "updated": null, "finds": [] }`. Do not set the key then, because a sync would replace the published feed.

## Connect Attio

### 1. Lists and fields

Two lists, with exactly these API slugs: `target_startups` (companies) and `founders_intros` (people, for founders without a company yet). Add these fields to `target_startups`, and to `founders_intros` if you publish founders from it. The slug matters, the display name does not.

| Slug | Type | What goes in |
| --- | --- | --- |
| `publish` | Checkbox | Ticked means public. Everything else stays private |
| `x_post_url` | Text | Link to the X post |
| `x_handle` | Text | The startup's or person's handle |
| `posted_at` | Date | Date of the post. It must match the post |
| `public_title` | Text | The role, or what the founder is building |
| `public_signal` | Text | One line: what happened |
| `public_research` | Text | 2 or 3 sentences about the company |
| `public_people` | Text | One person per line: `Name \| Role \| handle \| why` |
| `public_skills` | Text | Names from `src/data/skills.json`, with commas |
| `public_project` | Text | A project that takes about 2 hours |
| `public_angle` | Text | One topic to ask about |
| `public_profile_tip` | Text | One tip for the visitor's X profile |
| `public_pay` | Text | Optional. Only when the post names the pay |

The site also reads these fields if they exist:

| Slug | Used for |
| --- | --- |
| `opportunity_type` | Full-time, Contract, Part-time or Not hiring yet. Required in `target_startups` |
| `pipeline_status` | `Passed` keeps an entry off the site |
| `sector`, `target_roles` | The filters |
| `funding_stage` | Shown as the stage |

The company or person name comes from the Attio record. **Nothing else is copied**: notes, `fit_score`, intro paths and outreach stay in Attio.

### 2. The key

1. In Attio, open the workspace settings, then the developer or API section, and create an access token.
2. Give it **read** access only: records, object configuration, list entries and list configuration.
3. In GitHub: **Settings → Secrets and variables → Actions → New repository secret**. Name: `ATTIO_API_KEY`. Value: the token.

Never paste the key into a file, an issue or the bot's public description.

### 3. The first sync

**Actions → Sync finds → Run workflow.** The log says how many entries are on the site and why any were skipped. After that it runs daily at 11:00 Madrid time. Change `cron` and `timezone` in `.github/workflows/sync.yml` for another time.

On your computer: `ATTIO_API_KEY=... node scripts/sync-attio.mjs`

What the sync does:

- skips an entry whose link is not an X post, whose date does not match the post, or that lacks a title, signal, handle or type
- leaves out skills that are not in `skills.json` and people without a valid handle
- drops open roles 30 days after the post and founders after 60
- keeps the last good feed when Attio fails or returns nothing
- commits `src/data/matches.json` and publishes the site only when something changed

The log and `matches.json` are public. Neither mentions entries that are not ticked. Unticking an entry removes it from the site at the next sync, but it stays in the git history.

## What to tell the bot

Add this to your bot's instructions:

```
When you save a find to Attio, also fill its public fields. They are shown to everyone, so:
- Use only what is in public X posts and public pages. Never copy private notes into a public field.
- x_post_url must be the exact link of a real post you opened. posted_at is the date of that post.
- Leave a field empty when you do not know. Never guess pay, stage or location.
- public_signal: one line. public_research: 2 or 3 sentences.
- public_people: one person per line as Name | Role | handle | why they matter.
- public_skills: only names from this list, with commas: <paste the names from src/data/skills.json>
- public_project: something a person can finish in about 2 hours.
- public_angle: one topic to ask about. No message text, and never suggest a pitch in the first message.
- opportunity_type: Full-time, Contract, Part-time or Not hiring yet.
- Leave publish unticked. I check each find and tick it myself.
```

The last line is a choice. If the bot ticks `publish` itself, whatever it writes goes public without anyone reading it first.

## Other content

| What | File |
| --- | --- |
| Pilot form, Telegram, email and referral links, contact link | `src/config.js` |
| Public finds export | `src/data/finds.json` |
| Attio sync output, used when it has finds | `src/data/matches.json` |
| Weekly section: learn, meet, build. Hidden while the file is `{}` | `src/data/weekly.json` |
| Skills in the filter | `src/data/skills.json` |
| AI training platforms | `src/data/training.json` |
| Questions | `src/data/faq.json` |
| Other texts | `src/pages/`, `src/components/` |
| Colors, sizes, components | `src/styles/global.css` |

`weekly.json` looks like this. `url` is optional:

```json
{
  "learn": { "text": "...", "url": "https://..." },
  "meet": { "text": "..." },
  "project": { "text": "..." }
}
```

An empty link in `src/config.js` switches its button off, or for a training platform opens the ordinary site without a referral label. Alerts are one digest for everyone; the site only collects sign-ups, and sending the digest is up to your bot or email service. Link to a card as `/#<id>`, with the `id` from the find (`dune`, `token-terminal`, and so on).

## On your computer

Node 22.12 or newer.

```
npm ci
npm run dev
```

`npm test` checks the data, the sync and the ranking. `npm run build` writes `dist` and fails on a broken link. The Site workflow runs both on every pull request and publishes `main`.
