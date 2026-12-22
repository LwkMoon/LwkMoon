// Draws every card in four versions (dark, light, and phone sizes) and writes README.md.
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { THEMES, esc } from './lib.mjs';
import { footer, hero, link, log, project, releases, stack, stats, year } from './cards.mjs';

const at = (p) => new URL(p, import.meta.url);
const cfg = JSON.parse(readFileSync(at('config.json'), 'utf8'));
if (!existsSync(at('data/github.json'))) {
  console.error('No numbers yet. Run fetch.mjs with GITHUB_TOKEN set first.');
  process.exit(1);
}
const data = JSON.parse(readFileSync(at('data/github.json'), 'utf8'));

// The moon as seen this evening. MOON_DATE=2027-01-07 previews another night.
const today = process.env.MOON_DATE ?? new Date().toISOString().slice(0, 10);
const now = new Date(`${today}T18:00:00Z`);

const repoUrl = (r) => `https://github.com/${cfg.login}/${r}`;
const cards = {
  hero: { draw: hero(cfg, now), width: '100%' },
  log: { draw: log(cfg), width: '100%' },
  ...Object.fromEntries(cfg.projects.map((p, i) => [`project-${p.repo.toLowerCase()}`, { draw: project(p, i, data), width: '50%', url: repoUrl(p.repo) }])),
  ...(data.releases?.length ? { releases: { draw: releases(data.releases), width: '100%', url: data.releases[0].url } } : {}),
  year: { draw: year(data), width: '100%' },
  stats: { draw: stats(data), width: '100%' },
  stack: { draw: stack(cfg), width: '100%' },
  ...Object.fromEntries(cfg.links.map((l, i) => [`link-${l.id}`, { draw: link(l, i, cfg.links.length), width: `${100 / cfg.links.length}%`, url: l.url }])),
  footer: { draw: footer(cfg, now), width: '100%' },
};

mkdirSync(at('cards/'), { recursive: true });
const written = new Set();
const tag = {};
for (const [name, c] of Object.entries(cards)) {
  let alt = '';
  for (const theme of ['dark', 'light']) for (const phone of [false, true]) {
    const svg = c.draw(THEMES[theme], phone);
    const file = `${name}${phone ? '-phone' : ''}-${theme}.svg`;
    alt = svg.match(/<title>(.*?)<\/title>/s)[1];
    writeFileSync(at(`cards/${file}`), svg);
    written.add(file);
  }
  const src = `profile/cards/${name}`;
  // The phone rules leave out the space after the colon on purpose. When a visitor picks a theme by hand,
  // GitHub overwrites every rule written "prefers-color-scheme: dark", which would show phone cards on desktop.
  const picture = `<picture><source media="(max-width:600px) and (prefers-color-scheme:dark)" srcset="${src}-phone-dark.svg"><source media="(max-width:600px)" srcset="${src}-phone-light.svg"><source media="(prefers-color-scheme: dark)" srcset="${src}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="${src}-light.svg"><img src="${src}-dark.svg" width="${c.width}" alt="${alt}"></picture>`;
  tag[name] = c.url ? `<a href="${esc(c.url)}">${picture}</a>` : picture;
}
for (const f of readdirSync(at('cards/'))) if (f.endsWith('.svg') && !written.has(f)) unlinkSync(at(`cards/${f}`));

const names = Object.keys(cards);
const row = (list) => `<p align="center">\n${list.map((n) => tag[n]).join('')}\n</p>`;
const projects = names.filter((n) => n.startsWith('project-'));
const pairs = [];
for (let i = 0; i < projects.length; i += 2) pairs.push(row(projects.slice(i, i + 2)));

const readme = `<!-- Drawn by profile/render.mjs. Edit profile/config.json, not this file. -->

${row(['hero'])}

${row(['log'])}

${pairs.join('\n\n')}
${tag.releases ? `\n${row(['releases'])}\n` : ''}
${row(['year'])}

${row(['stats'])}

${row(['stack'])}

Play this profile in your terminal, moon included:

\`\`\`bash
npx lwkmoon
\`\`\`

<details>
<summary>More builds, and this page as plain text</summary>

<br>

**${cfg.login}** · ${cfg.role} · ${cfg.place}

**Featured**

${cfg.projects.map((p) => `- [${p.repo}](${repoUrl(p.repo)}): ${p.text} (${p.lang})`).join('\n')}

**More**

${cfg.more.map((p) => `- [${p.name}](${p.url}): ${p.text}`).join('\n')}

**Stack**

${cfg.stack.map((s) => s[1]).join(', ')}

**Find me**

${cfg.links.map((l) => `[${l.label}](${l.url})`).join(' · ')}

</details>

${row(names.filter((n) => n.startsWith('link-')))}

${row(['footer'])}
`;
writeFileSync(at('../README.md'), readme);

// Local preview, never committed.
const shown = (theme, phone) => readme
  .slice(readme.indexOf('<p align'))
  .replace(/<source[^>]*>/g, '')
  .replace(/src="profile\/cards\/([a-z-]+)-dark\.svg"/g, `src="cards/$1${phone ? '-phone' : ''}-${theme}.svg"`)
  .replace(/```bash\n(.*?)\n```/s, '<pre>$1</pre>')
  .replace(/<details>.*?<\/details>/s, '');
const frame = (theme, phone) => `<section class="${theme}" id="${phone ? 'phone' : 'desktop'}-${theme}" style="width:${phone ? 358 : 846}px">${shown(theme, phone)}</section>`;
writeFileSync(at('preview.html'), `<!doctype html><meta charset="utf-8"><title>Profile preview</title><style>
body{margin:0;display:flex;gap:32px;align-items:flex-start;padding:24px;background:#777;width:max-content;font:16px/1.5 system-ui}
section{padding:24px 16px;border-radius:12px}section p{margin:0 0 16px}img{max-width:100%;vertical-align:middle}
.dark{background:#0d1117;color:#f0f6fc}.light{background:#fff;color:#1f2328}pre{padding:16px;border-radius:6px;background:#8883}</style>
${frame('dark', false)}${frame('light', false)}${frame('dark', true)}${frame('light', true)}`);

console.log(`Drew ${written.size} files for ${today}.`);
