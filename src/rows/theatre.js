// The Akhmeteli theatre: white walls, two rows of wide windows under flat arches of pale concrete, a ground floor that lies back, the name in dark letters over the way in.
// After one photograph of its street front (looked at only): heights and distances were worked out from the rows of windows. That front faces north, for the houses mirrored in its panes stand in the sun.
// The other sides, the ground floor below the edge of the photograph and the roof are assumed.
import { S } from './kit.js';
import { letters, opener, round } from './parts.js';
import { SOUTH } from './sheet.js';

const ZERO = 31, WHITE = '#dfe0de', HOOD = '#a8a295', JAMB = '#b9b0a0', FRAME = '#a9aaa8', DARK = '#1f2226', CLOTH = ['#8a95a4', '#6b7482', '#9a9388', '#565d69'];
const E = [37.1, 40.88], F = 35.3, TOP = 44.7; // sills of the two rows, lower and upper edge of the white wall
const O = [-350.8, -1469.1], q = (x, y) => [x - O[0], y - O[1]];
/** Outline of the house, against the clock */
const R = [[-303.3, -1455.5], [-303.3, -1469.1], [-275.3, -1469.1], [-275.2, -1446.3], [-322.9, -1446.3], [-322.9, -1434.3], [-350.7, -1434.3], [-350.8, -1455.5]].map((p) => q(...p));
export const theatreTop = () => TOP - ZERO;
export function theatre(ground) {
  const k = opener(SOUTH, ZERO)(ground), low = 29.6, o = [...k.o];
  /** One window: three panes and curtains far back between pale cheeks, before them the hood with its flat arch */
  const bay = (x, z, n, fine) => {
    const a = x - 1.06, b = x + 1.06; k.sheet(a, z, b, z + 1.85, 0.27, DARK, S.gloss);
    for (const [s, t] of [[0, 0.26 + 0.1 * (n % 4)], [0.84 - 0.12 * (n % 3), 1]]) k.sheet(a + s * 2.12, z, a + t * 2.12, z + 1.85, 0.262, CLOTH[(n * 3 + (s ? 1 : 0)) % 4], S.gloss);
    if (fine) { for (const u of [a + 0.03, a + 0.72, b - 0.72, b - 0.03]) k.box(u - 0.045, 0.2, z, u + 0.045, 0.27, z + 1.85, FRAME, S.metal, 'l'); k.box(a, 0.2, z, b, 0.27, z + 0.07, FRAME, S.metal, 'l'); k.box(x - 1.3, -0.04, z - 0.06, x + 1.3, 0.2, z, WHITE, S.plain, 'l'); k.box(x - 1.38, -0.4, z + 2, x + 1.38, 0.02, z + 2.05, '#77736a', S.plain, 'l'); } else for (const u of [a + 0.72, b - 0.72]) k.sheet(u - 0.045, z, u + 0.045, z + 1.85, 0.25, FRAME, S.metal);
    for (const [c, d] of [[x - 1.26, a], [b, x + 1.26]]) k.box(c, 0.015, z, d, 0.27, z + 1.6, JAMB, S.plain, 'ldu'); const m = fine ? 6 : 3;
    k.plate([[x - 1.365, z + 1.4], [x - 1.25, z + 1.4], ...Array.from({ length: 2 * m - 1 }, (_, i) => { const t = (i + 1) / m - 1; return [x + 1.25 * t, z + 1.4 + 0.42 * (1 - t * t)]; }), [x + 1.25, z + 1.4], [x + 1.365, z + 1.4], [x + 1.365, z + 2], [x - 1.365, z + 2]], 0.02, 0.38, HOOD, S.plain);
  };
  R.forEach((A, i) => {
    k.o = [...o]; const B = R[(i + 1) % 8], L = k.wall(A, B), front = i === 5, g = Math.min(k.ground(...A), k.ground(...B)), n = front ? 9 : Math.max(1, Math.floor((L - 0.6) / 2.985)), w = front ? 2.985 : (L - 0.6) / n, X = Array.from({ length: n }, (_, j) => (front ? 0.62 : 0.3) + (j + 0.5) * w), cut = E.flatMap((e) => X.map((x) => [x - 1.26, e, x + 1.26, e + 1.85]));
    k.holed(0, front ? F : low, L, TOP, cut, 0, 0.27, WHITE, S.plain, JAMB); cut.forEach((c, j) => bay((c[0] + c[2]) / 2, c[1], j * 7 + i * 3, front)); k.box(-0.04, -0.06, TOP - 0.08, L + 0.04, 0.12, TOP + 0.02, '#77766f', S.metal);
    if (front) { // the ground floor lies back: rows of three panes between pale piers, the way in under the name, a plain panel at the end
      const d = 0.55, ink = '#34363a', pale = '#b5a994'; k.sheet(0, low, L, F, d, '#b9b2a2', S.plain); k.quad([0, d, F], [L, d, F], [L, 0, F], [0, 0, F], '#8c8a84', S.plain);
      for (const x of [1.42, 4.4, 7.33, 10.27, 13.2]) k.window(x, g + 1.15, x + 2, F - 0.06, d - 0.03, { n: 3, sub: 0.7, col: '#cfcec8', m: S.glassDark }); for (const x of [0.02, 3.68, 6.63, 9.57, 12.52, 15.46, 21.5]) k.box(x, 0.12, low, x + (x > 21 ? 0.62 : 0.44), d, F, pale, S.plain, 'l');
      k.sheet(15.9, g - 0.2, 21.5, F, d - 0.02, '#17191c', S.plain); for (let j = 0; j < 4; j++) { const x = 15.95 + j * 1.39; k.window(x, g + 0.18, x + 1.33, F - 0.12, d - 0.05, { n: 2, sub: 0.76, col: '#5b4a3f', m: S.shop }); } k.box(15.6, -1.6, low, 21.9, d, g + 0.16, '#a19f97', S.concrete, 'ld');
      k.window(22.22, g + 1.15, 24.2, F - 0.06, d - 0.03, { n: 3, sub: 0.7, col: '#cfcec8', m: S.glassDark }); k.box(24.3, 0.3, low, L - 0.02, d, F, '#a59a86', S.plain, 'l');
      letters(k, 'ახმეტელის თეატრი', 15.75, E[0] - 1.02, 21.3, E[0] - 0.62, 0, ink, { thick: 0.07, px: 64, weight: 800 }); letters(k, 'AKHMETELI THEATRE', 15.95, E[0] - 1.63, 21.15, E[0] - 1.31, 0, ink, { thick: 0.07, px: 64, weight: 800 }); round(k, 21.93, E[0] - 1.11, 0.36, 0, 0.09, { g: '#33302f', rim: '#2a2726' });
    } else { for (const x of X) { k.sheet(x - 1.05, g + 1.1, x + 1.05, F - 0.01, -0.02, '#cfcec8', S.metal); for (const u of [-0.98, -0.31, 0.36]) k.sheet(x + u, g + 1.17, x + u + 0.62, F - 0.08, -0.03, DARK, S.glassDark); } k.box(-0.02, -0.05, low, L + 0.02, 0, g + 0.5, '#a7a499', S.concrete, 'ld'); }
  });
  k.o = [...o]; k.flat(R, TOP - 0.45, '#5b5a57', S.roof); R.forEach((A, i) => { k.o = [...o]; const L = k.wall(R[(i + 1) % 8], A); k.sheet(0, TOP - 0.45, L, TOP, 0.001, '#c9c8c2', S.plain); }); k.o = [...o];
  for (const [x, y, a, b, h] of [[-292, -1461, 9, 6, 1.9], [-340, -1446, 2.2, 1.6, 0.9], [-318, -1452, 1.4, 1.4, 0.8]]) { const [u, v] = q(x, y); k.box(u - a / 2, v - b / 2, TOP - 0.45, u + a / 2, v + b / 2, TOP + h - 0.4, '#b9b7b0', S.plaster, 'd'); }
  return { k };
}
