// The cards. Each takes (t, m): a theme, and whether to draw the phone layout.
import { createHash } from 'node:crypto';
import { LOOP, PORTRAIT, anim, card, icon, moonCells, moonPhase, prompt, px, r2, rng, text, wrap } from './lib.mjs';
import { SCENE_CSS, scene } from './scenes.mjs';

export const GLYPHS = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01110', H: '10001 10001 10001 11111 10001 10001 10001', I: '11111 00100 00100 00100 00100 00100 11111',
  J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
};

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const monthOf = (iso) => MONTHS[Number(iso.slice(5, 7)) - 1];
const day = (iso) => `${Number(iso.slice(8))} ${monthOf(iso)}`;

export const nameCss = (t) => `.n{animation:n ${LOOP}s ease-out infinite both}@keyframes n{0%{opacity:0;fill:${t.flash};stroke:${t.flash}}2%{opacity:1;fill:${t.flash};stroke:${t.flash}}7%,48%{opacity:1;fill:${t.accent};stroke:${t.accent}}50%{fill:${t.flash};stroke:${t.flash}}54%,94%{opacity:1;fill:${t.accent};stroke:${t.accent}}98%,100%{opacity:0;fill:${t.accent};stroke:${t.accent}}}`;

export function hero(cfg, now) {
  const phase = moonPhase(now);
  const title = `${cfg.login}, ${cfg.role}. A pixel portrait in front of tonight's moon, a ${phase.name}.`;
  return (t, m) => {
    const full = phase.name === 'full moon';
    const dark = phase.name === 'new moon';
    const [w, h] = m ? [720, 1010] : [1280, 500];
    const n = PORTRAIT.length;
    const p = (m ? 648 : 492) / n;
    const [ox, oy] = m ? [36, 26] : [6, h - n * p];
    const mx = 0.522 * n;
    const my = 0.485 * n;
    const mr = 0.405 * n;
    let body = `<circle cx="${ox + mx * p}" cy="${oy + my * p}" r="${mr * 1.5 * p}" fill="url(#g)"/>`;

    // stars
    const rand = rng('stars');
    for (let i = 0; i < (dark ? 150 : 40); i++) {
      const x = rand() * w;
      const y = rand() * (m ? 660 : h);
      const onSuit = x < ox + n * p && y > oy + 0.78 * n * p;
      const clear = !onSuit && x > 24 && x < w - 24 && y > 20 && Math.hypot(x - ox - mx * p, y - oy - my * p) > (mr + 3) * p;
      if (clear && (m || x < 500 || y < 84 || y > 440)) body += px([[0, 0]], 6, t.sq[2 + Math.floor(rand() * 2)], { ox: x, oy: y, cls: 'tw', delay: -rand() * 5 });
    }

    // on full moon nights a halo of loose squares breathes around the moon
    if (full) {
      const halo = rng('halo');
      const rings = [[], [], [], []];
      for (let y = -12; y < n; y++) for (let x = -12; x < n + 12; x++) {
        const d = Math.hypot(x - mx, y - my) / mr;
        if (d < 1.05 || d > 1.42 || PORTRAIT[y]?.[x] > '.' || (!m && ox + x * p > 500)) continue;
        if (halo() > 0.3 + (d - 1.05) * 1.9) rings[Math.min(3, Math.floor((d - 1.05) / 0.093))].push([x, y]);
      }
      rings.forEach((cells, i) => { body += px(cells.filter((_, k) => k % (2 + i) === 0), p, t.sq[i < 2 ? 2 : 1], { ox, oy, gap: p * 0.25, cls: 'tw', delay: i * 0.6 - 5 }); });
    }

    // moon, keeping a one square gap around the portrait
    const filled = (x, y) => (PORTRAIT[y]?.[x] ?? '.') !== '.';
    const groups = new Map();
    const put = (key, cell) => (groups.get(key) ?? groups.set(key, []).get(key)).push(cell);
    for (const [x, y, tone] of moonCells(mx, my, mr, phase.angle)) {
      if (filled(x, y) || filled(x + 1, y) || filled(x - 1, y) || filled(x, y + 1) || filled(x, y - 1)) continue;
      put(`${tone}|${Math.floor(((my + mr - y) / mr) * 7.4)}`, [x, y]);
    }
    for (const [key, cells] of groups) {
      const [tone, b] = key.split('|').map(Number);
      body += px(cells, p, tone === 3 ? t.moonDark : t.moon[tone], { ox, oy, gap: p * 0.1, cls: 'e', delay: b * 0.07 });
    }

    // portrait, assembling diagonally with a little noise
    groups.clear();
    const jitter = rng('portrait');
    PORTRAIT.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== '.') put(`${c}|${Math.floor(((x + (n - y)) / n) * 12 + jitter() * 4)}`, [x, y]);
    }));
    for (const [key, cells] of groups) {
      const [tone, b] = key.split('|');
      body += px(cells, p, t.face[tone], { ox, oy, gap: p * 0.1, cls: 'e', delay: 0.7 + b * 0.06 });
    }

    // name, spelled out of a contribution graph
    const cols = cfg.name.length * 6 + 1;
    const nx = m ? 36 : 520;
    const np = (w - nx - (m ? 36 : 44)) / cols;
    const ny = m ? 700 : 104;
    const lit = new Set();
    [...cfg.name].forEach((ch, i) => GLYPHS[ch].split(' ').forEach((row, y) => [...row].forEach((b, x) => b === '1' && lit.add(`${1 + i * 6 + x},${1 + y}`))));
    const noise = rng('graph');
    const base = [[], [], []];
    for (let x = 0; x < cols; x++) for (let y = 0; y < 9; y++) {
      const v = noise();
      base[lit.has(`${x},${y}`) ? (v > 0.8 ? 2 : v > 0.4 ? 1 : 0) : v > 0.86 ? 1 : 0].push([x, y]);
    }
    base.forEach((cells, i) => { body += px(cells, np, t.sq[i], { ox: nx, oy: ny }); });
    for (let x = 0; x < cols; x++) {
      const cells = [...lit].map((k) => k.split(',').map(Number)).filter((c) => c[0] === x);
      body += px(cells, np, t.accent, { ox: nx, oy: ny, cls: 'n', delay: 0.4 + x * 0.045 });
    }

    const ty = ny + np * 9;
    const moonLine = full ? 'Tonight: full moon. Look up.' : dark ? 'Tonight: new moon. Stars only.' : `Tonight: ${phase.name}, ${phase.lit}% lit`;
    if (m) {
      body += text(nx, ty + 56, cfg.role, { size: 36, fill: t.text, bold: true });
      body += text(nx, ty + 100, cfg.tagline, { size: 27, fill: t.sub });
      body += text(nx, ty + 140, moonLine, { size: 27, fill: t.accent });
    } else {
      body += text(nx, ty + 62, cfg.role, { size: 38, fill: t.text, bold: true });
      body += text(nx, ty + 104, cfg.tagline, { size: 25, fill: t.sub });
      body += text(nx, ty + 160, moonLine, { size: 23, fill: t.accent });
      body += text(w - 44, ty + 160, cfg.place, { size: 23, fill: t.sub, anchor: 'end' });
    }
    return card({
      w, h, t, title, body,
      defs: `<radialGradient id="g"><stop offset="0" stop-color="${t.glow}" stop-opacity="${phase.name === 'full moon' ? t.glowOpacity * 2 : phase.name === 'new moon' ? 0 : t.glowOpacity}"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>`,
      css: nameCss(t),
    });
  };
}

