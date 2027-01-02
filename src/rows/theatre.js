// The Akhmeteli theatre: a long white wing with two rows of wide windows under flat arches, the name in dark letters over the passage to the yard; in line with it the foyer:
// bays of glass between pale piers, a long balcony with a rail, a blank field with the signature of the director. Behind the foyer the hall steps forward to the street.
// After two photographs of this front (looked at only); the camera of the second was worked out from the corner of the house, the nine windows and the tower behind, and the front was set upright from it.
// The sides of the hall, the back and the roof are assumed.
import { S } from './kit.js';
import { letters, opener, round } from './parts.js';
import { SOUTH } from './sheet.js';

const ZERO = 31, WHITE = '#dfe0de', HOOD = '#b4ae9c', JAMB = '#b9b0a0', FRAME = '#b4b5b2', DARK = '#1f2226', PALE = '#cbc5af', CLOTH = ['#8a95a4', '#747c8a', '#9a958c', '#686f7b'];
const E = [36, 39.33], F = 34.4, TOP = 42.72, V = 0.88, WING = 27.7; // sills of the two rows, lower and upper edge of the white wall, flatness of the arches, length of the wing with the arches
const O = [-350.8, -1469.1], q = (x, y) => [x - O[0], y - O[1]];
/** Outline of the house, against the clock */
const R = [[-303.3, -1455.5], [-303.3, -1469.1], [-275.3, -1469.1], [-275.2, -1446.3], [-322.9, -1446.3], [-322.9, -1434.3], [-350.7, -1434.3], [-350.8, -1455.5]].map((p) => q(...p));
export const theatreTop = () => TOP - ZERO;
export function theatre(ground) {
  const k = opener(SOUTH, ZERO)(ground), low = 29.6, o = [...k.o];
  /** One window under a flat arch: three panes and curtains far back between pale cheeks, before them the hood */
  const arch = (x, z, n, fine) => {
    const a = x - 1.06, b = x + 1.06, h = 1.85 * V; k.sheet(a, z, b, z + h, 0.27, DARK, S.gloss);
    for (const [s, t] of [[0, 0.26 + 0.1 * (n % 4)], [0.84 - 0.12 * (n % 3), 1]]) k.sheet(a + s * 2.12, z, a + t * 2.12, z + h, 0.262, CLOTH[(n * 3 + (s ? 1 : 0)) % 4], S.gloss);
    if (fine) { for (const u of [a + 0.03, a + 0.72, b - 0.72, b - 0.03]) k.box(u - 0.045, 0.2, z, u + 0.045, 0.27, z + h, FRAME, S.metal, 'l'); k.box(a, 0.2, z, b, 0.27, z + 0.07, FRAME, S.metal, 'l'); k.box(x - 1.38, -0.4, z + 2 * V, x + 1.38, 0.02, z + 2.05 * V, '#77736a', S.plain, 'l'); } else for (const u of [a + 0.72, b - 0.72]) k.sheet(u - 0.045, z, u + 0.045, z + h, 0.25, FRAME, S.metal);
    for (const [c, d] of [[x - 1.26, a], [b, x + 1.26]]) k.box(c, 0.015, z, d, 0.27, z + 1.6 * V, JAMB, S.plain, 'ldu'); const m = fine ? 6 : 3;
    k.plate([[x - 1.365, z + 1.4 * V], [x - 1.25, z + 1.4 * V], ...Array.from({ length: 2 * m - 1 }, (_, i) => { const t = (i + 1) / m - 1; return [x + 1.25 * t, z + (1.4 + 0.42 * (1 - t * t)) * V]; }), [x + 1.25, z + 1.4 * V], [x + 1.365, z + 1.4 * V], [x + 1.365, z + 2 * V], [x - 1.365, z + 2 * V]], 0.02, 0.38, HOOD, S.plain);
  };
  /** Glass from wall to wall with curtains behind it: n panes, `on` tells the colour of each */
  const panes = (a, b, z0, z1, y, n, on, col = FRAME) => {
    const w = (b - a) / n; for (let j = 0; j < n; j++) { const c = on(j); k.sheet(a + w * j, z0, a + w * (j + 1), z1, y, c, S.gloss); } for (let j = 0; j <= n; j++) k.box(a + w * j - 0.04, y - 0.07, z0, a + w * j + 0.04, y, z1, col, S.metal, 'l'); for (const z of [z0, z1 - 0.07]) k.box(a, y - 0.06, z, b, y, z + 0.07, col, S.metal, 'l');
  };
  /** One bay of the foyer above the balcony: two bands of glass in pale frames, or the blank field over a band with a door */
  const bay = (a, b, n, blank) => {
    const pale = (x0, z0, x1, z1, d = 0.07) => k.box(x0, -d, z0, x1, 0.001, z1, PALE, S.plain);
    if (blank) { k.sheet(a, 38.12, b, 41.28, -0.005, WHITE, S.plain); pale(a, 37.9, b, 38.12, 0.1); pale(a, 41.28, b, 41.5, 0.1); panes(a, a + 1.95, 35.7, 37.9, 0.18, 2, (j) => CLOTH[j % 2]); panes(a + 3.6, b, 35.7, 37.9, 0.18, 2, (j) => CLOTH[2 + j % 2]); panes(a + 1.95, a + 3.6, 35.66, 37.9, 0.16, 2, () => DARK, '#d8d9d6'); k.box(a + 1.95, 0.05, 37.3, a + 3.6, 0.16, 37.42, '#d8d9d6', S.metal, 'l'); return; }
    panes(a, b, 35.7, 37.85, 0.18, n, (j) => CLOTH[(j * 3) % 4]); panes(a, b, 38.8, 41.35, 0.18, n, (j) => CLOTH[(j * 2 + 1) % 4]); pale(a - 0.02, 37.85, b + 0.02, 38.12); pale(a - 0.02, 38.58, b + 0.02, 38.8, 0.12); pale(a - 0.02, 41.35, b + 0.02, 41.56); 
  };
  const foyer = (L, from, P, blank) => { // P: piers [from, to]
    const cut = []; P.slice(1).forEach(([c], i) => { const a = P[i][1]; if (i !== blank) cut.push([a, 35.7, c, 37.85], [a, 38.8, c, 41.35]); else cut.push([a, 35.7, c, 37.9]); });
    k.holed(from, F, L, TOP, cut, 0, 0.18, WHITE, S.plain, PALE); P.slice(1).forEach(([c], i) => bay(P[i][1], c, 4, i === blank)); for (const [a, b] of P) k.box(a, -0.16, 35.6, b, 0.001, TOP - 0.1, PALE, S.plain);
  };
  /** Ground floor of the foyer: dark glass behind white frames between piers, a door in the middle bay; before it the balcony with its rail */
  const below = (g, L, from, P, door) => {
    const d = 0.5, white = '#d9dad6', s = g + 0.75; k.sheet(from, low, L, F + 0.3, d, '#8f8a7a', S.plain); k.quad([from, d, F + 0.3], [L, d, F + 0.3], [L, 0, F + 0.3], [from, 0, F + 0.3], '#a9a698', S.plain);
    for (const [a, b] of P) k.box(a - 0.05, 0.05, low, b + 0.05, d, F + 0.3, PALE, S.plain, 'l');
    P.slice(1).forEach(([c], i) => { const a = P[i][1] + 0.05, b = c - 0.05; if (i === door) { panes(a, a + 1.9, s, F + 0.25, d - 0.03, 2, () => '#3b3a35', white); panes(a + 3.5, b, s, F + 0.25, d - 0.03, 2, () => '#3b3a35', white); panes(a + 1.9, a + 3.5, g + 0.05, F - 0.5, d - 0.04, 2, () => DARK, '#eceded'); k.sheet(a + 1.9, F - 0.5, a + 3.5, F + 0.25, d - 0.04, DARK, S.gloss); k.sheet(a + 2.5, F - 0.16, a + 2.9, F, d - 0.06, '#2f8a55', S.plain); }
      else { panes(a, b, s, F + 0.25, d - 0.03, 5, (j) => (j % 3 ? '#3b3a35' : '#33332f'), white); for (const u of [0.3, 0.72]) { const x = a + (b - a) * u; k.sheet(x, s + 0.75, x + 0.62, s + 1.5, d - 0.06, '#e6e4df', S.plain); k.sheet(x - 0.01, s + 1.42, x + 0.63, s + 1.56, d - 0.065, '#9c2f33', S.plain); k.sheet(x - 0.01, s + 0.72, x + 0.63, s + 0.8, d - 0.065, '#9c2f33', S.plain); } } });
    k.box(from, d, low, L, d + 0.01, s, '#aca68f', S.plain, 'l'); k.box(from + 0.05, -1.15, F + 0.3, L, 0, 35.62, '#c6c0aa', S.plaster, 'd'); k.flat([[from + 0.05, -1.15], [L, -1.15], [L, 0], [from + 0.05, 0]], 35.625, '#8d8a7e', S.concrete); k.tube([[from + 0.15, -0.95, 35.98], [L - 0.05, -0.95, 35.98]], 0.06, 6, '#6e5a4c', S.metal); for (let x = from + 1.5; x < L; x += 5.9) k.tube([[x, -0.95, 35.6], [x, -0.95, 35.98]], 0.03, 5, '#6e5a4c', S.metal);
  };
  /** The west side: seven bays of arches, in the upper row four windows are left, all others are closed with white boards; a plain band, a worn ground floor with a door and a dark poster */
  const west = (L, g) => {
    const X = Array.from({ length: 7 }, (_, j) => 1.72 + j * 2.98), sand = '#bcae95', worn = '#9c8d76', pale = '#d9d5ca', b = 0.3; k.sheet(0, F, L, 36, 0, '#cdbfa6', S.plaster); k.sheet(0, 36, L, 38.3, 0, pale, S.plaster); k.sheet(0, 38.3, L, 39.33, 0, sand, S.plaster); k.sheet(0, 41.2, L, TOP, 0, sand, S.plaster);
    const cut = X.map((x) => [x - 1.15, 39.33, x + 1.15, 40.95]); k.holed(0, 39.33, L, 41.2, cut, 0, 0.27, pale, S.plaster, JAMB);
    X.forEach((x, j) => { const open = j < 2 || j > 4;
      for (const e of E) { const up = e > 38, h = up ? 1.62 : 1.5, arc = Array.from({ length: 9 }, (_, t) => { const c = t / 4 - 1; return [x + 1.28 * c, e + h - 0.42 + 0.42 * (1 - c * c)]; });
        if (up) { k.sheet(x - 1.15, e, x + 1.15, e + h, 0.25, open ? '#27313b' : '#e6e4df', open ? S.gloss : S.plain); if (open) { k.sheet(x - 1.1, e, x - 0.5 - (j % 2) * 0.25, e + h, 0.245, CLOTH[j % 4], S.gloss); for (const u of [-1.11, -0.4, 0.4, 1.11]) k.box(x + u - 0.04, 0.17, e, x + u + 0.04, 0.25, e + h, '#e9e9e6', S.metal, 'l'); } } else k.sheet(x - 1.15, e, x + 1.15, e + h - 0.05, -0.006, '#e6e4df', S.plain);
        k.plate([[x - 1.46, e + h - 0.42], ...arc, [x + 1.46, e + h - 0.42], [x + 1.46, e + h + 0.1], [x - 1.46, e + h + 0.1]], -0.14, 0.3, '#e9e6dc', S.plain); } });
    // where the paint has come off
    for (const [x, z, w, h, c] of [[0.2, 38.32, 5.6, 0.86, '#a49b8c'], [7, 38.4, 1.7, 0.5, '#d6d1c4'], [9.4, 38.62, 2.5, 0.4, '#d6d1c4'], [12.3, 38.36, 1.5, 0.62, '#d6d1c4'], [14.3, 38.5, 2.7, 0.55, '#d6d1c4'], [17.6, 38.34, 2.2, 0.8, '#d6d1c4'], [8.2, 41.55, 2.3, 0.2, '#93705a'], [18.1, 41.5, 2.5, 0.3, '#93705a'], [0.3, 41.4, 0.7, 0.4, '#8b7a66'], [5.2, 42.3, 3.2, 0.2, worn], [12.6, 42.1, 2.2, 0.28, worn]])
      k.poly([[x, z + h * 0.4], [x + w * 0.16, z + h * 0.06], [x + w * 0.4, z + h * 0.24], [x + w * 0.62, z], [x + w * 0.86, z + h * 0.2], [x + w, z + h * 0.55], [x + w * 0.88, z + h], [x + w * 0.55, z + h * 0.82], [x + w * 0.3, z + h], [x + w * 0.08, z + h * 0.86]], -0.007, c, S.plaster);
    for (let j = 0; j <= 7; j++) k.sheet(0.2 + j * 2.98, 38.1, 0.23 + j * 2.98, TOP - 0.1, -0.008, '#8f8471', S.plain);
    k.sheet(0, low, L, F, b, '#c6b79d', S.plaster); k.quad([0, b, F], [L, b, F], [L, 0, F], [0, 0, F], '#978a74', S.plain); k.box(L - 0.75, 0.02, low, L, b, F, '#cdbfa6', S.plaster, 'd'); k.sheet(0, low, L, g + 0.35, b - 0.01, '#9b917f', S.plaster);
    for (const [x, w, h] of [[0.6, 1.9, 0.85], [2.95, 1.95, 0.85], [8.1, 2.4, 0.42], [14.4, 2.7, 0.5]]) { k.sheet(x, F - h - 0.05, x + w, F - 0.05, b - 0.02, '#3b2f29', S.glassDark); k.box(x - 0.04, b - 0.09, F - h - 0.11, x + w + 0.04, b, F - h - 0.05, '#9b8d76', S.plain, 'l'); }
    k.box(5.35, b - 0.42, F - 0.75, 6.2, b, F - 0.1, '#dcdcd6', S.metal, 'l'); round(k, 5.72, F - 0.43, 0.24, b - 0.425, 0.01, { g: '#9ea19e', rim: '#c9cac6' }); k.sheet(11.2, g + 0.15, 12.3, g + 2.55, b - 0.03, '#26272e', S.metal); k.box(11, b - 0.5, low, 12.5, b, g + 0.16, '#8f8a7e', S.concrete, 'dl'); k.sheet(11.4, F - 0.35, 12, F - 0.05, b - 0.03, '#2b2826', S.glassDark);
    k.box(9.7, -0.14, F + 0.02, 13.45, 0, 36.05, '#23302c', S.plain, 'l'); for (const [x, z, w, h, c] of [[10, 34.7, 0.5, 0.9, '#8f9a92'], [10.7, 34.55, 0.6, 1.1, '#cfd3cb'], [11.4, 34.8, 0.45, 0.75, '#5d6a62'], [11.9, 34.6, 0.7, 1.05, '#c3c8bf'], [12.7, 34.7, 0.5, 0.9, '#7b877f']]) k.poly([[x, z], [x + w, z], [x + w * 0.9, z + h * 0.6], [x + w * 0.62, z + h], [x + w * 0.35, z + h], [x + w * 0.08, z + h * 0.62]], -0.145, c, S.plain);
    k.tube([[0.06, -0.08, g + 0.3], [0.06, -0.08, TOP - 0.1]], 0.06, 6, '#a3947f', S.metal);
  };
  R.forEach((A, i) => {
    k.o = [...o]; const B = R[(i + 1) % 8], L = k.wall(A, B), front = i === 3, g = Math.min(k.ground(...A), k.ground(...B));
    k.box(-0.04, -0.06, TOP - 0.08, L + 0.04, 0.12, TOP + 0.02, '#4d4a47', S.metal);
    if (front) {
      const X = Array.from({ length: 9 }, (_, j) => 1.62 + j * 3.03), cut = E.flatMap((e) => X.map((x) => [x - 1.26, e, x + 1.26, e + 1.85 * V])); k.holed(0, F, WING, TOP, cut, 0, 0.27, WHITE, S.plain, JAMB); cut.forEach((c, j) => arch((c[0] + c[2]) / 2, c[1], j * 7 + 3, true));
      // under the wing: low windows in a plain wall, the passage with a dark gate, a door under an awning of bent metal
      const a = 15.75, b = 21.45, wall = '#c4bda6'; k.sheet(0, low, a, F, 0.06, wall, S.plaster); k.sheet(b, low, WING, F, 0.06, wall, S.plaster); k.box(a, 0.06, low, b, 5.5, F, '#77715f', S.plain, 'flr'); k.sheet(a, low, b, F, 5.5, '#3a362f', S.plain); k.quad([0, 0.06, F], [WING, 0.06, F], [WING, 0, F], [0, 0, F], '#a7a598', S.plain); k.box(a - 0.05, -0.02, F - 0.02, b + 0.05, 0.02, F + 0.03, '#6d6a62', S.metal);
      for (const [x, w, n] of [[1.35, 1.7, 3], [4.15, 2, 3], [7.05, 2, 3], [10.1, 1.9, 3], [13, 1.6, 2], [22.2, 1, 1]]) k.window(x, F - 0.5, x + w, F - 0.04, 0.05, { n, col: '#cfcec8', m: S.glassDark }); k.window(14.62, F - 1.25, 15.2, F - 0.04, 0.05, { n: 1, sub: 0.55, col: '#cfcec8', m: S.glassDark });
      k.sheet(26, g, 27.1, g + 2.15, 0.04, '#8a8577', S.metal); k.sheet(26.42, g + 0.95, 26.68, g + 1.9, 0.03, DARK, S.glassDark); const C = [[0, F - 0.02], [0.45, F - 0.08], [0.85, F - 0.24], [1.15, F - 0.5]]; C.slice(1).forEach(([y, z], j) => k.quad([22.95, -y, z], [26.95, -y, z], [26.95, -C[j][0], C[j][1]], [22.95, -C[j][0], C[j][1]], '#c9ccca', S.metal));
      for (const x of [23, 26.9]) k.tube([[x, 0, F - 0.5], [x, -1.13, F - 0.5]], 0.02, 4, '#8b8d8d', S.metal); k.tube([[WING + 0.22, -0.07, F + 1.3], [WING + 0.22, -0.07, 41.6]], 0.06, 6, '#a3947f', S.metal);
      const ink = '#34363a'; letters(k, 'ახმეტელის თეატრი', 15.5, 35.12, 21.15, 35.5, 0, ink, { thick: 0.07, px: 64, weight: 800 }); letters(k, 'AKHMETELI THEATRE', 15.65, 34.58, 20.95, 34.92, 0, ink, { thick: 0.07, px: 64, weight: 800 }); round(k, 21.68, 35.07, 0.36, 0, 0.09, { g: '#33302f', rim: '#2a2726' });
      const P = [[28.75, 29.1], [34.45, 35.1], [40.5, 41.15], [46.5, L]]; foyer(L, WING, P, 1); below(g, L, WING, P, 1);
      // the signature in bent metal between two bars
      const z = (u) => 39.95 + (u - 36.1) * 0.27, T = (pts, r = 0.035) => k.tube(pts.map(([u, h]) => [u, -0.12, z(u) + h]), r, 4, '#5d4f3c', S.metal); T([[36.4, -0.08], [39.2, -0.02]], 0.03); T([[36.9, 0.2], [39.2, 0.2]], 0.03); T([[36.15, 0.1], [36.3, 0.42], [36.42, 0.1], [36.5, -0.3], [36.35, -0.2], [36.75, 0.22], [36.85, 0.02], [37, 0.18], [37.08, 0]]); T([[37.4, 0.05], [37.62, 0.45], [37.6, 0], [37.85, 0.38], [37.9, -0.28], [37.78, -0.1], [38.1, 0.3], [38.2, 0], [38.35, 0.28], [38.55, -0.04], [38.9, 0.02]]); T([[39.2, -0.05], [39.15, 0.28], [39.32, 0.34], [39.38, 0.1], [39.2, 0.06]]);
    } else if (i === 5) { const P = Array.from({ length: 5 }, (_, j) => [(L - 0.65) * j / 4, (L - 0.65) * j / 4 + 0.65]); foyer(L, 0, P, -1); k.sheet(0, low, L, F + 0.02, 0, '#c4bda6', S.plaster); }
    else if (i === 6) west(L, g); else if (i === 4) { k.sheet(0, F, L, TOP, 0, WHITE, S.plain); k.sheet(0, low, L, F, 0, '#c4bda6', S.plaster); for (const x of [0, L - 0.6]) k.box(x, -0.16, F, x + 0.6, 0.001, TOP - 0.1, PALE, S.plain); k.box(0.6, -0.1, 41.28, L - 0.6, 0.001, 41.5, PALE, S.plain); }
    else {
      const n = Math.max(1, Math.floor((L - 0.6) / 3.03)), w = (L - 0.6) / n, X = Array.from({ length: n }, (_, j) => 0.3 + (j + 0.5) * w), cut = E.flatMap((e) => X.map((x) => [x - 1.26, e, x + 1.26, e + 1.85 * V])); k.holed(0, low, L, TOP, cut, 0, 0.27, WHITE, S.plain, JAMB); cut.forEach((c, j) => arch((c[0] + c[2]) / 2, c[1], j * 7 + i * 3, false));
      for (const x of X) { k.sheet(x - 1.05, F - 1.1, x + 1.05, F - 0.3, -0.02, '#cfcec8', S.metal); for (const u of [-0.98, -0.31, 0.36]) k.sheet(x + u, F - 1.03, x + u + 0.62, F - 0.37, -0.03, DARK, S.glassDark); } k.box(-0.02, -0.05, low, L + 0.02, 0, g + 0.5, '#a7a499', S.concrete, 'ld');
    }
  });
  k.o = [...o]; k.flat(R, TOP - 0.45, '#5b5a57', S.roof); R.forEach((A, i) => { k.o = [...o]; const L = k.wall(R[(i + 1) % 8], A); k.sheet(0, TOP - 0.45, L, TOP, 0.001, '#c9c8c2', S.plain); }); k.o = [...o];
  for (const [x, y, a, b, h] of [[-292, -1461, 9, 6, 1.9], [-340, -1446, 2.2, 1.6, 0.9], [-318, -1452, 1.4, 1.4, 0.8]]) { const [u, v] = q(x, y); k.box(u - a / 2, v - b / 2, TOP - 0.45, u + a / 2, v + b / 2, TOP + h - 0.4, '#b9b7b0', S.plaster, 'd'); }
  return { k };
}
