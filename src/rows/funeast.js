// East part of the amusement park: the small wheel, the pergola with rides for coins; what stands in its north is in funyard.js.
// After one aerial photograph (looked at only). Faces, signs and paintings are left out or made up. The little coaster has its own file, coaster.js; the gate and the big ride stand in fungate.js.
import { coaster } from './coaster.js';
import { wall } from './gparkbits.js';
import { BLUE, GREY, RED, TEAL, TURN, WHITE, YELLOW, ball, hoops, meadow, skin, spot, turned, twin } from './funbits.js';
import { gate, rails, swing } from './fungate.js';
import { PICKET, RIDE, east } from './funplace.js';
import { yard } from './funyard.js';
import { S } from './kit.js';
import { two } from './upper.js';

const at0 = spot(26, -135);
/** Small wheel with six covered baskets */
function wheel(k, u, v, z) {
  const o = [...k.o], c = z + 2.75, r = 1.65; k.at0(o, u, v, 0.15); k.box(-1.1, -1, z - 0.1, 1.1, 1, z + 0.14, '#5a9a66', S.metal, 'd'); for (const x of [-0.5, 0.5]) { for (const y of [-0.85, 0.85]) k.tube([[x, y, z + 0.1], [x * 0.7, 0, c]], 0.05, 4, '#d9b648', S.metal); k.tube(Array.from({ length: 13 }, (_, i) => [x * 0.7, Math.cos(i * 0.5236) * r, c + Math.sin(i * 0.5236) * r]), 0.035, 3, '#c98ab8', S.metal); for (let i = 0; i < 6; i++) k.tube([[x * 0.7, 0, c], [x * 0.7, Math.cos(i * 1.0472 + 0.5) * r, c + Math.sin(i * 1.0472 + 0.5) * r]], 0.028, 3, '#d9a648', S.metal); }
  for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.5, y = Math.cos(a) * r, h = c + Math.sin(a) * r, [p, q] = [['#c98ab8', '#8a5aa0'], ['#d98f4a', '#d0a63a'], ['#d9b648', '#c98ab8'], ['#4f8fc0', '#3f6fa8'], ['#c98ab8', '#d98f4a'], ['#d98f4a', '#c9604a']][i]; turned(k, 0, y, [[0.34, h - 0.76], [0.6, h - 0.46], [0.56, h - 0.2]], 9, p, S.metal); turned(k, 0, y, [[0.82, h + 0.2], [0.5, h + 0.42], [0.03, h + 0.62]], 4, q, S.metal, 0.785); for (const s of [-0.4, 0.4]) k.pole(s, y, h - 0.4, h + 0.2, 0.02, 0.02, 3, WHITE, S.metal); } k.o = o;
}
export function funeast(ground) {
  const { k, P, g } = at0(ground), put = (x, y, f, ...a) => f(k, ...P(x, y), g(x, y), ...a); coaster(k, P); hoops(k, P, g, PICKET, 1.05, '#d3cba0', { n: 4, step: 1.9, r: 0.04 }); put(...east(26.3, -172.7), wheel); put(RIDE[0], RIDE[1], swing); gate(k, P, g); rails(k, P, g);
  // the hut of the man who runs the ride
  { const o = [...k.o], z = g(38.2, -102.2); k.at0(o, ...P(38.2, -102.2), -0.3); k.box(-0.9, -0.8, z - 0.1, 0.9, 0.8, z + 1.05, '#a9b4b4', S.metal, 'du'); k.window(-0.85, z + 1.05, 0.85, z + 2, -0.8, { n: 2, col: '#8a9a9a', pane: '#39464c' }); k.box(-0.9, -0.76, z + 1.05, 0.9, 0.8, z + 2.05, '#5d6a6c', S.metal, 'du'); k.box(-1.15, -1.1, z + 2.05, 1.15, 1, z + 2.16, '#d9dcdb', S.metal); k.o = o; } hoops(k, P, g, [[37.4, -96.4], [34.2, -101.4], [30.6, -106.6], [28.8, -110.8]], 1.15, TEAL, { n: 2, step: 2.2 });
  { const L = [[28.8, -111.4], [29.6, -115], [31.8, -119.2], [36.6, -122.4], [41.4, -124.9]].map((p) => P(...p)), h = L.map((p) => k.ground(...p)); wall(k, L, 0.3, (i) => h[i] - 0.2, (i) => h[i] + 0.3, { right: '#b9b3a4', left: '#b9b3a4', top: '#c9c3b4', m: S.concrete }); } { const L = [[7.4, -141.5], [14.6, -140.5], [21.9, -139.2], [24.6, -136], [26.8, -132.6]].map((p) => P(...p)), h = L.map((p) => k.ground(...p)); wall(k, L, 0.3, (i) => h[i] - 0.2, (i) => h[i] + [0.15, 0.7, 1.15, 1.05, 0.9][i], { right: '#cfc6b0', left: '#cfc6b0', top: '#ddd5c2' }); }
  // pergola: blue frames that lean forward under a flat blue roof, before it small rides for a coin
  { const o = [...k.o], L = 15.9, z = g(14, -107); k.at0(o, ...P(6.6, -105.4), -0.254); k.box(-0.4, -0.6, z + 2.25, L + 0.4, 1, z + 2.4, '#6fa39a', S.rib); for (let i = 0; i <= 6; i++) { const x = (i * L) / 6; k.beam([x, 0.8, z - 0.2], [x, 0.7, z + 2.3], 0.12, 0.12, BLUE, S.metal); k.beam([x, 0.75, z + 1.3], [x, -0.5, z + 2.3], 0.09, 0.09, BLUE, S.metal); } k.box(0, 0.72, z + 0.45, L, 0.8, z + 0.53, BLUE, S.metal); [[YELLOW, RED], ['#d9d6cc', BLUE], [RED, YELLOW], ['#5f9a5a', YELLOW], ['#d98f4a', '#3f86b0'], ['#c98ab8', '#d9d6cc'], [BLUE, RED], ['#d9d6cc', '#5f9a5a'], [RED, '#d9d6cc']].forEach(([a, b], i) => { const x = 0.9 + i * 1.75, y = -1.1 + 0.2 * Math.sin(i * 2.3); k.box(x - 0.3, y - 0.45, z - 0.1, x + 0.3, y + 0.45, z + 0.3, '#5d6266', S.metal, 'd'); ball(k, x, y, z + 0.62, 0.62, 0.3, 0.32, a, S.metal, 1.4 + 0.3 * Math.sin(i), 7, 4); k.box(x - 0.2, y - 0.1, z + 0.8, x + 0.2, y + 0.3, z + 1.25, b, S.metal, 'd'); }); k.o = o; }
  // blue frames over the way to the hall of the bumper cars
  for (const [x, y] of [[42.4, -87.4], [44.6, -83.4]]) { const o = [...k.o], z = g(x, y); k.at0(o, ...P(x, y), 0.55); for (const s of [-1.9, 1.9]) k.box(s - 0.06, -0.06, z - 0.2, s + 0.06, 0.06, z + 2.5, '#3f7fb0', S.metal, 'd'); k.box(-2, -0.5, z + 2.5, 2, 0.5, z + 2.62, '#3f7fb0', S.metal); k.o = o; }
  yard(k, P, g);
  // paddle boats laid up on the grey ground
  for (const [x, y, a, c, q] of [[20.6, -176.2, 0.5, WHITE, '#4a9aa0'], [21.6, -177.6, 0.6, '#d9d6cc', '#a86a8a'], [20.4, -179.6, 0.4, '#3f86b8', '#5f9a5a'], [22.4, -179.4, 0.9, '#3f78b0', '#d9d6cc']]) { const [X, Y] = east(x + 1.6, y), o = [...k.o], z = g(X, Y); k.at0(o, ...P(X, Y), a); skin(k, [[0.6, 0.02], [0.8, 0.35], [0.62, 0.38], [0.45, 0.22], [0.02, 0.2]].map(([r, h]) => Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * TURN) * r * 1.6, Math.sin((i / 10) * TURN) * r, z + h])), c, S.metal, true); k.box(-0.3, -0.4, z + 0.3, 0.1, 0.4, z + 0.62, q, S.plain, 'd'); k.o = o; }
  put(15.5, -98.6, twin, 11, 0.5); put(28.6, -127.6, twin, 10, 1); put(46.8, -126.7, twin, 11.3, 1.07, 0.95); return { k };
}
