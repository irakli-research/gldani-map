// The rooms of the shops. A maker is an iterator: it yields wherever the work may be put down for the next picture.
// Madart: how its rooms are laid out is ASSUMED. Colours, lamps, cases, counters and floors follow photographs of other branches of the same bakery (looked at only);
// what is seen through the front on photographs of this house: white lamps in rows, shelves, a way through to the back. The upper floor as a workshop is assumed too.
import { S } from './kit.js';
import { bench, bread, cake, chair, counter, oven, pendant, picture, plant, shelves, table, tall, trolley } from './goods.js';
import { SEAT, TABLES } from './place.js';
import { hash } from '../util.js';

const CREAM = '#d9cfbc', BROWN = '#4a322a', YELLOW = '#dba62c';
/** Floor, ceiling and lamps in it: panels 0.5 m wide every 2.4 m, as the shader mirrors them */
function shell(k, floor, ceiling, { from = 0, to = 1e9, strong = 1.5 } = {}) {
  const r = k.r, w = r.x1 - r.x0, d = r.y1 - r.y0; k.face([r.x0, r.y0, r.z0], [w, 0, 0], [0, d, 0], floor, S.floor); k.face([r.x0, r.y1, r.z1], [w, 0, 0], [0, -d, 0], ceiling, S.ceiling, 1.2);
  for (let x = Math.ceil((r.x0 - 1.2) / 2.4) * 2.4 + 1.2; x < r.x1 - 0.3; x += 2.4) for (let y = Math.ceil((r.y0 - 1.2) / 2.4) * 2.4 + 1.2; y < Math.min(r.y1 - 0.3, to); y += 2.4) if (y > from) { k.box(x - 0.25, y - 0.25, r.z1 - 0.015, x + 0.25, y + 0.25, r.z1 - 0.002, '#ffffff', S.lamp, 'u'); k.lamp(x, y, r.z1 - 0.03, strong, 7); }
}
const MENU = [['ხაჭაპური', '#d9a63c', 3], ['ტორტები', '#5a3024', 0], ['ლობიანი', '#b9793b', 3], ['ყავა', '#3a241b', 1], ['ნამცხვრები', '#a8483a', 2]];
/** Screen over the counter: a name and a drawing of what is sold, no prices */
const menu = (i) => (p) => { const [t, c, kind] = MENU[i % MENU.length]; p.fade(0, 0, 1, 1, '#2a1c17', '#15100e').text(t, 0.07, 0.08, 0.86, 0.17, '#f0c04a'); const e = (x, y, a, b, q) => p.poly(Array.from({ length: 30 }, (_, j) => [x + Math.cos(j * 0.21) * a, y + Math.sin(j * 0.21) * b]), q);
  if (kind === 3) { e(0.5, 0.66, 0.36, 0.24, '#a8682c'); e(0.5, 0.64, 0.33, 0.21, c); e(0.5, 0.63, 0.25, 0.14, '#f0cf78'); for (let j = 0; j < 14; j++) e(0.3 + p.rnd() * 0.4, 0.55 + p.rnd() * 0.17, 0.02, 0.015, '#b9782c'); } else if (kind === 1) { e(0.5, 0.86, 0.3, 0.06, '#d9d4c8'); p.poly([[0.32, 0.42], [0.68, 0.42], [0.62, 0.84], [0.38, 0.84]], '#eee9de'); e(0.5, 0.42, 0.18, 0.06, '#d9d2c4'); e(0.5, 0.42, 0.15, 0.045, '#6a4028'); } else { e(0.5, 0.86, 0.36, 0.07, '#e9e4da'); p.rect(0.2, 0.5, 0.6, 0.34, c); e(0.5, 0.84, 0.3, 0.06, c); p.rect(0.2, 0.62, 0.6, 0.06, '#f0e3cc'); e(0.5, 0.5, 0.3, 0.08, '#f3e9d8'); for (let j = 0; j < 9; j++) e(0.28 + j * 0.055, 0.48 + (j % 2) * 0.035, 0.026, 0.036, '#c23a3a'); }
  for (let j = 0; j < 3; j++) p.rect(0.07, 0.3 + j * 0.05, 0.2 - j * 0.04, 0.016, '#8f8478'); };

