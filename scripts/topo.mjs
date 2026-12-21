// Generates public/topo.svg: contour lines of a made-up terrain (marching squares).
// Run once: node scripts/topo.mjs [seed]
import fs from 'node:fs';
import path from 'node:path';

const W = 1600, H = 1000, CELL = 16, LEVELS = 18;
let seed = Number(process.argv[2]) || 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const peaks = Array.from({ length: 7 }, () => ({
  x: rand() * W, y: rand() * H, h: 0.5 + rand(), r: 180 + rand() * 320,
}));
const waves = Array.from({ length: 4 }, () => ({ fx: rand() * 0.012, fy: rand() * 0.012, p: rand() * 6.28, a: 0.06 + rand() * 0.08 }));

const height = (x, y) => peaks.reduce((s, p) => s + p.h * Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / (2 * p.r ** 2)), 0)
  + waves.reduce((s, w) => s + w.a * Math.sin(x * w.fx + y * w.fy + w.p), 0);

const cols = W / CELL + 1, rows = H / CELL + 1;
const grid = [];
let min = Infinity, max = -Infinity;
for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
  const v = height(i * CELL, j * CELL);
  grid.push(v); min = Math.min(min, v); max = Math.max(max, v);
}
const at = (i, j) => grid[j * cols + i];

const r = (n) => Math.round(n * 10) / 10;
const parts = [];
for (let l = 1; l < LEVELS; l++) {
  const t = min + ((max - min) * l) / LEVELS;
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    const x = i * CELL, y = j * CELL;
    const lerp = (a, b) => (t - a) / (b - a);
    const e = [
      [x + CELL * lerp(c[0], c[1]), y],
      [x + CELL, y + CELL * lerp(c[1], c[2])],
      [x + CELL * lerp(c[3], c[2]), y + CELL],
      [x, y + CELL * lerp(c[0], c[3])],
    ];
    const k = (c[0] > t) | ((c[1] > t) << 1) | ((c[2] > t) << 2) | ((c[3] > t) << 3);
    const segs = {
      1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]],
      8: [[2, 3]], 9: [[0, 2]], 10: [[0, 1], [2, 3]], 11: [[1, 2]], 12: [[1, 3]], 13: [[0, 1]], 14: [[3, 0]],
    }[k] || [];
    for (const [a, b] of segs) parts.push(`M${r(e[a][0])} ${r(e[a][1])}L${r(e[b][0])} ${r(e[b][1])}`);
  }
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><path d="${parts.join('')}" fill="none" stroke="#000" stroke-width="1"/></svg>\n`;
fs.writeFileSync(path.join(import.meta.dirname, '..', 'public', 'topo.svg'), svg);
console.log(`public/topo.svg: ${parts.length} segments, ${(svg.length / 1024).toFixed(0)} KB`);
