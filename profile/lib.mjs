// Shared pieces: colours, pixel paths, the SVG shell and the moon.
import { readFileSync } from 'node:fs';

const asset = (p) => new URL(`assets/${p}`, import.meta.url);
const font = (p) => readFileSync(asset(p)).toString('base64');
const REGULAR = font('regular.woff');
const BOLD = font('bold.woff');
export const ICONS = JSON.parse(readFileSync(asset('icons.json'), 'utf8'));
export const PORTRAIT = JSON.parse(readFileSync(asset('portrait.json'), 'utf8'));

export const THEMES = {
  dark: {
    bg: '#0C0A07', border: '#2A2013', text: '#F6EBD7', sub: '#B3A081', accent: '#F0B34F', flash: '#FFF3D2',
    sq: ['#1E170C', '#4D3510', '#8A5C14', '#E09F34', '#FFD27A'],
    face: ['#1A1108', '#2F1E0C', '#4A2F10', '#6B4413', '#935F1B', '#B87C27', '#DB9A38', '#EDB658', '#F9D084', '#FFE9BB'], ring: '#FFF3D2',
    moon: ['#E8CE96', '#CDB27A', '#A88B52'], moonDark: '#1C160D', glow: '#F0B34F', glowOpacity: 0.2,
    langs: ['#F0B34F', '#FFE9BF', '#C8601F', '#8A5C14', '#B9AD96', '#E58A5B', '#54452F'],
  },
  light: {
    bg: '#FDF8EE', border: '#E9DCC3', text: '#231705', sub: '#6F5C3D', accent: '#9A5E08', flash: '#E09F34',
    sq: ['#F1E6D0', '#F7D48F', '#EBAA3C', '#B87410', '#6E4206'],
    face: ['#22150A', '#3B270D', '#583A11', '#7A4E14', '#9C671F', '#BB822F', '#D69D45', '#E6B868', '#F2D192', '#FBE8C2'], ring: '#2A1A08',
    moon: ['#F6DC9F', '#EFCB7F', '#E2B357'], moonDark: '#EFE5D2', glow: '#F0B34F', glowOpacity: 0.16,
    langs: ['#B87410', '#F2C462', '#8C3B0C', '#5B3A0C', '#A39578', '#DB8A56', '#DCCDB0'],
  },
};