export const MAKE = {
  *bakery(k) {
    const r = k.r, z0 = r.z0, z1 = r.z1, W = 10.5; shell(k, '#cdc3b1', '#d8d4cc', { to: W }); yield;
    // north wall, back rooms on both sides of the way through to the back door
    k.wall([r.x0, 6.2], [r.x0, r.y1], z0, z1, CREAM, S.tile); k.wall([r.x1, r.y1], [r.x1, 6.2], z0, z1, CREAM, S.tile); k.shut(r.x0, W, z0, 10.9, r.y1, z1); k.shut(17, W, z0, r.x1, r.y1, z1); yield;
    for (const [a, b] of [[r.x0, 10.9], [17, r.x1]]) { k.wall([a, W], [b, W], z0, z0 + 0.95, BROWN, S.gloss); k.wall([a, W], [b, W], z0 + 0.95, z0 + 1.98, CREAM, S.tile); k.wall([a, W], [b, W], z0 + 1.98, z1, YELLOW, S.slats); } k.wall([10.9, W], [10.9, r.y1], z0, z1, YELLOW, S.slats); k.wall([17, r.y1], [17, W], z0, z1, '#8a3f2c', S.brick); for (const x of [10.9, 17]) k.box(x - 0.09, W - 0.03, z0, x + 0.09, W + 0.02, z1, BROWN, S.gloss, 'ud');
    // brown pillars in the room
    for (const [x, y] of [[7.4, 4.9], [17, 4.9], [24.2, 4.9]]) { k.shut(x - 0.2, y - 0.2, z0, x + 0.2, y + 0.2, z1); for (const [a, b] of [[[x - 0.2, y - 0.2], [x + 0.2, y - 0.2]], [[x + 0.2, y - 0.2], [x + 0.2, y + 0.2]], [[x + 0.2, y + 0.2], [x - 0.2, y + 0.2]], [[x - 0.2, y + 0.2], [x - 0.2, y - 0.2]]]) k.wall(a, b, z0, z1, BROWN, S.gloss); } yield;
    // the long counter: a cash desk, six glass cases, lamps over them, bread and ovens behind, screens over all
    k.put(16.3, 7.7, 0, () => { k.shut(0, 0, 0, 1.2, 0.85, 1.04); k.box(0, 0, 0, 1.2, 0.85, 1.02, '#4a2f22', S.wood, 'd'); for (let x = 0.06; x < 1.1; x += 0.2) k.box(x, -0.015, 0.08, x + 0.12, 0, 0.94, YELLOW, S.gloss, 'l'); k.box(-0.02, -0.03, 1.02, 1.22, 0.87, 1.06, '#d8d2c6', S.gloss); k.box(0.4, 0.3, 1.06, 0.6, 0.45, 1.09, '#1b1c1e', S.plain); k.box(0.47, 0.36, 1.09, 0.53, 0.39, 1.2, '#1b1c1e', S.plain); k.box(0.3, 0.34, 1.18, 0.7, 0.37, 1.46, '#141516', S.gloss); k.box(0.85, 0.1, 1.06, 0.93, 0.24, 1.12, '#2b2d2f', S.gloss); });
    for (let i = 0; i < 6; i++) { k.put(17.55 + i * 1.72, 7.7, 0, () => counter(k, 1.7, i, i % 3 === 1 ? 1 : 0)); yield; }
    k.at(0, 0, z0 - k.zero); for (let i = 0; i < 12; i++) pendant(k, 16.9 + i * 0.94, 8.05, 1.98, z1 - z0); yield; k.at(0, 0, -k.zero);
    k.put(17.5, W - 0.43, 0, () => shelves(k, 5.6, 1.02, 3, 0.36, 3)); yield; k.put(23.3, W - 0.92, 0, () => oven(k, 1.25, 1.9, 3)); k.put(24.7, W - 0.92, 0, () => oven(k, 1.25, 1.9, 3)); k.put(26.2, W - 0.43, 0, () => shelves(k, 2.1, 1.02, 2, 0.4, 8)); yield;
    for (let i = 0; i < 5; i++) { const a = 17.7 + i * 1.12; k.box(a - 0.02, W - 0.1, z0 + 2.1, a + 1.04, W - 0.02, z0 + 2.7, '#111213', S.gloss, 'l'); picture(k, a, z0 + 2.12, a + 1.02, z0 + 2.68, W - 0.103, `menu${i}`, menu(i)); } yield;
    // tall cases with cakes along the north part, drinks in a red one
    for (let i = 0; i < 4; i++) { k.put(2.6 + i * 1.95, W - 0.74, 0, () => tall(k, 1.9, i + 4)); yield; } k.put(r.x0 + 0.76, 8.1, -Math.PI / 2, () => tall(k, 1.1, 1, '#b3201f', true)); yield;
    // an island with bread in baskets
    k.put(10.9, 5.1, 0, () => { k.shut(-1.7, -0.5, 0, 1.7, 0.5, 0.78); k.box(-1.7, -0.5, 0.06, 1.7, 0.5, 0.74, '#5b3c2b', S.wood, 'd'); k.box(-1.74, -0.54, 0.74, 1.74, 0.54, 0.78, '#a9744a', S.wood); for (let i = 0; i < 6; i++) for (const y of [-0.27, 0.27]) { const x = -1.42 + i * 0.57; k.box(x - 0.25, y - 0.22, 0.78, x + 0.25, y - 0.2, 0.92, '#b98a55', S.wood); k.box(x - 0.25, y + 0.2, 0.78, x + 0.25, y + 0.22, 0.92, '#b98a55', S.wood); for (const e of [-0.25, 0.23]) k.box(x + e, y - 0.2, 0.78, x + e + 0.02, y + 0.2, 0.92, '#b98a55', S.wood); for (let j = 0; j < 7; j++) bread(k, x - 0.13 + 0.13 * (j % 3), y - 0.09 + 0.09 * (j >> 1) * 0.7, 0.82 + (j > 4 ? 0.07 : 0), (i * 2 + (y > 0)) % 5, j); } }); yield;
    // tables by the windows
    for (const [x, y, n, a] of TABLES) { k.put(x, y, 0, () => { table(k); k.turned(0.12, 0.08, 0.75, [[0.035, 0], [0.042, 0.08]], 8, '#f1efe9', S.gloss); k.turned(-0.14, -0.05, 0.75, [[0.09, 0], [0.1, 0.012]], 12, '#f1efe9', S.gloss); }); for (let i = 0; i < n; i++) { const t = a + (i * Math.PI * 2) / n; k.put(x + Math.cos(t) * SEAT, y + Math.sin(t) * SEAT, t - Math.PI / 2, () => chair(k)); } } yield;
    k.at(0, 0, z0 - k.zero); plant(k, 6.2, 1.2, 1.7, 2); plant(k, 15.2, 1.1, 1.5, 5); plant(k, 27.6, 1.1, 1.8, 9); k.at(0, 0, -k.zero);
  },
  *kitchen(k) {
    const r = k.r, z0 = r.z0, z1 = r.z1, W = 9.8, T = '#e3e1da'; shell(k, '#b7b4ab', '#dddbd5', { to: W, strong: 3.1 }); yield; k.wall([r.x0, W], [r.x1, W], z0, z0 + 2.4, T, S.tile); k.wall([r.x0, W], [r.x1, W], z0 + 2.4, z1, '#e6e1d5', S.plain); k.wall([r.x0, r.y0], [r.x0, W], z0, z1, T, S.tile); k.wall([r.x1, W], [r.x1, r.y0], z0, z1, T, S.tile); k.shut(r.x0, W, z0, r.x1, r.y1, z1); yield;
    // inside of the front: brown wall round the windows
    { const y = r.y0 + 0.02, F = (a, b, c, d) => k.wall([b, y], [a, y], c, d, T, S.plain), O = k.open.filter((o) => o.z0 > z0); let x = r.x0; for (const o of O) { F(x, o.x0, z0, z1); F(o.x0, o.x1, z0, o.z0); F(o.x0, o.x1, o.z1, z1); x = o.x1; } F(x, r.x1, z0, z1); for (const o of O) k.box(o.x0 - 0.05, y, o.z0 - 0.05, o.x1 + 0.05, y + 0.22, o.z0, '#d9d7d1', S.gloss); } yield;
    // two rows of work tables: cakes being made on the first, dough on the second
    for (let i = 0; i < 6; i++) { k.put(2.4 + i * 2.75, 2.3, 0, () => { bench(k, 2.2); for (let j = 0; j < 4; j++) if (hash(i * 5 + j) > 0.25) cake(k, -0.78 + j * 0.5, 0.05 - 0.12 * (j % 2), 0.89, 0.14, i * 3 + j * 2); k.turned(0.95, 0.18, 0.89, [[0.08, 0], [0.12, 0.12], [0.11, 0.12]], 12, '#c9cdce', S.steel); }); yield; }
    for (let i = 0; i < 6; i++) { k.put(2.9 + i * 2.75, 5.6, 0, () => { bench(k, 2.2); k.box(-0.6, -0.26, 0.89, 0.55, 0.26, 0.905, '#d9b98a', S.wood); for (let j = 0; j < 6; j++) k.ball(-0.42 + j * 0.17, (j % 2) * 0.16 - 0.08, 0.905, 0.06, '#e9dcc0', S.cream, 0.8); k.tube([[0.7, -0.2, 0.93], [0.9, 0.2, 0.93]], 0.03, 7, '#c79a63', S.wood); }); yield; }
    for (let i = 0; i < 5; i++) { k.put(2 + i * 1.5, W - 0.95, 0, () => oven(k, 1.4, 2, 3)); } yield;
    // a hood of steel over the ovens and the air duct along the ceiling
    { const t = z1, f = z0, y0 = W - 1.25; k.quad([1.9, y0, f + 2.25], [9.5, y0, f + 2.25], [9.1, W - 0.6, f + 2.85], [2.3, W - 0.6, f + 2.85], '#c4c8ca', S.steel); k.box(1.9, y0, f + 2.12, 9.5, W, f + 2.25, '#b8bcbe', S.steel, 'd'); k.box(2.3, W - 0.6, f + 2.8, 9.1, W, f + 2.9, '#b8bcbe', S.steel, 'd'); k.tube([[5.6, W - 0.3, f + 2.9], [5.6, W - 0.3, t]], 0.2, 12, '#b8bcbe', S.steel); k.tube([[r.x0, 6.9, t - 0.42], [r.x1, 6.9, t - 0.42]], 0.24, 12, '#c4c8ca', S.steel); for (let x = 2.5; x < r.x1; x += 3) { k.tube([[x, 6.9, t - 0.42], [x, 6.9, t]], 0.012, 4, '#8f9394', S.steel); k.box(x + 0.9, 6.62, t - 0.56, x + 1.5, 6.66, t - 0.34, '#5b5f61', S.plain); } }
    // shelves of steel on the wall with tins and bowls
    for (const z of [1.95, 2.4]) { k.box(10.4, W - 0.34, z0 + z, 17.6, W, z0 + z + 0.025, '#b4b8ba', S.steel); for (let i = 0; i < 17; i++) if (hash(i * 3 + z) > 0.2) k.turned(10.7 + i * 0.41, W - 0.17, z0 + z + 0.025, [[0.1 + 0.04 * hash(i), 0], [0.12, 0.16 + 0.1 * hash(i + z)]], 9, ['#d8d4c8', '#c4c8ca', '#8f3a2f', '#c9a13f', '#e6e4dd'][Math.floor(hash(i * 7 + z) * 5)], S.gloss); } yield;
    for (let i = 0; i < 7; i++) { k.put(10.6 + i * 1.02, W - 0.6, 0.06 * (i % 3 - 1), () => trolley(k, i)); yield; }
    // a mixer, sacks of flour, shelves with tins
    k.put(18.6, W - 0.6, 0, () => { k.turned(0, 0, 0.25, [[0.24, 0], [0.32, 0.45], [0.3, 0.45]], 16, '#c9cdce', S.steel); k.box(-0.12, 0.2, 0, 0.12, 0.45, 1.35, '#d8d9d6', S.gloss); k.box(-0.16, -0.25, 1.05, 0.16, 0.45, 1.42, '#d8d9d6', S.gloss); k.tube([[0, 0, 1.05], [0, 0, 0.6]], 0.05, 7, '#aab0b2', S.steel); k.shut(-0.3, -0.3, 0.2, 0.3, 0.45, 1.4); }); for (let i = 0; i < 6; i++) k.put(20 + (i % 3) * 0.62, W - 0.5, 0, () => k.ball(0, 0, i > 2 ? 0.26 : 0, 0.3, '#ddd3bd', S.plain, 0.72)); yield;
    k.put(22.4, W - 0.45, 0, () => { k.shut(0, 0, 0, 5, 0.4, 1.9); for (let s = 0; s < 5; s++) { k.box(0, 0, 0.1 + s * 0.45, 5, 0.4, 0.13 + s * 0.45, '#b4b8ba', S.steel); for (let i = 0; i < 14; i++) if (hash(s * 17 + i) > 0.25) { const c = ['#d8d4c8', '#8f3a2f', '#c9a13f', '#5d7f8f', '#e6e4dd'][Math.floor(hash(s * 3 + i * 7) * 5)]; k.turned(0.2 + i * 0.35, 0.2, 0.13 + s * 0.45, [[0.12, 0], [0.12, 0.24]], 10, c, S.gloss); } } });
  },
};