export function log(cfg) {
  const title = `About, as a git log: ${cfg.log.map((l) => `${l.msg} (${l.when})`).join('; ')}.`;
  return (t, m) => {
    const w = m ? 720 : 1280;
    const x0 = m ? 48 : 58;
    const lane = m ? 28 : 34;
    const size = m ? 27 : 24;
    const top = m ? 116 : 122;
    let y = top;
    const rows = cfg.log.map((l) => {
      const lines = m ? wrap(l.msg, 35) : [l.msg];
      const row = { ...l, lines, y, hash: createHash('sha1').update(l.msg).digest('hex').slice(0, 7) };
      y += m ? 58 + lines.length * 36 : 54;
      return row;
    });
    const h = y + (m ? -4 : 2);
    let body = prompt(t, m ? 36 : 44, m ? 60 : 62, 'git log --graph', size);
    const side = rows.filter((r) => r.side);
    const last = rows.at(-1).y;
    const draw = (d, len, delay, stroke) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${len}" style="--l:${len};animation-delay:${delay}s" class="dr"/>`;
    body += draw(`M${x0} ${top - 8}V${last - 8}`, last - top, 0, t.sq[2]);
    if (side.length) {
      const a = side[0].y - 8;
      const b = side.at(-1).y - 8;
      const sx = x0 + lane;
      body += draw(`M${x0} ${a - 40}C${x0} ${a - 18} ${sx} ${a - 24} ${sx} ${a}V${b}C${sx} ${b + 24} ${x0} ${b + 18} ${x0} ${b + 40}`, b - a + 110, 0.8, t.sq[3]);
    }
    rows.forEach((r, i) => {
      const cx = x0 + (r.side ? lane : 0);
      const delay = 0.15 + i * 0.22;
      const s = i ? 16 : 22;
      body += `<rect x="${cx - s / 2}" y="${r.y - 8 - s / 2}" width="${s}" height="${s}" rx="4" fill="${i ? (r.side ? t.sq[3] : t.accent) : t.flash}" stroke="${t.bg}" stroke-width="4"${anim('pop', delay)}/>`;
      const hx = x0 + lane + (m ? 32 : 36);
      const cw = size * 0.6;
      let g = text(hx, r.y, r.hash, { size, fill: t.accent });
      if (m) {
        g += text(w - 36, r.y, i ? r.when : 'HEAD -> main', { size, fill: i ? t.sub : t.accent, anchor: 'end', bold: !i });
        r.lines.forEach((line, k) => { g += text(hx, r.y + 38 + k * 36, line, { size, fill: t.text }); });
      } else {
        const mx = hx + 9 * cw;
        g += text(mx, r.y, r.msg, { size, fill: t.text, bold: !i });
        if (!i) g += text(mx + (r.msg.length + 1) * cw, r.y, '(HEAD -> main)', { size, fill: t.accent, bold: true });
        g += text(w - 44, r.y, r.when, { size, fill: t.sub, anchor: 'end' });
      }
      body += `<g${anim('row', delay)}>${g}</g>`;
    });
    return card({
      w, h, t, title, body,
      css: `.dr{animation:dr ${LOOP}s ease-in-out infinite both}@keyframes dr{0%{stroke-dashoffset:var(--l)}14%,95%{stroke-dashoffset:0}100%{stroke-dashoffset:calc(var(--l)*-1)}}
.pop{transform-box:fill-box;transform-origin:center;animation:pop ${LOOP}s ease-out infinite both}@keyframes pop{0%{transform:scale(0)}3%{transform:scale(1.35)}5%,95%{transform:scale(1)}98%,100%{transform:scale(0)}}
.row{animation:row ${LOOP}s ease-out infinite both}@keyframes row{0%{opacity:.25}4%,95%{opacity:1}99%,100%{opacity:.25}}`,
    });
  };
}

