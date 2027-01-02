// Ground floors of the sixteen-storey blocks 36 and 37 in the second microdistrict: the flats stand on a band of concrete and on pillars, behind which walls, doors and brick fillings lie back.
// After a news photograph of the square beside them (September 2026, commersant.ge), looked at only, whose camera was worked out from the corners of both blocks. It shows the east and north side of 36
// and the north end of 37; the other sides follow them and are assumed.
import { S } from './kit.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';

/** Height of the open ground with the band over it: the flats begin there (`stilts` in src/world/looks.js) */
export const STILTS = 6.2;
const OPEN = 4.3, BAND = '#a59b8c', PILLAR = '#a89f92', WALL = '#a39782', GREY = '#9fa4a5', DARK = '#6a6055', BRICK = '#7a6457', FLOOR = '#8b867c', IRON = '#3a3c3d';
/** One side: pieces [from, to, kind, how far back]; p pillar, o open recess, w plain wall, s wall with its stained lower part, g grey wall with small panes, b low wall of bricks before the dark, d doors */
function side(k, A, B, list) {
  const L = k.wall(A, B); k.sheet(0, OPEN, L, STILTS, 0, BAND, S.concrete); k.box(-0.02, -0.03, OPEN - 0.02, L + 0.02, 0.02, OPEN + 0.1, '#8f8678', S.concrete, 'b');
  const low = (u, v) => k.here(u, v) - 0.5, floor = (a, b, d) => k.quad([a, 0, k.here(a, 0) + 0.06], [b, 0, k.here(b, 0) + 0.06], [b, d, k.here(b, d) + 0.06], [a, d, k.here(a, d) + 0.06], FLOOR, S.concrete);
  const back = (a, b, d, col, z0) => { k.sheet(a, z0 ?? Math.min(low(a, d), low(b, d)), b, OPEN, d, col, S.plaster); k.quad([a, 0, low(a, 0)], [a, d, low(a, d)], [a, d, OPEN], [a, 0, OPEN], WALL, S.plaster); k.quad([b, d, low(b, d)], [b, 0, low(b, 0)], [b, 0, OPEN], [b, d, OPEN], WALL, S.plaster); k.quad([a, d, OPEN], [b, d, OPEN], [b, 0, OPEN], [a, 0, OPEN], '#7d766b', S.concrete); floor(a, b, d); };
  for (const [a, b, kind, d = 2.6] of list) {
    const m = (a + b) / 2, g = Math.max(k.here(a, 0), k.here(b, 0));
    if (kind === 'p') { const z = low(m, 0); k.sheet(a, z, b, OPEN, 0, PILLAR, S.plaster); k.quad([a, 0.6, z], [a, 0, z], [a, 0, OPEN], [a, 0.6, OPEN], PILLAR, S.plaster); k.quad([b, 0, z], [b, 0.6, z], [b, 0.6, OPEN], [b, 0, OPEN], PILLAR, S.plaster); }
    else if (kind === 'o') { back(a, b, d, WALL); k.sheet(a, low(m, d), b, g + 0.9, d - 0.02, '#7b7163', S.concrete); }
    else if (kind === 'b') { back(a, b, 4, '#2f2c29'); k.box(a, 0.25, low(m, 0), b, 0.5, g + 1.5, BRICK, S.brick, 'd'); k.box(a, 0.02, OPEN - 0.5, b, 0.3, OPEN - 0.1, '#8b8477', S.concrete); }
    else if (kind === 'd') { back(a, b, d, DARK); const z = k.here(m, d) + 0.12; k.window(m - 1.1, z, m + 0.3, z + 2.7, d - 0.03, { n: 1, sub: 0.78, col: '#8a7f6e', glass: '#5d4630' }); k.sheet(m + 0.7, z, m + 1.7, z + 2.3, d - 0.02, '#2b2926', S.plain); }
    else { const z = Math.min(low(a, 0), low(b, 0)); k.sheet(a, z, b, OPEN, 0, kind === 'g' ? GREY : WALL, S.plaster); k.sheet(a, z, b, g + (kind === 's' ? 2.5 : 0.7), -0.015, kind === 's' ? DARK : '#8b8275', S.plaster); if (kind === 'g') for (const u of [a + (b - a) * 0.25, a + (b - a) * 0.65]) k.window(u - 0.3, OPEN - 1.3, u + 0.3, OPEN - 0.4, -0.02, { n: 1, col: '#d9dad6', glass: '#5d6a70' }); else if (kind === 'w' && b - a > 3) { k.window(m - 0.45, g + 1.5, m + 0.45, g + 2.5, -0.02, { n: 1, col: IRON, glass: '#4b5458' }); for (let i = 1; i < 5; i++) k.box(m - 0.45 + i * 0.18, -0.07, g + 1.5, m - 0.43 + i * 0.18, -0.05, g + 2.5, IRON, S.metal, 'd'); } }
  }
}
const ground = (w, d, [s, e, n, o], inE) => (at) => { const k = opener(TEMKA, 0)(at), x = w / 2 - 0.15, y = d / 2 - 0.15, E = x - inE, R = [[-x, -y], [E, -y], [E, y], [-x, y]]; [s, e, n, o].forEach((l, i) => side(k, R[i], R[(i + 1) % 4], l)); k.at(); k.quad([E - 0.1, y + 0.15, STILTS], [x + 0.15, y + 0.15, STILTS], [x + 0.15, -y - 0.15, STILTS], [E - 0.1, -y - 0.15, STILTS], '#857d71', S.concrete); return { k }; };
/** 36: nearly square. Sides from the south against the clock, each from left to right */
export const stilts36 = ground(18.6, 20.5, [
  [[0, 5, 'w'], [5, 6, 'p'], [6, 11, 'o'], [11, 12, 'p'], [12, 17.1, 'w']], [[0, 1, 'p'], [1, 7.2, 'g'], [7.2, 12.5, 'o'], [12.5, 14.2, 'p'], [14.2, 18.8, 'd', 4], [18.8, 20.2, 'p']],
  [[0, 2.4, 'p'], [2.4, 11.4, 's'], [11.4, 17.1, 'w']], [[0, 1, 'p'], [1, 5, 'w'], [5, 13, 'w'], [13, 19.2, 'o'], [19.2, 20.2, 'p']]], 1.2);
/** 37: long, two entrances in the west */
export const stilts37 = ground(15.9, 40, [
  [[0, 1, 'p'], [1, 6.5, 'w'], [6.5, 7.5, 'p'], [7.5, 13.5, 'o'], [13.5, 14.4, 'p']], [[0, 1, 'p'], [1, 7, 'g'], [7, 8, 'p'], [8, 15, 'o'], [15, 16, 'p'], [16, 24, 'w'], [24, 25, 'p'], [25, 32, 'o'], [32, 33, 'p'], [33, 38.7, 'g'], [38.7, 39.7, 'p']],
  [[0, 1, 'p'], [1, 7.2, 'w'], [7.2, 8.6, 'p'], [8.6, 13.4, 'b'], [13.4, 14.4, 'p']], [[0, 1, 'p'], [1, 6, 'o'], [6, 7, 'p'], [7, 14, 'w'], [14, 15, 'p'], [15, 24, 'o', 3], [24, 25, 'p'], [25, 33, 'w'], [33, 34, 'p'], [34, 38.7, 'o'], [38.7, 39.7, 'p']]], 1.2);
