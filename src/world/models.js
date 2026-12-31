// Street furniture, modelled to published dimensions (metres). Forward is +x, the kerb side is -y.
import { Kit, M } from './kit.js';
import { bench, bin, containers, gate, gym, liftgate, slide, swing, tap } from './gear.js';

/** The folds between the two halves of an articulated bus */
export function bellows(L = 1.35, W = 2.4, H = 2.95) { const k = new Kit(), xs = [], rs = [], n = 11; for (let i = 0; i < n; i++) { const w = W / 2 - (i % 2) * 0.07, z = H - (i % 2) * 0.07; xs.push(-L / 2 + (i / (n - 1)) * L); rs.push([[0, 0.42], [w * 0.95, 0.42], [w, 0.55], [w, z - 0.3], [w - 0.2, z], [0, z]]); } return k.loft(xs, rs, () => ['#232426', M.matte], false); }

const STEEL = '#1d1f21', CONC = '#a5a39c';
/** Heads of traffic lights that look along x: [y, foot] */
const heads = (k, at) => { for (const [y, z] of at) { k.box(-0.07, y - 0.16, z, 0.2, y + 0.16, z + 0.95, '#131415', M.pole); for (const [m, dz] of [[M.red, 0.78], [M.amber, 0.475], [M.green, 0.17]]) k.quad([0.205, y - 0.1, z + dz - 0.1], [0.205, y + 0.1, z + dz - 0.1], [0.205, y + 0.1, z + dz + 0.1], [0.205, y - 0.1, z + dz + 0.1], '#3a3a3a', m, undefined, [1, 0, 0]); } };
/** Black pole of a traffic light, its foot in black and white bands */
const striped = (k, r, top) => { k.pole(0, 0, 0, 0.12, r + 0.04, r + 0.04, 8, '#1a1c1d', M.pole); for (let i = 0; i < 4; i++) k.pole(0, 0, 0.12 + i * 0.26, 0.38 + i * 0.26, r + 0.012, r + 0.012, 8, i % 2 ? '#1a1c1d' : '#d6d8d6', M.pole); return k.pole(0, 0, 1.16, top, r, r * 0.85, 8, '#1a1c1d', M.pole); };
/** Mast of seven metres with a boom of length L over the lanes, to its right (s 1) or left: a pair of bars near the mast, a single one beyond, a light at its end over a small round camera and a light on the mast */
const boom = (s, L) => {
  const k = striped(new Kit(), 0.085, 6.95), C = '#1a1c1d', bar = (a, b, z0, z1, r) => k.tube([[0, s * a, z0], [0, s * b, z1]], r, 6, C, M.pole), at = (v) => 6.3 + v * 0.03; bar(0, L - 0.1, at(0), at(L), 0.045); bar(0, L * 0.52, 6.58, 6.58 + L * 0.0156, 0.035); for (const t of [0.12, 0.32, 0.52]) k.box(-0.05, s * L * t - 0.09, at(L * t), 0.05, s * L * t + 0.09, 6.6 + L * t * 0.03, C, M.pole);
  k.box(-0.04, s * (L + 0.12) - 0.04, 5.72, 0.04, s * (L + 0.12) + 0.04, 6.2, C, M.pole).box(-0.1, s * (L + 0.12) - 0.1, 5.55, 0.1, s * (L + 0.12) + 0.1, 5.74, '#d9dcdc', M.paint); heads(k, [[s * L, 6.02], [0.02, 2.65]]); k.box(-0.02, -0.07, 1.75, 0.17, 0.11, 2.2, '#131415', M.pole); return k;
};
export const FURNITURE = {
  lamp95: () => mainLamp(8.2, 2.3), lamp8: () => lampPost(8, 1.6), lamp65: () => lampPost(6.5, 1.1), post84: () => concretePost(), lamp42: () => yardLamp(), lamp36: () => new Kit().pole(0, 0, 0, 0.5, 0.09, 0.07, 8, '#141516', M.pole).pole(0, 0, 0.5, 3.3, 0.05, 0.04, 8, '#141516', M.pole).pole(0, 0, 3.3, 3.42, 0.16, 0.19, 10, '#141516', M.pole).pole(0, 0, 3.42, 3.62, 0.15, 0.15, 10, '#fff6e2', M.lamp).pole(0, 0, 3.62, 3.7, 0.21, 0.05, 10, '#141516', M.pole),
  // thick post of green plastic, grey with dust below its cap, with two waists for the reflecting bands, as between the market halls and the petrol station on Khizanishvili street
  bollard: () => { const G = '#1f6152', D = '#575d56', R = '#8b8d84'; return new Kit().pole(0, 0, 0, 0.1, 0.112, 0.112, 12, D, M.rubber).pole(0, 0, 0.1, 0.34, 0.1, 0.1, 12, D, M.rubber).pole(0, 0, 0.34, 0.47, 0.088, 0.088, 12, R, M.paint).pole(0, 0, 0.47, 0.58, 0.1, 0.1, 12, '#47594f', M.rubber).pole(0, 0, 0.58, 0.68, 0.088, 0.088, 12, R, M.paint).pole(0, 0, 0.68, 0.8, 0.1, 0.1, 12, G, M.rubber).pole(0, 0, 0.8, 0.82, 0.1, 0.07, 12, G, M.rubber); },
  // ball of cast iron on a flat foot, as they stand on the kerbs of Khizanishvili street
  ball: () => new Kit().tube([[0, 0, 0], [0, 0, 0.05], [0, 0, 0.06], [0, 0, 0.1], [0, 0, 0.15], [0, 0, 0.235], [0, 0, 0.32], [0, 0, 0.37], [0, 0, 0.395], [0, 0, 0.4]], (t) => [0.15, 0.13, 0.07, 0.09, 0.138, 0.165, 0.138, 0.09, 0.045, 0.004][Math.round(t * 9)], 12, '#2a2c2f', M.pole),
  bin: () => bin(),
  dumpster: () => containers(0),
  dumpster2: () => containers(1),
  gate: () => gate(),
  liftgate: () => liftgate(),
  gym: () => gym(),
  swing: () => swing(),
  tap: () => tap(),
  bench: () => bench(true),
  bench2: () => bench(false),
  sign: () => new Kit().pole(0, 0, 0, 2.6, 0.03, 0.03, 6, '#8d9193', M.metal).box(-0.02, -0.3, 2.1, 0.02, 0.3, 2.7, '#1d58a5', M.paint).box(-0.025, -0.05, 2.2, 0.025, 0.05, 2.6, '#f2f4f2', M.paint),
  // railing of the kerbs of the two avenues after street photographs: posts with a ball, a frame, seven thin bars and a figure of bent flat iron
  rail: () => { const k = new Kit(), C = '#17181a', b = (x0, z0, x1, z1, d, skip) => k.box(x0, -d, z0, x1, d, z1, C, M.pole, skip); b(-0.04, 0, 0.04, 1.08, 0.04); b(-0.055, 0, 0.055, 0.03, 0.055); b(-0.03, 1.08, 0.03, 1.13, 0.03); for (const x of [0.09, 1.91]) b(x - 0.02, 0.1, x + 0.02, 1.03, 0.018); for (const z of [0.1, 0.99]) b(0.04, z, 1.96, z + 0.04, 0.02, 'fb'); for (let i = 0; i < 7; i++) b(0.09, 0.223 + i * 0.105, 1.91, 0.237 + i * 0.105, 0.007, 'fb');
    for (const [x0, z0, x1, z1] of [[0.58, 0.36, 0.58, 0.82], [1.2, 0.36, 1.2, 0.82], [0.58, 0.82, 1.2, 0.82], [0.58, 0.36, 1.2, 0.36], [0.97, 0.82, 0.97, 1], [0.92, 0.12, 0.92, 0.52], [0.1, 0.52, 0.92, 0.52], [1.2, 0.66, 1.9, 0.66], [1.29, 0.3, 1.29, 0.66]]) b(x0 - 0.012, z0 - 0.012, x1 + 0.012, z1 + 0.012, 0.013); return k; },
  /** Shelter: dark frame, glass back and side, advertising panel, bench, roof light; forward (+x) is the way buses go, the road is at -y... the back wall at +y */
  signal: () => { const k = new Kit().pole(0, 0, 0, 5.6, 0.09, 0.07, 8, '#1a1c1d', M.pole).tube([[0, 0, 5.35], [0, -3.6, 5.6]], 0.05, 6, '#1a1c1d', M.pole); heads(k, [[-3.3, 4.75], [0.02, 2.55]]); return k; },
  /** Traffic lights of the two avenues after street photographs: on a boom from the right, on one from the left, on a pole alone */
  boom: () => boom(-1, 5.9), boomleft: () => boom(1, 4.8), stand: () => { const k = striped(new Kit(), 0.06, 3.75); heads(k, [[0.02, 2.65]]); return k; },
  slide: () => slide(),
  /** Street kiosk: panelled booth on a plinth, serving window with goods behind the glass, counter, awning, lit sign, side door, air conditioner */
  kiosk: () => {
    const k = new Kit(), W = '#d8d9d4', G = '#1f6d55', D = '#2a2e30'; k.box(-1.28, -1.88, 0, 1.28, 1.88, 0.16, '#77756f').box(-1.25, -1.85, 0.16, 1.25, 1.85, 2.5, W, M.paint, 'ud'); for (const y of [-1.85, -0.62, 0.62, 1.85]) k.box(1.25, y - 0.035, 0.16, 1.275, y + 0.035, 2.5, D, M.pole); for (const y of [-1.85, 1.85]) k.box(-1.275, y - 0.03, 0.16, -1.2, y + 0.03, 2.5, D, M.pole);
    k.box(1.25, -1.8, 0.16, 1.262, 1.8, 0.86, G, M.paint); for (const y of [-1.235, 0, 1.235]) k.quad([1.262, y - 0.56, 0.95], [1.262, y + 0.56, 0.95], [1.262, y + 0.56, 2.12], [1.262, y - 0.56, 2.12], '#10171a', M.glass, undefined, [1, 0, 0]);
    // goods on the shelves show through the glass
    const goods = ['#b5402f', '#d9b23c', '#2f6fa3', '#e7e4da', '#4c8a4e', '#c9762f', '#7a3f6b']; for (const [z, h] of [[1.0, 0.2], [1.36, 0.17], [1.7, 0.2]]) { k.box(1.263, -1.78, z - 0.03, 1.268, 1.78, z - 0.012, '#8d9193', M.metal); for (let i = 0; i < 19; i++) { const y = -1.72 + i * 0.185; if (Math.abs(y) < 0.27 && z < 1.5) continue; k.quad([1.267, y, z], [1.267, y + 0.13, z], [1.267, y + 0.13, z + h * (0.7 + ((i * 7) % 4) * 0.1)], [1.267, y, z + h * (0.7 + ((i * 7) % 4) * 0.1)], goods[(i * 5 + Math.round(z * 10)) % goods.length], M.paint, undefined, [1, 0, 0]); } }
    k.box(1.25, -0.55, 0.88, 1.62, 0.55, 0.93, '#8d9193', M.metal); k.box(1.27, -1.8, 2.16, 1.36, 1.8, 2.48, G, M.paint); k.quad([1.365, -1.7, 2.2], [1.365, 1.7, 2.2], [1.365, 1.7, 2.44], [1.365, -1.7, 2.44], '#fff1d0', M.lamp, undefined, [1, 0, 0]);
    k.quad([1.3, -1.86, 2.5], [2.15, -1.86, 2.22], [2.15, 1.86, 2.22], [1.3, 1.86, 2.5], '#1b5c47', M.paint).quad([1.3, 1.86, 2.48], [2.15, 1.86, 2.2], [2.15, -1.86, 2.2], [1.3, -1.86, 2.48], '#1d4f3f', M.paint).box(2.13, -1.86, 2.08, 2.15, 1.86, 2.22, '#e9e7dd', M.paint);
    k.box(-1.42, -2, 2.5, 1.4, 2, 2.66, D, M.pole); k.box(-0.9, 1.85, 0.2, -0.1, 1.87, 2.2, '#8f9698', M.paint).box(-0.22, 1.87, 1.1, -0.16, 1.9, 1.24, D, M.metal); k.box(-1.6, -0.5, 1.55, -1.28, 0.35, 2.1, '#e6e6e2', M.paint).box(-1.61, -0.4, 1.62, -1.6, 0.1, 2.03, '#33383a', M.pole); return k;
  },
};
const lampPost = (h, arm) => bentLamp(h, arm);
/** The pole of the main streets: stepped foot, thick shaft with a collar, thinner top, an arm on a small bracket and a flat lamp. Height, collar and arm measured on several street photographs of the same poles */
function mainLamp(h, arm) {
  const k = new Kit(), C = '#17181a', q = (z, r) => [z, r], P = [q(0, 0.2), q(0.07, 0.2), q(0.09, 0.185), q(0.16, 0.18), q(0.2, 0.155), q(0.31, 0.15), q(0.36, 0.125), q(0.48, 0.118), q(0.52, 0.098), q(0.9, 0.094), q(5.4, 0.082), q(5.42, 0.112), q(5.46, 0.122), q(5.56, 0.122), q(5.61, 0.105), q(5.64, 0.074), q(h + 0.02, 0.068), q(h + 0.03, 0.076), q(h + 0.09, 0.074), q(h + 0.13, 0.045), q(h + 0.14, 0.002)];
  k.tube(P.map(([z]) => [0, 0, z]), (t) => P[Math.round(t * (P.length - 1))][1], 14, C, M.pole); const n = 8, z0 = h - 0.52, A = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [0.05 + t * (arm - 0.05), 0, z0 + 0.44 * (1 - (1 - t) ** 1.7)]; }); k.tube(A, (t) => 0.038 - 0.008 * t, 8, C, M.pole); const e = A[3]; k.tube([[0.09, 0, z0 + 0.34], [e[0], 0, e[2] + 0.03]], 0.012, 5, C, M.pole).tube([[0.09, 0, z0 + 0.03], [0.09, 0, z0 + 0.34]], 0.012, 5, C, M.pole);
  k.box(arm - 0.08, -0.05, h - 0.12, arm + 0.12, 0.05, h - 0.03, C, M.pole); k.box(arm + 0.08, -0.13, h - 0.10, arm + 0.62, 0.13, h - 0.03, C, M.pole); for (let i = 0; i < 5; i++) k.box(arm + 0.16 + i * 0.08, -0.11, h - 0.03, arm + 0.175 + i * 0.08, 0.11, h - 0.01, C, M.pole); k.quad([arm + 0.13, -0.11, h - 0.104], [arm + 0.13, 0.11, h - 0.104], [arm + 0.58, 0.11, h - 0.104], [arm + 0.58, -0.11, h - 0.104], '#fff4dc', M.lamp, undefined, [0, 0, -1]); return k;
}
function bentLamp(h, arm) { const k = new Kit(), C = '#131415', pts = [], n = 7; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([arm * (1 - Math.cos(t * 1.5708)), 0, h - 1.25 + 1.2 * Math.sin(t * 1.5708)]); } k.pole(0, 0, 0, 0.9, 0.12, 0.1, 8, C, M.pole).pole(0, 0, 0.9, h - 1.25, 0.075, 0.055, 8, C, M.pole).tube(pts, (t) => 0.05 - 0.018 * t, 7, C, M.pole); k.box(arm - 0.05, -0.12, h - 0.09, arm + 0.62, 0.12, h + 0.02, C, M.pole); k.quad([arm + 0.02, -0.1, h - 0.095], [arm + 0.02, 0.1, h - 0.095], [arm + 0.58, 0.1, h - 0.095], [arm + 0.58, -0.1, h - 0.095], '#fff4dc', M.lamp, undefined, [0, 0, -1]); return k; }
/** A post of the streets between the blocks after car photographs: tapered concrete with collars and hanging cables, a bent steel pipe on top, an oval lamp */
function concretePost() {
  const k = new Kit(), C = '#8f897d', I = '#5c5f60', top = 7.45; k.pole(0, 0, -0.3, top, 0.15, 0.088, 9, C, M.pole); for (const z of [2.55, 6.6, 6.95]) { const r = 0.158 - (z / top) * 0.06; k.pole(0, 0, z, z + 0.05, r, r, 9, '#4d4f4f', M.pole); }
  k.tube([[0, 0, top - 0.45], [0, 0, top + 0.5], [0.09, 0, top + 0.78], [0.32, 0, top + 0.98], [0.72, 0, top + 1.1]], 0.032, 7, I, M.pole); k.box(-0.06, -0.3, top - 0.35, 0.06, 0.3, top - 0.29, I, M.pole); for (const y of [-0.26, 0.26]) k.pole(0, y, top - 0.29, top - 0.17, 0.03, 0.025, 6, '#3b3d3e', M.pole);
  k.tube([[0.68, 0, top + 1.09], [0.8, 0, top + 1.13], [1, 0, top + 1.15], [1.2, 0, top + 1.14], [1.34, 0, top + 1.12]], (t) => 0.03 + 0.1 * Math.sin(Math.min(t * 1.15, 1) * 2.4), 8, '#8b8f90', M.pole); k.quad([0.86, -0.085, top + 1.035], [0.86, 0.085, top + 1.035], [1.28, 0.085, top + 1.05], [1.28, -0.085, top + 1.05], '#fff4dc', M.lamp, undefined, [0, 0, -1]);
  k.box(-0.13, -0.27, 1.5, 0.13, -0.12, 1.95, '#a4a7a6', M.pole); k.tube([[0.02, -0.15, 1.95], [0.03, -0.15, 4], [0.01, -0.12, 6.9]], 0.014, 4, '#1f2021', M.pole); return k;
}
/** Lamp of the new squares after news photographs: a thin black post with a straight arm and a flat light under it */
function yardLamp() { const C = '#17191b'; return new Kit().box(-0.14, -0.14, 0, 0.14, 0.14, 0.03, C, M.pole).pole(0, 0, 0, 4, 0.055, 0.05, 8, C, M.pole).box(-0.05, -0.05, 3.95, 1.15, 0.05, 4.02, C, M.pole).tube([[0, 0, 3.55], [0.42, 0, 3.96]], 0.018, 5, C, M.pole).box(0.5, -0.04, 3.935, 1.12, 0.04, 3.95, '#fff4dc', M.lamp, 'u'); }
export const farLamp = (h, arm, col = '#131415') => new Kit().pole(0, 0, 0, h - 0.6, 0.09, 0.06, 3, col, M.pole).tube([[0, 0, h - 0.6], [arm + 0.5, 0, h]], 0.04, 3, col, M.pole).box(arm, -0.1, h - 0.1, arm + 0.55, 0.1, h, '#fff4dc', M.lamp, 'u');