export function stack(cfg) {
  const title = `Stack: ${cfg.stack.map((s) => s[1]).join(', ')}.`;
  return (t, m) => {
    const w = m ? 720 : 1280;
    const cols = m ? 4 : 8;
    const pad = m ? 36 : 44;
    const gap = 14;
    const tw = (w - pad * 2 - gap * (cols - 1)) / cols;
    const th = m ? 138 : 122;
    const top = m ? 92 : 94;
    const rows = Math.ceil(cfg.stack.length / cols);
    const h = top + rows * (th + gap) - gap + pad;
    let body = prompt(t, pad, m ? 60 : 62, 'ls stack/', m ? 27 : 24);
    cfg.stack.forEach(([id, name], i) => {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const x = pad + c * (tw + gap);
      const y = top + r * (th + gap);
      const s = m ? 50 : 42;
      body += `<rect x="${r2(x)}" y="${y}" width="${r2(tw)}" height="${th}" rx="10" fill="${t.sq[0]}"/>`;
      body += `<g${anim('fl', (c + r) * 0.11)}><rect x="${r2(x)}" y="${y}" width="${r2(tw)}" height="${th}" rx="10" fill="${t.sq[0]}"/>${icon(id, x + tw / 2 - s / 2, y + (m ? 24 : 22), s, t.accent)}${text(x + tw / 2, y + th - (m ? 22 : 20), name, { size: m ? 23 : 20, fill: t.text, anchor: 'middle' })}</g>`;
      body += `<rect x="${r2(x)}" y="${y}" width="${r2(tw)}" height="${th}" rx="10" fill="${t.accent}" opacity="0"${anim('gl', (c + r) * 0.11)}/>`;
    });
    return card({
      w, h, t, title, body,
      css: `.fl{transform-box:fill-box;transform-origin:center;animation:fl ${LOOP}s ease-out infinite both}@keyframes fl{0%{transform:scaleX(0)}4%,95%{transform:scaleX(1)}98%,100%{transform:scaleX(0)}}
.gl{animation:gl ${LOOP}s ease-in-out infinite both}@keyframes gl{0%,45%{opacity:0}47%{opacity:.28}52%,100%{opacity:0}}`,
    });
  };
}

