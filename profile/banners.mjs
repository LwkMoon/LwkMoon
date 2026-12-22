// Draws a matching banner and share image for each project in config.json.
// Usage: node profile/banners.mjs <output folder>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { THEMES, card, px, rng, text, wrap } from './lib.mjs';
import { GLYPHS, nameCss } from './cards.mjs';
import { SCENE_CSS, scene } from './scenes.mjs';

const out = process.argv[2];
if (!out) { console.error('Say where to put them: node profile/banners.mjs <folder>'); process.exit(1); }
const cfg = JSON.parse(readFileSync(new URL('config.json', import.meta.url), 'utf8'));

// The name in 5 by 7 letters, on a grid of dim squares. `skip` marks squares something else will draw.
function lettering(t, name, { cols, rows, x0, y0, pitch, ox, oy, skip = () => false }) {
  const lit = new Map();
  [...name].forEach((ch, i) => GLYPHS[ch].split(' ').forEach((row, y) => [...row].forEach((b, x) => {
    if (b !== '1') return;
    const cx = x0 + i * 6 + x;
    if (!lit.has(cx)) lit.set(cx, []);
    lit.get(cx).push([cx, y0 + y]);
  })));
  const rand = rng(name);
  const base = [[], []];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const v = rand();
    const nearName = x >= x0 - 1 && x < x0 + name.length * 6 && y >= y0 - 1 && y <= y0 + 7;
    if (!skip(x, y)) base[v > 0.9 && !nearName ? 1 : 0].push([x, y]);
  }
  let svg = px(base[0], pitch, t.sq[0], { ox, oy }) + px(base[1], pitch, t.sq[1], { ox, oy });
  for (const [x, cells] of lit) svg += px(cells, pitch, t.accent, { ox, oy, cls: 'n', delay: 0.3 + (x - x0) * 0.03 });
  return svg;
}

const COLS = 110;
function banner(p, t, phone) {
  const name = p.repo.toUpperCase();
  const tags = [p.lang, ...p.tags].join(' · ');
  const title = `${p.repo}: ${p.text}`;
  const css = SCENE_CSS + nameCss(t);
  if (phone) {
    const [w, pad] = [720, 36];
    const np = (w - pad * 2) / 68;
    const sp = (w - pad * 2) / 36;
    const sy = pad + np * 11 + 20;
    let body = lettering(t, name, { cols: 68, rows: 11, x0: 1, y0: 2, pitch: np, ox: pad, oy: pad });
    body += scene(p.scene, t, { x: pad, y: sy, pitch: sp });
    let y = sy + sp * 10 + 48;
    for (const line of wrap(p.text, 40)) { body += text(pad, y, line, { size: 27, fill: t.text }); y += 38; }
    body += text(pad, y + 8, tags, { size: 25, fill: t.accent });
    return card({ w, h: Math.round(y + 40), t, title, body, css });
  }
  const [w, pad] = [1280, 32];
  const pitch = (w - pad * 2) / COLS;
  const [sx, sy] = [COLS - 38, 2];
  const inScene = (x, y) => x >= sx && x < sx + 36 && y >= sy && y < sy + 10;
  let body = lettering(t, name, { cols: COLS, rows: 14, x0: 2, y0: 3, pitch, ox: pad, oy: pad, skip: inScene });
  body += scene(p.scene, t, { x: pad + sx * pitch, y: pad + sy * pitch, pitch });
  const y = pad + pitch * 14 + 46;
  body += text(pad, y, p.text, { size: 24, fill: t.text });
  body += text(pad, y + 40, tags, { size: 22, fill: t.accent }) + text(w - pad, y + 40, `by ${cfg.login}`, { size: 22, fill: t.sub, anchor: 'end' });
  return card({ w, h: Math.round(y + 40 + 32), t, title, body, css });
}

// 1280 by 640, the size GitHub asks for. Screenshot this one to PNG.
function share(p, t) {
  const [w, h, pad] = [1280, 640, 48];
  const sp = (w - pad * 2) / 36;
  let body = lettering(t, p.repo.toUpperCase(), { cols: 79, rows: 9, x0: 0, y0: 1, pitch: (w - pad * 2) / 79, ox: pad, oy: 36 });
  body += text(pad, 236, p.short, { size: 40, fill: t.text, bold: true });
  body += text(w - pad, 236, p.lang, { size: 32, fill: t.accent, anchor: 'end' });
  body += scene(p.scene, t, { x: pad, y: 274, pitch: sp });
  return card({ w, h, t, title: p.repo, body, css: SCENE_CSS + nameCss(t), radius: 0 });
}

for (const p of cfg.projects) {
  const dir = join(out, p.repo);
  mkdirSync(dir, { recursive: true });
  for (const theme of ['dark', 'light']) {
    writeFileSync(join(dir, `banner-${theme}.svg`), banner(p, THEMES[theme], false));
    writeFileSync(join(dir, `banner-phone-${theme}.svg`), banner(p, THEMES[theme], true));
  }
  writeFileSync(join(dir, 'share.svg'), share(p, THEMES.dark));
}
console.log(`Drew banners for ${cfg.projects.length} projects in ${out}`);
