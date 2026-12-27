# Fairlead

A job hunt site: upload a résumé, see a match score for every role, keep track of applications. Astro, static, no server. Built like [onchainprops](https://github.com/genkisudo/onchainprops): data files drive the pages.

**All firms, roles and pay in `src/data` are fictional samples.** Replace them before a real launch.

## On your computer

Node 22.12 or newer.

```
npm ci
npm run dev
```

`npm test` checks the data and the scoring. `npm run build` writes `dist` and fails on a broken link.

## Everyday changes

| What | File |
| --- | --- |
| Firms, roles, pay, skill weights | `src/data/firms.json` |
| Skills and the words that count as each one | `src/data/skills.json` |
| Sample résumé behind the default scores | `src/data/sample-resume.json` |
| Sample tracker rows | `src/data/tracker-sample.json` |
| Questions on the homepage | `src/data/faq.json` |
| Other texts | `src/pages/` |
| Colors, sizes, components | `src/styles/global.css` |

A new firm in `firms.json` gets its card, its page `/firms/<slug>/` and its roles on `/matching/`. `top: null` shows as "Not listed".

## How a score works

Every role gives its skills a weight from 1 to 3. The score is the share of that weight the résumé covers, out of 100. From 70 (`FIT` in `src/lib/match.js`) the role counts as a fit. Skills are found by looking for the words in `skills.json`; no AI model is involved.

The résumé is read in the browser. Skills, tracker and watched firms are kept in `localStorage`.

## Links to a filtered list

The lists keep their filters in the address: `/matching/?filter=fits,remote&sort=pay&q=designer`.

## Publishing

`.github/workflows/site.yml` tests and builds each pull request. To publish `main` on GitHub Pages: **Settings → Pages → Source → GitHub Actions**, then run the **Site** workflow. The address prefix is picked up by itself.
