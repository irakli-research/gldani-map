// New housing estates whose shape the ordinary blocks cannot show. After dated photographs of their building progress on korter.ge (looked at only, none is kept here).
// Axes of a building: x along its first wall, y into it, heights as on the map.
import { S } from './kit.js';
import { opener } from './parts.js';
import { strip } from './southtowers.js';
import { SOUTH } from './sheet.js';

const zero = 38, start = opener(SOUTH, zero), LIGHT = '#c3c2bc', INNER = '#8f8c86', BROWN = '#77594f', TEAL = '#4b7a75', PANE = '#5d686c';
/** Outline of a tower with round corners, drawn in by d, once round against the clock from its front */
const rounded = (A, B, R, d) => [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].flatMap(([x, y, a]) => Array.from({ length: 6 }, (_, i) => { const t = ((a + i * 18) * Math.PI) / 180, r = R - d; return [x * (A - R) + Math.cos(t) * r, y * (B - R) + Math.sin(t) * r]; }));

/** Tower with round corners: bands of light concrete with green glass over them all round, posts between the bays, a brown shaft in the middle of the two longer sides, a brown foot of two storeys */
export function roundTower(ground) {
  const k = start(ground), A = 13.3, B = 11.75, R = 4.4, low = 41.1, F0 = 47.4, STEP = 3, n = 14, top = F0 + n * STEP, out = rounded(A, B, R, 0), shut = (P) => [...P, P[0]], O = shut(out), I = shut(rounded(A, B, R, 1.5)), o = [...k.o], base = Math.min(...out.map((p) => k.ground(...p))) - 0.4;
  for (let i = 0; i <= n; i++) { const z = F0 + i * STEP; strip(k, O, z - 0.28, i < n ? z + 0.72 : z + 0.5, LIGHT, S.concrete); k.deep(2).flat(out, z - 0.28, '#8d8b86', S.plaster).deep(); if (i === n) break; strip(k, O, z + 0.72, z + 1.12, TEAL, S.gloss); strip(k, [...O].reverse(), z, z + 1.12, '#a5a39d', S.plaster); k.flat(out, z, '#8f8d88', S.concrete); strip(k, I, z, z + STEP - 0.28, INNER, S.plaster); }
  k.flat(out, top + 0.2, '#7f7d79', S.roof); strip(k, [...O].reverse(), top, top + 0.5, '#a5a39d', S.plaster); k.box(-3.4, -2.6, top + 0.2, 3.4, 2.8, top + 2.9, LIGHT, S.plaster, 'd');
  for (let s = 0; s < 4; s++) { const L = (s % 2 ? B : A) - R, d = s % 2 ? A : B, long = s % 2 < 1, posts = long ? [-L, -L + 3.45, L - 3.45, L] : [-L, -L / 2, 0, L / 2, L]; k.at0(o, 0, 0, (s * Math.PI) / 2);
    for (const x of posts) k.box(x - 0.17, -d - 0.02, F0, x + 0.17, -d + 1.5, top, LIGHT, S.concrete, 'du'); const bays = long ? [[-L, -L + 3.45], [-L + 3.45, -2.1], [2.1, L - 3.45], [L - 3.45, L]] : [0, 1, 2, 3].map((i) => [-L + (i * L) / 2, -L + ((i + 1) * L) / 2]);
    for (let i = 0; i < n; i++) { const z = F0 + i * STEP; for (const [a, b] of bays) { const c = (a + b) / 2, w = Math.min(b - a - 0.7, 2.7) / 2; k.sheet(c - w - 0.06, z, c + w + 0.06, z + 2.36, -d + 1.48, '#d9d8d3', S.metal); k.glaze(c - w, z + 0.04, c + w, z + 2.3, -d + 1.46, 3, 1, PANE); } for (const e of [-1, 1]) { const x = e * (L + 1.05); k.sheet(x - 0.7, z, x + 0.7, z + 2.3, -d + 1.36, PANE, S.gloss); } }
    if (long) { k.box(-2.1, -d - 0.12, base, 2.1, -d + 1.5, top + 0.5, BROWN, S.panel, 'd'); for (let i = -2; i < n; i++) { const z = F0 + i * STEP; for (const x of [-1, 1]) k.sheet(x * 1.05 - 0.45, z + 0.9, x * 1.05 + 0.45, z + 2.3, -d - 0.14, '#4f5659', S.gloss); } } k.at0(o, 0, 0, 0); }
  // foot: brown panels between two light bands, wide windows, a glass front below
  const J = shut(rounded(A + 0.7, B + 0.7, R + 0.5, 0)); strip(k, J, base, low - 0.6, BROWN, S.panel); strip(k, J, low - 0.6, low + 0.6, LIGHT, S.concrete); strip(k, J, low + 0.6, low + 3, '#5d5a57', S.shop); strip(k, J, low + 3, low + 3.9, LIGHT, S.concrete); strip(k, J, low + 3.9, F0 - 0.9, BROWN, S.panel); strip(k, J, F0 - 0.9, F0 + 0.3, LIGHT, S.concrete); k.flat(rounded(A + 0.7, B + 0.7, R + 0.5, 0), F0 + 0.3, '#8f8d88', S.concrete);
  for (let s = 0; s < 4; s++) { const L = (s % 2 ? B : A) - R, d = (s % 2 ? A : B) + 0.7; k.at0(o, 0, 0, (s * Math.PI) / 2); for (let i = -1; i < 2; i++) { const x = i * L * 0.72 + (s % 2 ? 0 : i ? 0 : 99); if (x > 50) continue; k.sheet(x - 1.45, low + 4.05, x + 1.45, F0 - 1.05, -d - 0.02, '#3c3e40', S.metal); k.glaze(x - 1.38, low + 4.1, x + 1.38, F0 - 1.1, -d - 0.04, 2, 1, PANE); } } k.o = o; return { k };
}
export const roundTowerTop = () => 47.4 + 14 * 3 + 2.9 - zero;
