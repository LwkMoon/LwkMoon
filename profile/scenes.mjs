// One tiny pixel animation per project, drawn on a 36 by 10 grid of squares.
import { px, rng } from './lib.mjs';

const COLS = 36;
const ROWS = 10;
const box = (x0, y0, x1, y1) => {
  const out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y]);
  return out;
};

export const SCENE_CSS = `
.sm,.sc{opacity:0}
.sm{animation:sm 10s ease-in-out infinite both}@keyframes sm{0%,22%{opacity:1}27%,82%{opacity:0}87%,100%{opacity:1}}
.lg{animation:lg 10s ease-in-out infinite both}@keyframes lg{0%,22%{opacity:0}27%,82%{opacity:1}87%,100%{opacity:0}}
.b{animation:b 10s ease-out infinite both}@keyframes b{0%{opacity:0}5%{opacity:1}90%{opacity:1}96%,100%{opacity:0}}
.eq{animation:eq 1.1s ease-in-out infinite alternate both}@keyframes eq{0%,30%{opacity:.12}70%,100%{opacity:1}}
.sc{animation:sc 5s linear infinite both}@keyframes sc{0%{opacity:0}1%{opacity:.95}7%,100%{opacity:0}}
.ch{animation:ch 2.4s linear infinite both}@keyframes ch{0%{opacity:1}70%,100%{opacity:.15}}`;

const SCENES = {
  // A small pill that opens into a music player and closes again.
  notch(add) {
    add(box(4, 8, 31, 8), 1);
    add(box(14, 0, 21, 1), 3, 'sm');
    add([[15, 0], [20, 0]], 4, 'sm');
    add(box(7, 0, 28, 5).filter(([x, y]) => !(y === 5 && (x === 7 || x === 28))), 3, 'lg');
    add(box(9, 1, 12, 4), 4, 'lg');
    add([...box(14, 1, 20, 1), ...box(14, 3, 18, 3)], 1, 'lg');
    [2, 4, 3, 4].forEach((h, i) => {
      for (let k = 0; k < h; k++) add([[23 + i, 4 - k]], 1, 'lg', 0, k ? { cls: 'eq', delay: i * 0.23 + k * 0.12 } : null);
    });
  },
  // A folder, files streaming in, and a copy bar that keeps moving.
  explorer(add) {
    add(box(2, 1, 5, 1), 2);
    add(box(2, 2, 11, 7), 3);
    add(box(2, 3, 11, 3), 4);
    [14, 9, 16, 11].forEach((len, i) => {
      add([[15, 1 + i * 2]], 4, 'b', i * 0.35);
      add(box(17, 1 + i * 2, 17 + len, 1 + i * 2), i % 2 ? 1 : 2, 'b', i * 0.35 + 0.15);
    });
    for (let x = 2; x <= 33; x++) add([[x, 9]], 3, 'b', 1.4 + (x - 2) * 0.11);
  },
  // A scan line crosses the grid and leaves the suspicious squares lit.
  slop(add) {
    const rand = rng('slopscan');
    const cells = box(0, 0, COLS - 1, ROWS - 1).map((c) => [...c, rand()]);
    add(cells.filter((c) => c[2] > 0.55 && c[2] < 0.86), 1);
    for (let x = 0; x < COLS; x++) {
      add(cells.filter((c) => c[0] === x && c[2] >= 0.86), 4, 'b', x * 0.1);
      add(box(x, 0, x, ROWS - 1), 3, 'sc', x * 0.1);
    }
  },
  // Three spells drawn one square at a time: triangle, spiral, zigzag.
  cast(add) {
    const tri = [[6, 1], [7, 2], [7, 3], [8, 4], [9, 5], [9, 6], [10, 7], [10, 8], [9, 8], [8, 8], [7, 8], [6, 8], [5, 8], [4, 8], [3, 8], [2, 8], [2, 7], [3, 6], [3, 5], [4, 4], [5, 3], [5, 2]];
    const spi = [[18, 5], [18, 4], [19, 4], [20, 5], [19, 6], [18, 7], [17, 7], [16, 6], [15, 5], [15, 4], [16, 3], [17, 2], [18, 2], [19, 2], [20, 2], [21, 3], [22, 4], [22, 5], [22, 6], [21, 7], [20, 8]];
    const zig = [[26, 2], [27, 2], [28, 2], [29, 2], [30, 2], [31, 2], [32, 2], [31, 3], [30, 4], [29, 5], [28, 6], [27, 7], [26, 8], [27, 8], [28, 8], [29, 8], [30, 8], [31, 8], [32, 8]];
    let n = 0;
    for (const [shape, lvl] of [[tri, 3], [spi, 4], [zig, 3]]) {
      for (const c of shape) add([c], lvl, 'b', n++ * 0.06);
      n += 5;
    }
  },
  // A web page that assembles itself block by block.
  frontage(add) {
    add(box(3, 0, 32, 0), 2);
    add([[4, 0], [5, 0], [6, 0]], 4);
    add(box(5, 2, 15, 2), 4, 'b', 0.3);
    add(box(5, 3, 12, 3), 4, 'b', 0.5);
    add(box(5, 5, 8, 5), 3, 'b', 0.8);
    for (let x = 19; x <= 30; x++) add(box(x, 2, x, 5), 2, 'b', 0.9 + (x - 19) * 0.07);
    [5, 14, 23].forEach((x, i) => {
      add(box(x, 7, x + 7, 9), 1, 'b', 1.9 + i * 0.3);
      add(box(x + 1, 8, x + 3, 8), 3, 'b', 2.1 + i * 0.3);
    });
  },
  // A month with renewals marked, and the loop that never stops billing.
  recurly(add) {
    const due = new Set(['2,0', '5,1', '1,2', '4,3']);
    add(box(2, 0, 14, 0), 3);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      if (due.has(`${c},${r}`)) add([[2 + c * 2, 2 + r * 2]], 4, 'tw', c * 0.5 + r * 0.3);
      else add([[2 + c * 2, 2 + r * 2]], 1);
    }
    const ring = [];
    for (const [x, y] of box(17, 0, 26, 9)) if (Math.abs(Math.hypot(x - 21.5, y - 4.5) - 4.1) < 0.5) ring.push([x, y]);
    const angle = ([x, y]) => Math.atan2(y - 4.5, x - 21.5);
    ring.sort((a, b) => angle(a) - angle(b));
    ring.forEach((c, i) => add([c], 4, 'ch', (i / ring.length) * 2.4 - 2.4));
    [3, 5, 8, 6].forEach((h, i) => add(box(28 + i * 2, 9 - h, 28 + i * 2, 8), 2 + (h === 8 ? 1 : 0), 'b', 0.4 + i * 0.3));
  },
};

export function scene(name, t, { x, y, pitch }) {
  const taken = new Set();
  let out = '';
  const add = (cells, level, cls = '', delay = 0, inner = null) => {
    if (!cls) cells.forEach(([cx, cy]) => taken.add(`${cx},${cy}`));
    const o = { ox: x, oy: y, cls, delay };
    const drawn = inner ? `<g class="${cls}">${px(cells, pitch, t.sq[level], { ...o, ...inner })}</g>` : px(cells, pitch, t.sq[level], o);
    out += drawn;
  };
  SCENES[name](add);
  const base = box(0, 0, COLS - 1, ROWS - 1).filter(([cx, cy]) => !taken.has(`${cx},${cy}`));
  return px(base, pitch, t.sq[0], { ox: x, oy: y }) + out;
}
