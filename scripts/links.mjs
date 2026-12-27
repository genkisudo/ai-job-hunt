// Fails the build when a page links to a page, file or anchor that does not exist.
import { existsSync, globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist', base = (process.env.BASE_PATH || '/').replace(/\/$/, '');
const page = (path) => join(dist, path.endsWith('/') ? `${path}index.html` : path);
const bad = [];
for (const file of globSync(`${dist}/**/*.html`)) {
  const html = readFileSync(file, 'utf8');
  for (const [, link] of html.matchAll(/<[^>]+\s(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|data:|mailto:)/.test(link)) continue;
    const [path, hash] = link.split('#');
    if (path && !path.startsWith(`${base}/`)) { bad.push(`${file}: ${link} is outside ${base}/`); continue; }
    const target = path ? page(path.slice(base.length)) : file;
    if (!existsSync(target)) bad.push(`${file}: ${link}`);
    else if (hash && !readFileSync(target, 'utf8').includes(`id="${hash}"`)) bad.push(`${file}: no #${hash} in ${target}`);
  }
}
if (bad.length) { console.error(`Broken links:\n${bad.join('\n')}`); process.exit(1); }
console.log('Links are fine.');