export function stats(data) {
  const towers = [['commits', data.commits], ['PRs', data.prs], ['issues', data.issues], ['stars', data.stars], ['repos', data.repos]];
  const total = Object.values(data.languages).reduce((a, b) => a + b, 0) || 1;
  const all = Object.entries(data.languages);
  const langs = all.slice(0, 6);
  const rest = all.slice(6).reduce((a, e) => a + e[1], 0);
  if (rest) langs.push(['Other', rest]);
  // whole squares that always add up to 100
  const share = langs.map(([name, size]) => ({ name, exact: (size / total) * 100, n: Math.floor((size / total) * 100) }));
  let left = 100 - share.reduce((a, s) => a + s.n, 0);
  for (const s of [...share].sort((a, b) => (b.exact % 1) - (a.exact % 1))) if (left-- > 0) s.n++;
  const title = `Public GitHub numbers: ${towers.map(([k, v]) => `${v} ${k}`).join(', ')}. Languages: ${share.map((s) => `${s.name} ${s.n}%`).join(', ')}.`;
  return (t, m) => {
    const [w, h] = m ? [720, 1010] : [1280, 470];
    const pad = m ? 36 : 44;
    const size = m ? 27 : 24;
    let body = prompt(t, pad, m ? 60 : 62, 'gh stats --public', size);
    const floor = m ? 432 : 392;
    const step = m ? 128 : 112;
    const bw = m ? 96 : 84;
    const maxLog = Math.log(Math.max(...towers.map((x) => x[1])) + 1);
    towers.forEach(([label, value], i) => {
      const x = pad + (m ? 12 : 0) + i * step;
      const n = Math.max(1, Math.round((Math.log(value + 1) / maxLog) * 11));
      for (let k = 0; k < 11; k++) {
        const y = floor - (k + 1) * 22;
        body += `<rect x="${x}" y="${y}" width="${bw}" height="17" rx="4" fill="${t.sq[0]}"/>`;
        if (k < n) body += `<rect x="${x}" y="${y}" width="${bw}" height="17" rx="4" fill="${t.sq[k > n - 3 ? 4 : k > n - 6 ? 3 : 2]}"${anim('dp', i * 0.18 + k * 0.09)}/>`;
      }
      body += text(x + bw / 2, floor - 11 * 22 - 14, value, { size: m ? 34 : 30, fill: t.text, bold: true, anchor: 'middle' });
      body += text(x + bw / 2, floor + 34, label, { size: m ? 25 : 21, fill: t.sub, anchor: 'middle' });
    });

    const gx = m ? pad : 674;
    const gy = m ? 572 : 118;
    const gp = m ? 37 : 30;
    body += prompt(t, gx, m ? 542 : 62, 'languages, 1 square = 1%', m ? 27 : 24);
    let at = 0;
    share.forEach((s, i) => {
      for (let k = 0; k < s.n; k++, at++) {
        const cell = [[at % 10, Math.floor(at / 10)]];
        body += px(cell, gp, t.sq[0], { ox: gx, oy: gy }) + px(cell, gp, t.langs[i], { ox: gx, oy: gy, cls: 'e', delay: 0.3 + at * 0.022 });
      }
      const lx = gx + gp * 10 + (m ? 24 : 28);
      const ly = gy + (m ? 28 : 24) + i * (m ? 50 : 43);
      body += px([[0, 0]], 22, t.langs[i], { ox: lx, oy: ly - 17 });
      body += text(lx + 32, ly, s.name, { size: m ? 26 : 23, fill: t.text });
      body += text(w - pad, ly, `${s.n}%`, { size: m ? 26 : 23, fill: t.sub, anchor: 'end' });
    });
    return card({
      w, h, t, title, body,
      css: `.dp{animation:dp ${LOOP}s cubic-bezier(.3,0,.5,1) infinite both}@keyframes dp{0%{transform:translateY(-70px);opacity:0}2%{opacity:1}4%,95%{transform:none;opacity:1}98%,100%{transform:none;opacity:0}}`,
    });
  };
}

