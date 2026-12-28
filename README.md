# Fairlead

A one-page site: startup work found on X, matched to the visitor's skills. Each match has company research, people to connect with, a small project idea and advice for X. Astro, static, no server.

**The matches are fictional samples.** Nothing reads X or sends alerts yet: that needs a backend, which would write `src/data/matches.json` and send the alerts.

## On your computer

Node 22.12 or newer.

```
npm ci
npm run dev
```

`npm test` checks the data and the scoring. `npm run build` writes `dist` and fails on a broken link.

## Switching things on

`src/config.js` holds the links that only you have:

- `telegramUrl`: the bot behind "Get alerts on Telegram"
- `emailFormUrl` and `emailField`: the form of your email service
- `referrals`: your referral links for AI training platforms. A platform with a link gets a "Referral link" label, and a note about fees appears.

While a value is empty, the page does not pretend: the alert button is off, and the platform button opens the ordinary site.

## Everyday changes

| What | File |
| --- | --- |
| Matches and their briefs | `src/data/matches.json` |
| AI training platforms | `src/data/training.json` |
| Skills and the words that count as each one | `src/data/skills.json` |
| Sample résumé behind the default scores | `src/data/sample-resume.json` |
| Questions | `src/data/faq.json` |
| Other texts | `src/pages/`, `src/components/` |
| Colors, sizes, components | `src/styles/global.css` |

## How a score works

Every match gives its skills a weight from 1 to 3. The score is the share of that weight the visitor covers, out of 100. From 70 (`FIT` in `src/lib/match.js`) it counts as a fit. Skills are found by looking for the words in `skills.json`; no AI model is involved.

The résumé is read in the browser. The skills found are kept in `localStorage`.

## Publishing

`.github/workflows/site.yml` tests and builds each pull request. To publish `main` on GitHub Pages: **Settings → Pages → Source → GitHub Actions**, then run the **Site** workflow. The address prefix is picked up by itself.