/** Cash and pay machines after street photographs; the screen looks along +x. `form` is one of FORMS in machines.js */
export function machine(form) {
  const k = new Kit(), O = '#dd5a1c', W = '#dfe0dc', DARK = '#10202c', both = (a, b, c, d, col, m) => k.quad(a, b, c, d, col, m).quad(d, c, b, a, col, m);
  /** A bent sheet over the back and the top, cheeks at both sides, the panel with the screen set in between them: matching points [x, z] of the back and of the front edge */
  const shell = (back, front, hw, band, cheek, [s0, s1], panel = W) => { const P = (e, i, y) => [e[i][0], y, e[i][1]], mid = back.map((b, i) => [b[0] + (front[i][0] - b[0]) * 0.6, b[1] + (front[i][1] - b[1]) * 0.6]); for (let i = 0; i + 1 < back.length; i++) { const col = band(i); both(P(back, i, -hw), P(back, i, hw), P(back, i + 1, hw), P(back, i + 1, -hw), col, M.paint); for (const s of [-1, 1]) for (const y of [hw - 0.01, hw - 0.04]) both(P(back, i, y * s), P(front, i, y * s), P(front, i + 1, y * s), P(back, i + 1, y * s), cheek(i), M.paint); if (i < s0) both(P(front, i, hw - 0.03), P(front, i, 0.03 - hw), P(front, i + 1, 0.03 - hw), P(front, i + 1, hw - 0.03), panel, M.paint); else both(P(mid, i, hw - 0.03), P(mid, i, 0.03 - hw), P(mid, i + 1, 0.03 - hw), P(mid, i + 1, hw - 0.03), panel, M.paint); }
    both(P(front, s0, hw - 0.03), P(front, s0, 0.03 - hw), P(mid, s0, 0.03 - hw), P(mid, s0, hw - 0.03), panel, M.paint); const a = mid[s0], b = mid[s1], d = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(...d), q = (t, y) => [a[0] + d[0] * t + (d[1] / n) * 0.015, y, a[1] + d[1] * t - (d[0] / n) * 0.015]; both(q(0.12, -0.19), q(0.12, 0.19), q(0.92, 0.19), q(0.92, -0.19), DARK, M.glass); };
  if (form === 'wave') { // one orange sheet from the foot up over the head, bent like an S
    shell([[-0.2, 0], [-0.2, 0.6], [-0.22, 1], [-0.29, 1.2], [-0.38, 1.4], [-0.42, 1.6], [-0.4, 1.8], [-0.31, 1.97], [-0.15, 2.08], [0.08, 2.12], [0.3, 2.08], [0.46, 1.98]], [[0.2, 0], [0.2, 0.6], [0.2, 1], [0.16, 1.18], [0.12, 1.34], [0.11, 1.5], [0.14, 1.64], [0.2, 1.75], [0.28, 1.84], [0.35, 1.9], [0.41, 1.94], [0.46, 1.97]], 0.29, () => O, (i) => (i < 2 ? '#d8d9d5' : '#c3c8c8'), [2, 6]); k.box(-0.24, -0.31, 0, 0.24, 0.31, 0.05, '#b9bab6', M.paint); return k;
  }
  if (form === 'hood' || form === 'gold') { // an orange foot, a round hood in cream or yellow
    const [H, C] = form === 'hood' ? ['#dcd6c4', '#b3a36c'] : ['#c9a23a', '#c2b03c']; k.box(-0.22, -0.25, 0, 0.18, 0.25, 1.1, O, M.paint);
    shell([[-0.25, 1.08], [-0.31, 1.3], [-0.33, 1.55], [-0.3, 1.78], [-0.2, 1.93], [-0.04, 2.02], [0.18, 2.06], [0.42, 2.08]], [[0.16, 1.08], [0.2, 1.24], [0.27, 1.42], [0.33, 1.6], [0.37, 1.76], [0.4, 1.9], [0.41, 2], [0.42, 2.07]], 0.28, () => H, () => C, [0, 4]); return k;
  }
  const [A, D, V] = { pale: [W, O, O], visor: ['#e4e8ea', '#0e86b4', '#0f94c4'], yellow: ['#d9b52e', '#27548f', '#27548f'], orange: [O, O, W], blue: ['#0e86b4', '#0e86b4', W], grey: ['#8b9296', '#8b9296', '#c9ced0'] }[form];
  k.box(-0.24, -0.31, 0, 0.2, 0.31, 1.02, A, M.paint).box(0.2, -0.27, 0.12, 0.215, 0.27, 0.92, D, M.paint, 'b').box(-0.24, -0.31, 1.02, 0.02, 0.31, 1.78, A, M.paint).box(0.02, -0.31, 1.02, 0.26, 0.31, 1.07, '#c9ccca', M.metal); for (const y of [-0.31, 0.27]) k.box(0.02, y, 1.07, 0.2, y + 0.04, 1.78, D, M.paint);
  k.box(-0.28, -0.35, 1.78, 0.34, 0.35, 1.94, V, M.paint); both([0.06, -0.22, 1.16], [0.06, 0.22, 1.16], [0.03, 0.22, 1.58], [0.03, -0.22, 1.58], DARK, M.glass); return k;
}