export function year(data) {
  const days = data.weeks.flat();
  let run = [];
  let best = [];
  for (const d of days) {
    run = d[1] > 0 ? [...run, d] : [];
    if (run.length > best.length) best = run;
  }
  // today may not have a commit yet, so the current streak can end yesterday
  const tail = days.at(-1)[1] > 0 ? days : days.slice(0, -1);
  let current = 0;
  while (current < tail.length && tail[tail.length - 1 - current][1] > 0) current++;
  const active = days.filter((d) => d[1] > 0).length;
  const range = best.length ? `${day(best[0][0])} to ${day(best.at(-1)[0])}` : '';
  const facts = [[data.contributions, 'contributions', 'last 12 months'], [active, 'active days', `out of ${days.length}`], [best.length, 'longest streak', range], [current, 'current streak', current === 1 ? 'day' : 'days']];
  const title = `${data.contributions} contributions in the last year, on ${active} days. Longest streak ${best.length} days, ${range}. Current streak ${current} days.`;
  // One huge day would flatten GitHub's own levels, so shade each day by how it ranks among active days.
  const counts = days.map((d) => d[1]).filter(Boolean).sort((a, b) => a - b);
  const cuts = [0.4, 0.7, 0.9].map((q) => counts[Math.floor(counts.length * q)] ?? 1);
  const shade = (n) => (n ? 1 + cuts.filter((c) => n > c).length : 0);
  const inBest = new Set(best.map((d) => d[0]));
  return (t, m) => {
    const w = m ? 720 : 1280;
    const pad = m ? 36 : 44;
    const weeks = data.weeks;
    const half = Math.ceil(weeks.length / 2);
    const chunks = m ? [weeks.slice(0, half), weeks.slice(half)] : [weeks];
    const p = (w - pad * 2) / (m ? half : weeks.length);
    let body = prompt(t, pad, m ? 60 : 62, 'git streak --year', m ? 27 : 24);
    facts.forEach(([n, a, b], i) => {
      const x = m ? pad + (i % 2) * 330 : pad + i * 302;
      const y = m ? 138 + Math.floor(i / 2) * 126 : 134;
      body += text(x, y, n, { size: m ? 50 : 46, fill: i === 2 ? t.accent : t.text, bold: true });
      body += text(x, y + 34, a, { size: m ? 25 : 22, fill: t.text }) + text(x, y + 64, b, { size: m ? 24 : 20, fill: t.sub });
    });
    let top = m ? 392 : 254;
    let order = 0;
    let glow = '';
    for (const chunk of chunks) {
      let prev = '';
      chunk.forEach((week, x) => {
        const month = monthOf(week[0][0]);
        const first = Number(week[0][0].slice(8));
        if (month !== prev && first <= 7 && x < chunk.length - 2) body += text(pad + x * p, top - 12, month, { size: m ? 23 : 19, fill: t.sub });
        prev = month;
        const levels = [[], [], [], [], []];
        week.forEach((d) => levels[shade(d[1])].push([x, new Date(`${d[0]}T00:00:00Z`).getUTCDay()]));
        body += px(levels.flat(), p, t.sq[0], { ox: pad, oy: top });
        for (let l = 1; l < 5; l++) body += px(levels[l], p, t.sq[l], { ox: pad, oy: top, cls: 'e', delay: x * (m ? 0.05 : 0.028) });
        week.filter((d) => inBest.has(d[0])).forEach((d) => {
          const s = p * 0.83;
          const dy = new Date(`${d[0]}T00:00:00Z`).getUTCDay();
          glow += `<rect x="${r2(pad + x * p - 0.5)}" y="${r2(top + dy * p - 0.5)}" width="${r2(s + 1)}" height="${r2(s + 1)}" rx="4" fill="none" stroke="${t.ring}" stroke-width="2.5"${anim('st', 2.2 + (order++ * 2.6) / best.length)}/>`;
        });
      });
      top += p * 7 + (m ? 56 : 0);
    }
    const h = Math.round(top - (m ? 56 : 0) + pad - 4);
    return card({
      w, h, t, title, body: body + glow,
      css: `.st{transform-box:fill-box;transform-origin:center;animation:st ${LOOP}s ease-out infinite both}@keyframes st{0%{opacity:0;transform:scale(1.9)}2%{opacity:1;transform:scale(1)}78%{opacity:1;transform:scale(1)}82%,100%{opacity:0;transform:scale(1)}}`,
    });
  };
}