export const r2 = (n) => Math.round(n * 100) / 100;
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Small seeded random, so a render only changes when the data does.
export function rng(seed) {
  let a = [...String(seed)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Many rounded squares in one path. The matching stroke rounds the corners.
export function px(cells, pitch, fill, { cls = '', delay = 0, gap = pitch * 0.17, ox = 0, oy = 0, extra = '' } = {}) {
  if (!cells.length) return '';
  const r = Math.min(3, pitch * 0.16);
  const s = r2(pitch - gap - r * 2);
  const d = cells.map(([x, y]) => `M${r2(ox + x * pitch + r)} ${r2(oy + y * pitch + r)}h${s}v${s}h-${s}z`).join('');
  return `<path d="${d}" fill="${fill}" stroke="${fill}" stroke-width="${r2(r * 2)}" stroke-linejoin="round"${anim(cls, delay)}${extra}/>`;
}

export const anim = (cls, delay = 0) => (cls ? ` class="${cls}"${delay ? ` style="animation-delay:${r2(delay)}s"` : ''}` : '');

export function text(x, y, str, { size = 24, fill, bold = false, anchor = '', cls = '', delay = 0 } = {}) {
  return `<text x="${r2(x)}" y="${r2(y)}" font-size="${size}" fill="${fill}"${bold ? ' font-weight="700"' : ''}${anchor ? ` text-anchor="${anchor}"` : ''}${anim(cls, delay)} xml:space="preserve">${esc(str)}</text>`;
}

export function wrap(str, max) {
  const lines = [''];
  for (const w of str.split(' ')) {
    const cur = lines.at(-1);
    if (cur && cur.length + 1 + w.length > max) lines.push(w);
    else lines[lines.length - 1] = cur ? `${cur} ${w}` : w;
  }
  return lines;
}

export function icon(id, x, y, size, fill) {
  if (!ICONS[id]) throw new Error(`No icon called "${id}" in assets/icons.json`);
  return `<path transform="translate(${r2(x)} ${r2(y)}) scale(${r2(size / 24)})" d="${ICONS[id]}" fill="${fill}"/>`;
}

// Every animation shares one 16 second clock: build, hold, then an eclipse shadow passes and it builds again.
export const LOOP = 16;
// Cards that share a row carry their own share of the gap as clear space, so row edges line up exactly.
export function card({ w, h, t, title, body, css = '', defs = '', radius = 20, slot }) {
  const [i, n, gap] = slot ?? [0, 1, 0];
  const vw = r2(w + (gap * (n - 1)) / n);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r2((-i * gap) / n)} 0 ${vw} ${h}" width="${vw}" height="${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><style>
@font-face{font-family:J;font-weight:400;src:url(data:font/woff;base64,${REGULAR}) format("woff")}
@font-face{font-family:J;font-weight:700;src:url(data:font/woff;base64,${BOLD}) format("woff")}
text{font-family:J,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.e{animation:e ${LOOP}s ease-out infinite both}
@keyframes e{0%{opacity:.07}4%{opacity:1}94%{opacity:1}98%,100%{opacity:.07}}
.tw{animation:tw 5s ease-in-out infinite both}
@keyframes tw{0%,100%{opacity:1}50%{opacity:.25}}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style><defs><clipPath id="c"><rect width="${w}" height="${h}" rx="${radius}"/></clipPath>${defs}</defs><rect width="${w}" height="${h}" rx="${radius}" fill="${t.bg}"/><g clip-path="url(#c)">${body}</g><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${radius - 1}" fill="none" stroke="${t.border}" stroke-width="2"/></svg>
`;
}

export const prompt = (t, x, y, cmd, size = 24) =>
  text(x, y, '$', { size, fill: t.accent, bold: true }) + text(x + size * 1.2, y, cmd, { size, fill: t.text, bold: true });

// Moon elongation in degrees for a date: 0 new, 90 first quarter, 180 full, 270 last quarter.
export function moonPhase(date) {
  const rad = Math.PI / 180;
  const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const Mp = 134.9633964 + 477198.8675055 * T;
  const e = D + 6.289 * Math.sin(Mp * rad) - 2.1 * Math.sin(M * rad) + 1.274 * Math.sin((2 * D - Mp) * rad) + 0.658 * Math.sin(2 * D * rad);
  const angle = ((e % 360) + 360) % 360;
  const names = [[7.7, 'new moon'], [82.3, 'waxing crescent'], [97.7, 'first quarter'], [172.3, 'waxing gibbous'], [187.7, 'full moon'], [262.3, 'waning gibbous'], [277.7, 'last quarter'], [352.3, 'waning crescent'], [361, 'new moon']];
  return { angle, lit: Math.round((1 - Math.cos(angle * rad)) * 50), name: names.find(([max]) => angle < max)[1] };
}

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const SEAS = [[-0.34, -0.42, 0.3], [0.2, -0.36, 0.2], [0.42, -0.1, 0.2], [-0.6, 0.02, 0.24], [-0.2, 0.36, 0.17], [0.72, -0.3, 0.12], [0.06, 0.72, 0.09], [0.55, 0.5, 0.13]];

// The moon as squares: [x, y, tone]. Tones 0 to 2 are lit, 3 is the dark side.
export function moonCells(cx, cy, r, angle) {
  const a = (angle * Math.PI) / 180;
  const out = [];
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const nx = (x - cx) / r;
      const ny = (y - cy) / r;
      const d = nx * nx + ny * ny;
      if (d > 1) continue;
      const light = nx * Math.sin(a) - Math.sqrt(1 - d) * Math.cos(a);
      const dither = (BAYER[((y % 4) + 4) % 4][((x % 4) + 4) % 4] / 16 - 0.5) * 0.18;
      if (light + dither < 0.05) { out.push([x, y, 3]); continue; }
      const sea = r > 4 && SEAS.some(([sx, sy, sr]) => Math.hypot(nx - sx, ny - sy) < sr + dither * 0.35);
      out.push([x, y, (sea ? 1 : 0) + (light + dither < 0.3 ? 1 : 0)]);
    }
  }
  return out;
}