export function project(p, i, data) {
  const stars = data.repoStars[p.repo] ?? 0;
  const title = `${p.repo}: ${p.text} ${p.lang}, ${p.tags.join(', ')}.`;
  return (t, m) => {
    const [w, h] = m ? [360, 296] : [630, 392];
    const pad = m ? 18 : 30;
    const pitch = (w - pad * 2) / 36;
    let body = scene(p.scene, t, { x: pad, y: pad, pitch });
    const y = pad + pitch * 10;
    if (m) {
      body += text(pad, y + 44, p.repo, { size: 32, fill: t.text, bold: true });
      wrap(p.short, 22).forEach((l, i) => { body += text(pad, y + 80 + i * 29, l, { size: 24, fill: t.sub }); });
      body += px([[0, 0]], 18, t.accent, { ox: pad, oy: h - 35 }) + text(pad + 26, h - 20, p.lang, { size: 24, fill: t.text });
    } else {
      body += text(pad, y + 50, p.repo, { size: 32, fill: t.text, bold: true });
      if (stars) body += text(w - pad, y + 48, `★ ${stars}`, { size: 22, fill: t.accent, anchor: 'end' });
      wrap(p.text, 41).forEach((l, i) => { body += text(pad, y + 90 + i * 31, l, { size: 23, fill: t.sub }); });
      body += px([[0, 0]], 18, t.accent, { ox: pad, oy: h - 45 }) + text(pad + 28, h - 30, [p.lang, ...p.tags].join(' · '), { size: 21, fill: t.text });
    }
    return card({ w, h, t, title, body, css: SCENE_CSS, slot: [i % 2, 2, m ? 16 : 24] });
  };
}

export function releases(list) {
  const title = `Latest releases: ${list.map((r) => `${r.repo} ${r.tag}, ${day(r.date)} ${r.date.slice(0, 4)}`).join('; ')}.`;
  return (t, m) => {
    const w = m ? 720 : 1280;
    const pad = m ? 36 : 44;
    const size = m ? 27 : 24;
    const step = m ? 88 : 52;
    let body = prompt(t, pad, m ? 60 : 62, 'gh release list', size);
    list.forEach((r, i) => {
      const y = (m ? 118 : 118) + i * step;
      const date = `${day(r.date)} ${r.date.slice(0, 4)}`;
      let g = px([[0, 0]], 20, i ? t.sq[2] : t.accent, { ox: pad, oy: y - 16 });
      g += text(pad + 34, y, r.repo, { size, fill: t.text, bold: !i });
      if (m) g += text(pad + 34, y + 34, date, { size: 24, fill: t.sub }) + text(w - pad, y, r.tag, { size, fill: t.accent, anchor: 'end' });
      else {
        g += text(pad + 270, y, r.tag, { size, fill: t.accent });
        if (!i) g += text(pad + 270 + (r.tag.length + 2) * size * 0.6, y, 'latest', { size, fill: t.sub });
        g += text(w - pad, y, date, { size, fill: t.sub, anchor: 'end' });
      }
      body += `<g${anim('e', 0.2 + i * 0.35)}>${g}</g>`;
    });
    const h = 118 + (list.length - 1) * step + (m ? 70 : 40);
    return card({ w, h, t, title, body });
  };
}

export function link(l, i, n) {
  return (t, m) => {
    const [w, h] = m ? [172, 132] : [302, 92];
    let body;
    if (m) body = icon(l.icon, w / 2 - 22, 24, 44, t.accent) + text(w / 2, 108, l.label, { size: 26, fill: t.text, anchor: 'middle' });
    else {
      const tw = l.label.length * 26 * 0.6 + 50;
      const x = (w - tw) / 2;
      body = icon(l.icon, x, 29, 34, t.accent) + text(x + 50, 55, l.label, { size: 26, fill: t.text, bold: true });
    }
    // one bright square running along the bottom edge
    const bars = m ? 10 : 18;
    const p = w / bars;
    for (let k = 0; k < bars; k++) body += `<rect x="${r2(k * p + 2)}" y="${h - 9}" width="${r2(p - 4)}" height="5" rx="2" fill="${t.sq[3]}" opacity=".15"${anim('run', k * 0.12)}/>`;
    return card({ w, h, t, title: l.label, body, radius: 16, slot: [i, n, m ? 16 : 24], css: '.run{animation:run 5s ease-out infinite both}@keyframes run{0%{opacity:.15}3%{opacity:1}22%,100%{opacity:.15}}' });
  };
}

export function footer(cfg, now) {
  const nights = Array.from({ length: 8 }, (_, i) => {
    const d = new Date(now.getTime() + i * 86400000);
    return { ...moonPhase(d), label: i ? d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }) : 'Tonight' };
  });
  const title = `The moon for the next 8 nights, starting with a ${nights[0].name}. git push origin main. Everything up-to-date.`;
  return (t, m) => {
    const [w, h] = m ? [720, 690] : [1280, 394];
    const pad = m ? 36 : 44;
    const size = m ? 27 : 24;
    let body = prompt(t, pad, m ? 60 : 62, 'moon --next 8', size);
    const cols = m ? 4 : 8;
    const cw = (w - pad * 2) / cols;
    const p = m ? 8 : 7;
    nights.forEach((n, i) => {
      const cx = pad + (i % cols) * cw + cw / 2;
      const y = (m ? 96 : 92) + Math.floor(i / cols) * 180;
      const by = new Map();
      moonCells(6, 6, 6.5, n.angle).forEach(([a, b, tone]) => by.set(tone, [...(by.get(tone) ?? []), [a, b]]));
      let g = '';
      for (const [tone, cells] of by) g += px(cells, p, tone === 3 ? t.sq[0] : t.moon[tone], { ox: cx - 6.5 * p, oy: y });
      body += `<g${anim('e', i * 0.16)}>${g}</g>`;
      body += text(cx, y + 13 * p + 32, n.label, { size: m ? 24 : 20, fill: i ? t.sub : t.accent, bold: !i, anchor: 'middle' });
    });
    const y = m ? 510 : 272;
    body += prompt(t, pad, y, 'git push origin main', size);
    const bars = m ? 36 : 64;
    const bp = (w - pad * 2) / bars;
    for (let i = 0; i < bars; i++) {
      const c = [[i, 0]];
      body += px(c, bp, t.sq[0], { ox: pad, oy: y + 20 }) + px(c, bp, t.sq[i > bars * 0.75 ? 4 : i > bars * 0.35 ? 3 : 2], { ox: pad, oy: y + 20, cls: 'e', delay: 0.5 + (i * 3.2) / bars });
    }
    const done = y + 20 + bp + (m ? 46 : 40);
    body += text(pad, done, 'Everything up-to-date', { size, fill: t.text, cls: 'up' });
    body += text(m ? pad : w - pad, m ? done + 42 : done, 'New moon phase every night', { size: m ? 25 : 21, fill: t.sub, anchor: m ? '' : 'end' });
    return card({ w, h, t, title, body, css: `.up{animation:up ${LOOP}s infinite both}@keyframes up{0%,24%{opacity:0}26%,97%{opacity:1}100%{opacity:0}}` });
  };
}
