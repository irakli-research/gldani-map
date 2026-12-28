// Buildings that have a model of their own instead of walls drawn from a footprint: a wooden A-frame house, below, and the
// building that spans both avenues and an unfinished one (src/bridge), the mall by the metro and its row of neighbours (src/mall), the
// Public Service Hall (src/hall).
// Local axes: x to the right as seen from the front, y from the front to the back, z up from the ground. Metres.
import * as THREE from 'three';
import { material, plain, attribute, HEAD, U, tier } from '../gfx/common.js';
import { batch, joins } from '../gfx/batch.js';
import { Kit, KIT_VS } from './kit.js';
import { hash } from '../util.js';
import { east, west, ramp, TOPS, OPEN as BRIDGE_OPEN } from '../bridge/form.js';
import { shell, SHELL_TOP } from '../bridge/shell.js';
import { Art, FS as BRIDGE, DEPTH as BRIDGE_DEPTH } from '../bridge/bridge.js';
import { MALLS, MALL_TOP } from '../mall/index.js';
import { Sheet, FS as MALL, DEPTH as MALL_DEPTH } from '../mall/look.js';
import { shed, SHED_TOP, TIN } from '../lane/shed.js';
import { HALLS as HALL } from '../hall/index.js';
import { VEKUA } from '../vekua/index.js';
import { SOLO } from '../solo/index.js';
import { market } from '../rows/crestplace.js';
import { HUNG, LOOSE, ROWS } from '../rows/index.js';

/** The stair, shared with the people who use it: steps, first and last, front and back */
export const STAIR = { n: 13, x0: -1.1, x1: 1.6, y0: 3.05, y1: 3.95 }, FLOOR_AT = 0.46, LOFT_AT = 3.58;
/** Surfaces, the last byte of the vertex colour */
const S = { plain: 0, boards: 1, deck: 2, roof: 3, concrete: 4, metal: 5, room: 6, roomWood: 7, lamp: 8, leaf: 9, pane: 10, tv: 11, tin: 12, rust: 13 };
const H = 9, K = 0.7, T = 0.38, HI = H - (T * Math.hypot(1, K)) / K, F = 0.46, UP = 3.36, Y0 = -0.95, GL = 0.12, Y1 = 9, WX = 8.7, WY0 = 1, WY1 = 7, WZ = 3.95, TX = 5.7; // apex, slope, roof thickness, inner apex, floor, loft, front edge, glazing, back edge, wing: right side, front, back, terrace floor, terrace edge
const out = (z) => (H - z) * K, inn = (z) => (HI - z) * K, eave = (x) => 7.56 - (x - 1) * 0.09;
const DARK = '#2c2d2f', EDGE = '#222325', LINING = '#cbbba8', PLASTER = '#d8cfc2', WOOD = '#66605a', BLACK = '#101112', FLOOR = '#9b7446', CONC = '#a29f99';

export function aframe() {
  const k = new Kit(), g = new Kit(), wall = (a, b, c, d, m = S.boards, col = WOOD, w = k) => { const u = (p) => [Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? p[0] : p[1], p[2]]; return w.quad(a, b, c, d, col, m, [a, b, c, d].map(u)); };
  const bar = (x0, z0, x1, z1, y, w = 0.075, d = 0.11) => { const L = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / L) * (w / 2), nz = ((x1 - x0) / L) * (w / 2), c = [[x0 + nx, z0 + nz], [x0 - nx, z0 - nz], [x1 - nx, z1 - nz], [x1 + nx, z1 + nz]]; k.quad(...c.map(([x, z]) => [x, y - d / 2, z]), BLACK, S.metal); k.quad(...c.map(([x, z]) => [x, y + d / 2, z]).reverse(), BLACK, S.metal); for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; k.quad([p[0], y - d / 2, p[1]], [q[0], y - d / 2, q[1]], [q[0], y + d / 2, q[1]], [p[0], y + d / 2, p[1]], BLACK, S.metal); } };
  const rod = (a, b, r = 0.018) => k.tube([a, b], r, 5, BLACK, S.metal);

  // ---- the two roof planes, from the plinth to the ridge
  for (const s of [-1, 1]) {
    const z0 = 0.26, o = s * out(z0), i = s * inn(z0), L = Math.hypot(out(z0), H - z0); k.quad([o, Y0, z0], [o, Y1, z0], [0, Y1, H], [0, Y0, H], DARK, S.roof, [[Y0, 0], [Y1, 0], [Y1, L], [Y0, L]]);
    for (const y of [Y0, Y1]) k.quad([o, y, z0], [0, y, H], [0, y, HI], [i, y, z0], EDGE, S.roof, [[0, 0], [0, L], [T, L], [T, 0]]); k.quad([o, Y0, z0], [i, Y0, z0], [i, Y1, z0], [o, Y1, z0], EDGE);
    k.quad([i, Y0, z0], [0, Y0, HI], [0, GL, HI], [i, GL, z0], LINING, S.plain); k.quad([i, GL, z0], [0, GL, HI], [0, Y1 - 0.5, HI], [i, Y1 - 0.5, z0], LINING, S.room); k.quad([i, Y1 - 0.5, z0], [0, Y1 - 0.5, HI], [0, Y1, HI], [i, Y1, z0], LINING, S.plain);
    for (const y of [Y0 + 0.012, Y1 - 0.012]) k.quad([s * (inn(z0) - 0.005), y, z0], [0, y, HI - 0.008], [0, y, HI - 0.1], [s * (inn(z0) - 0.06), y, z0], '#b9ab99');
  }
  k.box(-0.13, Y0 - 0.01, H - 0.12, 0.13, Y1 + 0.01, H + 0.015, EDGE, S.metal);

  // ---- plinth, deck and steps
  k.box(-5.8, -0.2, -1, 5.8, Y1 - 0.1, F - 0.02, '#3a3a3b', S.concrete, 'd'); k.box(-6.75, -2.35, -0.9, 6.55, GL, F - 0.05, CONC, S.concrete, 'd'); k.box(-6.8, -2.4, F - 0.05, 6.6, GL, F, '#7d6a5a', S.deck, 'd'); k.box(-6.3, -3.15, -0.9, 4.1, -2.35, 0.21, CONC, S.concrete, 'd'); k.box(-5.9, -3.75, -0.9, 3.7, -3.15, -0.09, CONC, S.concrete, 'd'); k.box(-5.5, -4.35, -1.1, 3.3, -3.75, -0.25, CONC, S.concrete, 'd');

  // ---- glazed front: a triangle of black bars
  { const y = GL, top = HI - 0.12, X = (z) => inn(z) - 0.05; bar(-X(F), F + 0.05, X(F), F + 0.05, y, 0.1); for (const s of [-1, 1]) bar(s * X(F), F, 0, top, y, 0.12); for (const x of [-4.11, -2.74, -1.37, 0, 1.37, 2.74, 4.11]) { const z = Math.abs(x) === 2.74 ? UP : HI - Math.abs(x) / K - 0.08; bar(x, F, x, z, y, Math.abs(x) < 0.1 ? 0.1 : 0.075); } for (const z of [UP, 4.46]) bar(-X(z), z, X(z), z, y, z === UP ? 0.1 : 0.075); g.quad([-inn(F), y, F], [inn(F), y, F], [0, y, HI], [0, y, HI], '#ffffff', 0, [[0, 0], [1, 0], [0.5, 1], [0.5, 1]], [0, -1, 0]); }

  // ---- inside: floor, loft with a bed, stair, stove, sofa, kitchen
  k.quad([-inn(F), GL, F + 0.005], [inn(F), GL, F + 0.005], [inn(F), 8.5, F + 0.005], [-inn(F), 8.5, F + 0.005], FLOOR, S.roomWood, [[-5, 0], [5, 0], [5, 8], [-5, 8]]);
  { const x = inn(UP), y = 4.1, r = S.room; k.quad([-x, y, UP], [x, y, UP], [inn(UP + 0.22), y, UP + 0.22], [-inn(UP + 0.22), y, UP + 0.22], '#b58a57', r); k.quad([-x, y, UP], [x, y, UP], [x, 8.5, UP], [-x, 8.5, UP], '#c9b69c', r); k.quad([-x, y, UP + 0.22], [x, y, UP + 0.22], [x, 8.5, UP + 0.22], [-x, 8.5, UP + 0.22], '#a37b4a', S.roomWood, [[-3, 0], [3, 0], [3, 5], [-3, 5]]);
    for (const z of [0.3, 0.52, 0.74, 0.98]) { rod([-inn(UP + 0.22 + z), y + 0.06, UP + 0.22 + z], [0.9, y + 0.06, UP + 0.22 + z]); rod([1.85, y + 0.06, UP + 0.22 + z], [inn(UP + 0.22 + z), y + 0.06, UP + 0.22 + z]); } for (const q of [-2, -1, 0, 0.9, 1.85]) rod([q, y + 0.06, UP + 0.2], [q, y + 0.06, UP + 1.2], 0.022);
    k.at(-0.3); k.box(-0.2, 5.4, UP + 0.22, 1.7, 7.5, UP + 0.55, '#7a5533', r); k.box(-0.18, 5.42, UP + 0.55, 1.68, 7.48, UP + 0.74, '#e6e1d8', r); k.box(-0.19, 5.41, UP + 0.74, 1.69, 6.8, UP + 0.752, '#77849c', r); k.box(-0.21, 5.392, UP + 0.5, 1.71, 5.41, UP + 0.752, '#77849c', r); k.box(0.0, 6.95, UP + 0.74, 0.7, 7.4, UP + 0.9, '#f0ece4', r); k.box(0.82, 6.95, UP + 0.74, 1.5, 7.4, UP + 0.9, '#f0ece4', r); k.at(); }
  { const x = inn(F), y = 6.1; const D = (a, z0, b, z1) => k.quad([a, y, z0], [b, y, z0], [Math.sign(b) * Math.min(Math.abs(b), inn(z1)), y, z1], [Math.sign(a) * Math.min(Math.abs(a), inn(z1)), y, z1], PLASTER, S.room); D(-x, F, -1.3, UP); D(-1.3, F + 2.1, -0.4, UP); D(-0.4, F, x, UP); k.box(-1.3, y + 0.05, F, -0.4, y + 0.1, F + 2.1, '#6f4f33', S.room); k.quad([-inn(UP), 8.48, UP], [inn(UP), 8.48, UP], [0, 8.48, HI], [0, 8.48, HI], PLASTER, S.room); }
  { const { n, x0, x1, y0, y1 } = STAIR, z = (q) => F + q * (UP + 0.22 - F), X = (q) => x0 + q * (x1 - x0); for (let i = 1; i <= n; i++) k.box(X(i / n) - 0.27, y0, z(i / n) - 0.05, X(i / n) + 0.02, y1, z(i / n), '#a97f4e', S.room); for (const y of [y0, y1]) { k.quad([X(0) - 0.1, y, z(0)], [X(0) + 0.28, y, z(0)], [X(1) + 0.1, y, z(1) - 0.3], [X(1) + 0.1, y, z(1)], BLACK, S.room); } for (const h of [0.3, 0.5, 0.7, 0.92]) rod([X(0), y0, z(0) + h], [X(1), y0, z(1) + h], 0.016); for (const q of [0, 0.33, 0.66, 1]) rod([X(q), y0, z(q)], [X(q), y0, z(q) + 0.95], 0.02); }
  k.box(-0.78, 2.55, F + 0.32, -0.16, 2.85, F + 1.85, '#0d0e0f', S.room); k.box(-0.95, 2.45, F, 0.02, 2.95, F + 0.3, '#2b2b2c', S.room); k.tube([[-0.47, 2.7, F + 1.85], [-0.47, 2.7, HI - 0.95]], 0.075, 9, '#131414', S.room);
  { const c = '#7b3b2a', r = S.room; k.at(-0.4); k.box(-3.05, 1.5, F + 0.1, -1.45, 2.45, F + 0.43, c, r); k.box(-3.05, 2.2, F + 0.43, -1.45, 2.48, F + 0.86, c, r); k.box(-3.28, 1.45, F + 0.08, -3.02, 2.48, F + 0.64, c, r); k.box(-1.48, 1.45, F + 0.08, -1.26, 2.48, F + 0.64, c, r); k.box(-2.22, 1.52, F + 0.44, -2.18, 2.2, F + 0.46, '#5c2a1e', r); k.at(); k.box(-1.0, 1.1, F + 0.26, 0.15, 1.75, F + 0.33, '#b57d3e', r); for (const [a, b] of [[-0.95, 1.15], [0.06, 1.15], [-0.95, 1.66], [0.06, 1.66]]) k.box(a, b, F, a + 0.05, b + 0.05, F + 0.26, BLACK, r); k.box(0.6, 1.55, F + 0.08, 1.35, 2.25, F + 0.42, c, r); k.box(-3.6, 0.95, F + 0.006, 0.6, 2.6, F + 0.014, '#8d8578', r);
    k.box(-3.55, 0.36, F + 0.04, -1.75, 0.7, F + 0.17, '#6f4f33', r); for (const x of [-3.45, -1.95]) k.box(x, 0.42, F, x + 0.1, 0.64, F + 0.04, '#141516', r); k.box(-2.9, 0.46, F + 0.17, -2.4, 0.62, F + 0.182, '#141516', r); k.box(-2.7, 0.51, F + 0.18, -2.6, 0.54, F + 0.24, '#141516', r); // low bench with the television, its face to the sofa
    k.box(-3.13, 0.5, F + 0.21, -2.17, 0.535, F + 0.765, '#0e0f10', r, 'l'); k.quad([-2.17, 0.536, F + 0.21], [-3.13, 0.536, F + 0.21], [-3.13, 0.536, F + 0.765], [-2.17, 0.536, F + 0.765], '#0b0c0d', S.tv); }
  { const r = S.room; k.box(1.9, 5.45, F, 3.9, 6.05, F + 0.88, '#33363a', r); k.box(1.86, 5.42, F + 0.88, 3.94, 6.08, F + 0.93, '#c9c2b6', r); k.box(0.5, 5.4, F, 1.25, 6.05, F + 2.05, '#8f959a', r); k.box(1.9, 5.7, F + 1.55, 3.0, 6.05, F + 2.2, '#e2ddd3', r); for (const x of [-2.2, 0, 2.2]) k.box(x - 0.09, 5.0, UP - 0.03, x + 0.09, 5.18, UP - 0.002, '#fff3dc', S.lamp); k.tube([[0.9, 2.1, HI - 1.6], [0.9, 2.1, 5.3]], 0.01, 4, BLACK, r); k.tube([[0.9, 2.1, 5.3], [0.9, 2.1, 5.16], [0.9, 2.1, 5.0]], (t) => 0.05 + t * 0.2, 10, '#fff0d0', S.lamp); }

  // ---- back gable: boards, a door and two windows
  { const y = Y1 - 0.45, w = (a, z0, b, z1) => wall([b, y, z0], [a, y, z0], [Math.sign(a) * Math.min(Math.abs(a), inn(z1)), y, z1], [Math.sign(b) * Math.min(Math.abs(b), inn(z1)), y, z1]); w(-inn(F), F - 0.2, inn(F), UP); w(-inn(UP), UP, inn(UP), HI - 0.02); for (const [a, b, c, d] of [[-2.5, F + 0.9, -1, F + 2.2], [0.8, F, 1.75, F + 2.15], [-0.75, UP + 1, 0.75, UP + 2.4]]) { k.box(a - 0.07, y - 0.02, b - 0.07, c + 0.07, y + 0.05, d + 0.07, BLACK, S.metal); k.quad([c, y + 0.056, b], [a, y + 0.056, b], [a, y + 0.056, d], [c, y + 0.056, d], '#0c0e10', S.pane, undefined, [0, 1, 0]); } }

  // ---- side wing: lower room with a corner window, upper room under a low roof, corner terrace with a pergola
  const wx0 = 6.6, wz0 = 1.4, wz1 = 3.45, wy = 2.35, b0 = 0.3;
  for (const y of [WY0, WY1]) { const f = y === WY0, q = (a, b, c, d) => (f ? wall(a, b, c, d) : wall(b, a, d, c)), P = (x, z) => [x, y, z]; if (f) { q(P(out(b0), b0), P(WX, b0), P(WX, wz0), P(out(wz0), wz0)); q(P(out(wz0), wz0), P(wx0, wz0), P(wx0, wz1), P(out(wz1), wz1)); q(P(out(wz1), wz1), P(WX, wz1), P(WX, WZ), P(out(WZ), WZ)); } else q(P(out(b0), b0), P(WX, b0), P(WX, WZ), P(out(WZ), WZ)); q(P(out(WZ), WZ), P(TX, WZ), P(TX, eave(TX)), P(out(eave(1)), eave(1))); }
  for (const [a, b, c, d] of [[5.86, b0, wx0 + 0.03, WZ], [wx0, b0, WX - 0.03, wz0 + 0.02], [wx0, wz1 - 0.02, WX - 0.03, WZ]]) k.quad([a, WY0 + 0.03, b], [c, WY0 + 0.03, b], [c, WY0 + 0.03, d], [a, WY0 + 0.03, d], '#0c0c0c'); // backing, so no light shows between the boards
  k.box(3.8, WY0 + 0.12, -1, WX - 0.12, WY1 - 0.12, b0, '#1d1e1f', S.concrete, 'd');
  { const x = WX, W = (y0, z0, y1, z1) => wall([x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]); W(WY0, b0, WY1, wz0); W(wy, wz0, 4.3, wz1); W(5.7, wz0, WY1, wz1); W(WY0, wz1, WY1, WZ); k.quad([x - 0.02, 4.3, wz0], [x - 0.02, 5.7, wz0], [x - 0.02, 5.7, wz1], [x - 0.02, 4.3, wz1], '#0c0e10', S.pane, undefined, [1, 0, 0]); for (const [y, z0, z1] of [[4.3, wz0, wz1], [5.7, wz0, wz1]]) k.box(x - 0.06, y - 0.04, z0, x + 0.03, y + 0.04, z1, BLACK, S.metal); for (const z of [wz0, wz1]) k.box(x - 0.06, 4.26, z - 0.04, x + 0.03, 5.74, z + 0.04, BLACK, S.metal); }
  { const t = 0.05; for (const z of [wz0, wz1]) { k.box(wx0 - t, WY0 - 0.04, z - t, WX + 0.04, WY0 + 0.07, z + t, BLACK, S.metal); k.box(WX - 0.07, WY0 - 0.04, z - t, WX + 0.04, wy + t, z + t, BLACK, S.metal); } for (const [x, y] of [[wx0, WY0], [WX - 0.02, WY0 + 0.02], [WX - 0.02, wy]]) k.box(x - t, y - t, wz0, x + t, y + t, wz1, BLACK, S.metal); g.quad([wx0, WY0 + 0.02, wz0], [WX, WY0 + 0.02, wz0], [WX, WY0 + 0.02, wz1], [wx0, WY0 + 0.02, wz1], '#ffffff', 0, undefined, [0, -1, 0]); g.quad([WX - 0.02, WY0, wz0], [WX - 0.02, wy, wz0], [WX - 0.02, wy, wz1], [WX - 0.02, WY0, wz1], '#ffffff', 0, undefined, [1, 0, 0]); }
  { const r = S.room, a = [5.9, 1.05, 0.5], b = [WX - 0.09, 4.1, 3.75]; k.quad([a[0], b[1], a[2]], [b[0], b[1], a[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]], PLASTER, r); k.quad([a[0], a[1], a[2]], [a[0], b[1], a[2]], [a[0], b[1], b[2]], [a[0], a[1], b[2]], PLASTER, r); k.quad([a[0], a[1], b[2]], [b[0], a[1], b[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]], '#e4ddd2', r); k.quad([a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], b[1], a[2]], [a[0], b[1], a[2]], FLOOR, S.roomWood, [[0, 0], [3, 0], [3, 3], [0, 3]]); k.box(7.15, 2.5, 3.3, 7.35, 2.7, 3.75, '#2a2a2b', r); for (const q of [0.4, 2.5, 4.6]) { const c = Math.cos(q), s = Math.sin(q); k.quad([7.25 - s * 0.07, 2.6 + c * 0.07, 3.32], [7.25 + s * 0.07, 2.6 - c * 0.07, 3.32], [7.25 + c * 0.75 + s * 0.07, 2.6 + s * 0.75 - c * 0.07, 3.32], [7.25 + c * 0.75 - s * 0.07, 2.6 + s * 0.75 + c * 0.07, 3.32], '#3a2c20', r); } k.box(7.18, 2.53, 3.2, 7.32, 2.67, 3.3, '#fff3dc', S.lamp); k.box(6.0, 2.9, 0.5, 8.2, 4.0, 1.05, '#8b8072', r); }
  // low roof of the wing
  { const a = 0.85, b = 7.05, z = (x) => eave(x) + 0.03, y0 = WY0 - 0.35, y1 = WY1 + 0.35, t = 0.2; k.quad([a, y0, z(a) + t], [b, y0, z(b) + t], [b, y1, z(b) + t], [a, y1, z(a) + t], DARK, S.roof, [[0, 0], [6, 0], [6, 7], [0, 7]]); k.quad([a, y0, z(a)], [b, y0, z(b)], [b, y1, z(b)], [a, y1, z(a)], EDGE); for (const y of [y0, y1]) k.quad([a, y, z(a)], [b, y, z(b)], [b, y, z(b) + t], [a, y, z(a) + t], EDGE, S.metal); k.quad([b, y0, z(b)], [b, y1, z(b)], [b, y1, z(b) + t], [b, y0, z(b) + t], EDGE, S.metal); }
  // terrace: pale wall with a glass door, railing, pergola slats across, upright fins on the outer side
  { const x = TX, zt = eave(TX) + 0.02, d0 = 2.2, d1 = 4.7, dz = WZ + 2.25, P = (y0, z0, y1, z1) => k.quad([x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1], PLASTER, S.plain); P(WY0, WZ, d0, zt); P(d1, WZ, WY1, zt); P(d0, dz, d1, zt); k.quad([x - 0.05, d0, WZ], [x - 0.05, d1, WZ], [x - 0.05, d1, dz], [x - 0.05, d0, dz], '#0c0e10', S.pane, undefined, [1, 0, 0]); for (const y of [d0, (d0 + d1) / 2, d1]) k.box(x - 0.06, y - 0.045, WZ, x + 0.03, y + 0.045, dz, BLACK, S.metal); k.box(x - 0.06, d0, dz - 0.05, x + 0.03, d1, dz + 0.05, BLACK, S.metal);
    k.box(TX, WY0, WZ - 0.02, WX, WY1, WZ + 0.035, '#7d6a5a', S.deck, 'd'); const zp = 6.42; for (const y of [WY0 + 0.06, WY1 - 0.06]) { for (const h of [0.2, 0.42, 0.64, 0.86]) rod([TX, y, WZ + h], [WX - 0.06, y, WZ + h], 0.016); k.box(TX, y - 0.03, WZ + 1.02, WX, y + 0.03, WZ + 1.07, BLACK, S.metal); k.box(TX, y - 0.06, zp - 0.02, WX + 0.02, y + 0.06, zp + 0.16, DARK, S.metal); k.box(WX - 0.13, y - 0.06, WZ, WX + 0.01, y + 0.06, zp, DARK, S.metal); }
    for (let i = 0; i < 17; i++) { const y = WY0 + 0.3 + (i * (WY1 - WY0 - 0.6)) / 16; k.box(TX, y - 0.025, zp, WX, y + 0.025, zp + 0.14, DARK, S.metal); } for (let i = 0; i < 30; i++) { const y = WY0 + 0.2 + (i * (WY1 - WY0 - 0.4)) / 29; k.box(WX - 0.08, y - 0.02, WZ, WX, y + 0.02, zp, DARK, S.metal, 'du'); } k.box(WX - 0.1, WY0, zp, WX + 0.02, WY1, zp + 0.16, DARK, S.metal); }

  // ---- planting along the deck
  const tuft = (x, y, R, col, n = 26, s = 1) => { for (let i = 0; i < n * 5; i++) { const a = i * 2.39996 + hash(s * 31 + i), t = hash(s * 7 + i * 3), L = R * (0.35 + 0.85 * t), H = R * (0.95 - 0.45 * t) * (0.8 + 0.4 * hash(s + i * 11)), c = Math.cos(a), q = Math.sin(a), w = 0.007 + 0.008 * hash(i * 17 + s), o = 0.10 * R * hash(i * 5 + s), P = (u, e) => { const r = o + L * Math.pow(u, 1.5), v = w * (1 - u * u) * (0.6 + 1.2 * u), z = -0.1 + (H + 0.1) * (u * 1.75 - u * u * u * 0.95); return [x + c * r - q * v * e, y + q * r + c * v * e, z]; }; for (let j = 0; j < 4; j++) { const u = j / 4, z = u + 0.25; k.quad(P(u, -1), P(u, 1), P(z, 1), P(z, -1), col, S.leaf); } } };
  tuft(5.1, -3.0, 1.15, '#5a6b3a', 34, 1); tuft(-7.5, -1.9, 1.0, '#4d6a35', 28, 2); tuft(-7.9, -3.1, 0.8, '#5c7440', 24, 3); tuft(-1.2, -4.85, 0.55, '#56703c', 18, 4); tuft(9.4, 0.4, 0.75, '#4a6334', 22, 5);
  return { k, g };
}
/** Lamps and television of the house, set by the people who live there */
export const HOME = { value: new THREE.Vector4(1, 1, 0, 0) };
const each = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v[f]]));
/** Buildings with a shader and a sheet of names of their own */
const HALLS = { ...HALL, ...VEKUA, ...SOLO, ...ROWS };
/** The shapes by name: ground height around the model -> kits of solid parts and of glass */
export const FORM = { aframe, dkd: east, dkdwest: west, dkdramp: ramp, shell, shed: () => shed(S), ...MALLS, ...each(HALLS, 'make') }, TOP = { ...TOPS, ...MALL_TOP, ...each(HALLS, 'top'), shell: SHELL_TOP, shed: SHED_TOP, aframe: (x) => Math.max(0.3, H - Math.abs(x) / K, x > 1 && x <= TX ? eave(x) + 0.2 : 0, x > TX && x <= WX ? 6.5 : 0) };
const OPEN = { ...BRIDGE_OPEN, ...each(HALLS, 'open') };
/** Height of the model above a spot, for picking, shade and sight lines */
export const over = ({ form, x, y, a }, z) => { const c = Math.cos(a), s = Math.sin(a); return (u, v) => z + TOP[form]((u - x) * c + (v - y) * s, (v - y) * c - (u - x) * s); };
/** Models with a way through: height of the opening above a spot, or null where the building stands on the ground */
export const under = ({ form, x, y, a }, z) => { const f = OPEN[form]; if (!f) return null; const c = Math.cos(a), s = Math.sin(a); return (u, v) => { const h = f((u - x) * c + (v - y) * s, (v - y) * c - (u - x) * s); return h == null ? null : z + h; }; };

/** Light inside the house at a spot l (house axes): what comes in through the glass by day, lamps by night. uHome: lamps below, lamps above, television, its flicker */
export const ROOM = /* glsl */ `uniform vec4 uHome;
vec3 roomLight(vec3 l, vec3 n, float sh, float on){
  float in1 = l.x > 5.8 ? 1.-.5*smoothstep(1.,4.,l.y) : mix(1.,.30,smoothstep(0.,7.5,l.y)); vec3 sky = irradiance(vec3(0.,0.,1.))*.17+irradiance(vec3(uSunDir.xy,0.))*.05+uGroundCol*.12, day = mix(sky,dot(sky,vec3(.3,.5,.2))*vec3(1.08,1.,.88),.8)*in1*1.55*(.72+.28*abs(n.z)), sun = uSunCol*max(dot(n,uSunDir),0.)*sh, L1 = vec3(.9,2.1,5.), L2 = vec3(0.,5.,3.2), L3 = vec3(7.25,2.6,3.2), lamp = vec3(0.);
  for (int i = 0; i < 3; i++) { vec3 L = i == 0 ? L1 : i == 1 ? L2 : L3; float w = i == 2 ? .62*uHome.x : i == 1 ? uHome.x : mix(uHome.y,uHome.x,l.z < 3.4 ? .7 : .3); bool sep = (l.x > 5.8) != (i == 2); if (sep || (i == 1 && l.z > 3.4)) continue; vec3 q = L-l; float D = dot(q,q); lamp += w*vec3(1.,.79,.55)*(.30+.70*max(dot(normalize(q),vec3(0,0,1))*.35+.65,0.))/(1.+D*.075); }
  vec3 q = vec3(-2.65,.62,.95)-l; float D = dot(q,q), tv = uHome.z*(.55+.45*uHome.w)/(1.+D*.9)*max(dot(n,normalize(q))*.6+.4,0.)*smoothstep(-.3,.6,-q.y+.35)*step(l.z,3.5);
  return day*4.2+sun+lamp*on*.52+vec3(.55,.74,1.)*tv*mix(.12,1.,on)*.55; }
`;
const FS = ROOM + TIN + /* glsl */ `in vec3 vP, vN, vL; in vec2 vUv; flat in vec4 vC, vB, vE; out vec4 o; uniform float uSel, uHov, uMe, uDim; uniform vec3 uSelCol; uniform vec4 uTint;
void main(){ int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam), alb = srgb(vC.rgb), em = vec3(0.); if (dot(n,v) > 0.) n = -n; float d = length(uCam-vP), rough = .85, metal = 0., on = smoothstep(.1,.4,uNight)*smoothstep(.05,.1,uLit), near = 1.-smoothstep(25.,120.,d);
  if (m == ${S.pane}) { vec3 r = reflect(v,n); float f = .06+.94*pow(1.-max(-dot(v,n),0.),5.); vec3 e = mix(uGroundCol*.6, skyAt(vec3(r.xy,abs(r.z)+.02),1.), smoothstep(-.06,.12,r.z)), c = irradiance(n)*.012+vec3(1.,.70,.40)*.32*on*(.7+.3*vUv.y)+e*f; o = vec4(fog(c,vP),soft_); return; }
  if (m == ${S.boards} || m == ${S.deck} || m == ${S.roomWood}) { bool wl = m == ${S.boards}; vec2 q = wl ? vUv : m == ${S.deck} ? vL.xy : vUv; float row = q.y/(wl ? .165 : .14), r = floor(row), b = floor((q.x+hash1(r*1.7+3.)*3.)/2.7), t = hash2(vec2(b,r+7.)), fr = fract(row), w = fwidth(row); vec4 a = noise(vec2(q.x*.11+t*5.,q.y*1.9+r*.31)); float fine = noise(vec2(q.x*.5+t*3.,q.y*7.)).b;
    float gap = smoothstep(0.,.07+w,fr)*smoothstep(0.,.03+w,1.-fr), jx = abs(fract((q.x+hash1(r*1.7+3.)*3.)/2.7)-.5); gap *= 1.-.6*smoothstep(.4965-fwidth(q.x)/2.7,.4985,jx); alb *= mix(1., (.82+.34*t)*(.74+.52*a.g)*(.82+.36*fine), .25+.75*near); if (wl) alb = mix(alb, alb*vec3(1.10,1.03,.96), smoothstep(.55,.8,a.r)); alb *= mix(.93, .32+.68*gap, near); rough = wl ? .9 : .7; }
  else if (m == ${S.roof}) { float a = noise(vP.xy*.21+vL.z*.1).g, b = noise(vUv*.9).b; alb *= (.82+.36*a)*(.9+.2*b); rough = .62; }
  else if (m == ${S.concrete}) { vec2 q = abs(n.z) > .5 ? vP.xy : vec2(vL.x+vL.y,vL.z); alb *= (.78+.4*noise(q*.35).g)*(.9+.2*noise(q*1.7).b); rough = .92; }
  else if (m == ${S.metal}) { rough = .42; metal = .15; }
  else if (m == ${S.tin}) { alb = tin(alb,vUv,rough); metal = .16; }
  else if (m == ${S.rust}) { alb *= .6+.9*noise(vL.xy*3.+vL.z*2.3).g*(.6+.8*noise(vL.xz*11.).b); rough = .85; }
  if (m == ${S.tv}) { vec2 q = vec2(1.-vUv.x,vUv.y); float t = uTime*.37, k = floor(t), f = fract(t), a = hash1(k*7.3), hz = .35+.3*hash1(k*3.1), e = min(min(q.x,1.-q.x)*1.7,min(q.y,1.-q.y)); vec3 A = .5+.5*cos(vec3(0.,1.2,2.3)+a*6.28), B = .5+.5*cos(vec3(.6,1.7,3.1)+a*17.); float hill = hz+.12*sin(q.x*5.+a*9.+f*.4)+.05*sin(q.x*13.+a*5.); vec3 pic = mix(mix(A,vec3(.7,.85,1.),.55)*(.7+.5*q.y), B*.35, smoothstep(.01,-.01,q.y-hill)); vec2 w = (q-vec2(.35+.3*hash1(k)+.05*sin(uTime*.6),hz-.02))*vec2(1.7,1.); pic = mix(pic, A.zxy*.5, smoothstep(.01,-.005,min(length(w-vec2(0.,.20))-.065, max(abs(w.x)-.085+.05*(w.y),abs(w.y-.02)-.13)))); vec3 r = reflect(v,n); o = vec4(fog(mix(vec3(.004)+irradiance(vec3(r.xy,.2))*.02, pic*1.35, uHome.z*step(.014,e)),vP),1.); return; }
  if (m == ${S.lamp}) { o = vec4(fog(alb*irradiance(vec3(0,0,1))*.3+vec3(1.,.80,.52)*on*4.5*(vL.z > 4.5 ? uHome.y : uHome.x),vP),1.); return; }
  if (m == ${S.room} || m == ${S.roomWood}) { // light that comes in through the glass by day, lamps by night
    o = vec4(fog(alb*roomLight(vL,n,sunShadow(vP,n),on),vP),1.); return; }
  if (m == ${S.leaf}) { alb *= mix(vec3(1.25,.95,.62), vec3(1.), uSummer)*(.8+.4*hash1(floor(vC.r)+vL.x)); rough = .6; }
  float up = smoothstep(0.,6.,vL.z), ao = mix(groundAO(vP.xy+n.xy*2.6), 1., max(up*.8, n.z*.6))*mix(.62,1.,smoothstep(-.1,.7,vL.z+n.z)), sun = sunShadow(vP,n); alb *= 1.-.2*uWet; alb = snowy(alb,n.z,vP.xy,rough);
  if (uTint.a > 0.) alb = mix(alb, srgb(uTint.rgb)*(.75+dot(alb,vec3(.5))), uTint.a); vec3 c = shade(alb,n,vP,rough,metal,ao,sun)+em; if (m == ${S.leaf}) c += alb*uSunCol*sun*max(-dot(n,uSunDir),0.)*.5;
  c += alb*vec3(1.,.74,.45)*on*uHome.x*.5*smoothstep(-3.4,-.4,vL.y)*step(vL.y,.1)*smoothstep(1.2,.4,vL.z)*max(n.z,.15)*smoothstep(6.4,4.,abs(vL.x)); // what the glass front spills on the deck
  if (uDim > 0.) c = mix(c, vec3(dot(c,vec3(.3,.6,.1)))*.6, uDim*(1.-uTint.a)); float hi = uMe == uSel ? .34 : uMe == uHov ? .13 : 0.; if (hi > 0.) { float e = pow(1.-abs(dot(v,n)),2.); float am = flat_()*1.3; c = mix(c, uSelCol*(dot(c,vec3(.33))*1.5+.04*am), hi)+uSelCol*e*hi*.25*am; }
  o = vec4(fog(c,vP),soft_); }`;
const GLASS_FS = /* glsl */ `in vec3 vP, vN, vL; in vec2 vUv; flat in vec4 vC, vB, vE; out vec4 o; void main(){ vec3 n = normalize(vN), v = normalize(vP-uCam); if (dot(n,v) > 0.) n = -n; float on = smoothstep(.1,.4,uNight), f = .05+.95*pow(1.-max(-dot(v,n),0.),5.); vec3 r = reflect(v,n), e = mix(uGroundCol*.55+irradiance(vec3(r.xy,0.))*.05, skyAt(vec3(r.xy,abs(r.z)+.02),1.), smoothstep(-.06,.14,r.z)); vec3 c = e*f+glint(r,sunShadow(vP,n)); float a = clamp(f+.10*(1.-on),0.,1.); o = vec4(c,a); }`;

const HOUSE = 'precision mediump float; flat in vec4 vC; out vec4 o; void main(){ o = vec4(1.); }';
// Buildings with the same shader and the same sheet share one material. What differs from one building to the next, its number and its paint, comes as
// attributes of its one instance (iM, iT) and not as uniforms: going on to the next building then sends nothing to the graphics card, where a material of
// its own sent some fifty uniforms again for each of them. The shaders are written as before, with `uniform float uSel, uHov, uMe, uDim;` and `uniform vec4 uTint;`.
const OWN_VS = KIT_VS.replace('void main(){', 'in vec4 iT; in float iM; flat out vec4 vTint; flat out float vMe; void main(){ vTint = iT; vMe = iM;');
// Better still, all the buildings of a look are one piece of drawing: their vertices lie in one buffer and each carries the row of its building in a small
// table (place and turn, paint, number), which stands in the fourth number of the normal that this shader never read. Null if kit.js words its inputs otherwise.
export const TABLE_VS = (() => { const a = 'in vec4 aN, iA, iB, iE;', b = 'void main(){'; return KIT_VS.includes(a) && KIT_VS.includes(b) ? KIT_VS.replace(a, 'in vec4 aN; uniform highp sampler2D uOwn; flat out vec4 vTint; flat out float vMe;').replace(b, `${b} int row = int(aN.w*127.+127.5); vec4 iA = texelFetch(uOwn,ivec2(0,row),0), iB = vec4(1.,1.,1.,0.), iE = vec4(0.,0.,0.,1.); vTint = texelFetch(uOwn,ivec2(1,row),0); vMe = texelFetch(uOwn,ivec2(2,row),0).x;`) : null; })(), ROWS_MOST = 255;
/** A building's fragment shader, changed to read `uMe` and `uTint` from the instance. null when the text declares them in a way that is not known here: such a building keeps a material of its own, which is slower but right */
export function perInstance(fs) {
  const t = fs.replace(/\buniform\s+(float|vec4)\s+([^;]+);/g, (all, type, names) => { const want = type === 'float' ? 'uMe' : 'uTint', list = names.split(',').map((q) => q.trim()), rest = list.filter((q) => q !== want); return rest.length === list.length ? all : rest.length ? `uniform ${type} ${rest.join(', ')};` : ''; });
  return OWN_VS === KIT_VS || /\buniform\b[^;]*\b(uMe|uTint)\b/.test(t) ? null : `\nflat in float vMe; flat in vec4 vTint;\n#define uMe vMe\n#define uTint vTint\n${t}`;
}
/** Every fragment shader a building can be drawn with, for the test that all of them can share materials */
export const shaders = () => { const halls = [...Object.values(HALLS), ...[...Object.values(HUNG).flat(), ...LOOSE].map((q) => q[4])]; return { solid: [...new Set([FS, MALL, BRIDGE, ...halls.map((h) => h.FS)])], glass: [...new Set([GLASS_FS, ...halls.map((h) => h.VEIL_FS)])] }; };
/** Number of a piece that belongs to no building; -1 stands for nothing chosen */
const NONE = -9;
const NOBODY = { value: new THREE.Vector4() }, DOUBLE = { side: THREE.DoubleSide }, CLEAR = { ...DOUBLE, transparent: true, premultipliedAlpha: true, depthWrite: false };
/** Places the models and keeps them in step with selection, paint and the year */
export class Own {
  constructor(e, city, list, ground) {
    this.e = e; this.city = city; this.all = []; this.sheets = new Map(); this.made = new Map(); this.tables = []; this.boxes = []; this.turn = 0;
    for (const b of list) {
      if (b.model) { const { form, x, y, z, a } = b.model; this.put(b, FORM[form], HALLS[form], x, y, z, a, ground, form); }
      for (const [x, y, z, a, hall, far] of HUNG[b.osm] || []) this.put(b, hall.make, hall, x, y, z, a, ground, '', far); // boards and shop windows on an ordinary building
    }
    for (const [x, y, z, a, hall, far] of LOOSE) this.put({ id: NONE, cx: x, cy: y, zg: ground(x, y), h: 12 }, hall.make, hall, x, y, z, a, ground, '', far); // what belongs to none: never chosen, never painted, and it touches no wall, so it may join any table
    // a table becomes one piece of drawing, or a few if its vertices outnumber what a short index can count; a row: place and turn, paint, number
    for (const G of this.tables) { const n = G.of.length, D = (G.data = new Float32Array(n * 12)); G.of.forEach((q, r) => { D.set(q.A, r * 12); D[r * 12 + 8] = q.b.id; }); G.tex = G.uOwn.value = new THREE.DataTexture(D, 3, n, THREE.RGBAFormat, THREE.FloatType); G.tex.needsUpdate = true; let r = 0; joins(G.parts).forEach(([geo, chunks], part) => { const piece = batch(e, geo, chunks, G.mat, { depth: G.dep, order: 1 + (G.turn + part * 0.01) * 1e-4, sort: false }); for (let i = 0; i < chunks.length; i++) { const q = G.of[r++]; q.piece = piece; q.i = i; } }); G.parts = null; }
    this.arts = [...new Set(this.all.map((q) => q.art))].filter(Boolean).map((art) => ({ art, of: this.all.filter((q) => q.art === art) })); // the sheets, each with the buildings that show it
  }
  /** One material for each kind (0 solid, 1 its shadow, 2 glass), shader text and set of uniforms */
  one(kind, text, uni, make) { const k = (this.made.get(kind) ?? this.made.set(kind, new Map()).get(kind)), m = k.get(text) ?? k.set(text, new Map()).get(text); return m.get(uni) ?? m.set(uni, make()).get(uni); }
  /** The table a building of this look goes into, with the material and the shadow material that read it. Each building had a material of its own once, so
   *  three drew them in the order they were made, and where two of them lie in one plane the later one shows. That order is kept: a table is drawn as a whole
   *  in its turn, so a building may only join the last table of its look if nothing that touches it and was made before it sits in a later table. */
  page(fs, per, key, look, ds, art, after) { const pages = this.one(3, fs, key, () => []); let G = pages[pages.length - 1]; if (!G || G.of.length === ROWS_MOST || G.turn < after) { const uOwn = { value: null }, dep = plain(HEAD + TABLE_VS, ds, { ...this.e.depthUniforms(), uSummer: U.uSummer, ...(art ? art.u : null), uOwn }, DOUBLE); pages.push((G = { uOwn, turn: this.turn++, of: [], parts: [], dep, mat: material(TABLE_VS, per, { uDim: this.city.u.uDim, ...look, uOwn }, DOUBLE) })); this.tables.push(G); } return G; }
  put(b, make, hall, x, y, z, a, ground, form = '', far = 0) {
    const { e, city } = this, ca = Math.cos(a), sa = Math.sin(a), { k, g } = make((u, v) => ground(x + u * ca - v * sa, y + u * sa + v * ca) - z), A = new Float32Array([x, y, z, a]), B = new Float32Array([1, 1, 1, 0]), T = new Float32Array(4), at = far ? [x, y, ground(x, y), far] : [b.cx, b.cy, b.zg + b.h / 2, Math.max(16, Math.hypot(b.bb[2] - b.bb[0], b.bb[3] - b.bb[1], b.h) / 2 + 8)];
    const mall = hall || form in MALLS, art = form === 'aframe' || form === 'shed' ? null : hall ? (this.sheets.get(hall.paint) ?? this.sheets.set(hall.paint, new Sheet(tier.fine, hall.paint)).get(hall.paint)) : mall ? (this.sheet ??= new Sheet(tier.fine)) : (this.art ??= new Art(tier.fine)), [fs, ds] = mall ? [hall ? hall.FS : MALL, MALL_DEPTH] : art ? [BRIDGE, BRIDGE_DEPTH] : [FS, HOUSE], look = art ? art.u : { uHome: form === 'aframe' ? HOME : NOBODY }, key = art || look.uHome;
    const per = perInstance(fs), gfs = hall ? hall.VEIL_FS : GLASS_FS, q = { b, z, u: null, A, T, paint: 0, art, day: !!hall?.day, solid: null, glass: null };
    // where it stands, three metres wider: what was made before and comes that near could lie in one plane with it; `after`: the latest turn among those
    const box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let j = 0; j < k.p.length; j += 3) { const X = x + k.p[j] * ca - k.p[j + 1] * sa, Y = y + k.p[j] * sa + k.p[j + 1] * ca, Z = z + k.p[j + 2]; box[0] = Math.min(box[0], X - 3); box[1] = Math.min(box[1], Y - 3); box[2] = Math.min(box[2], Z - 3); box[3] = Math.max(box[3], X + 3); box[4] = Math.max(box[4], Y + 3); box[5] = Math.max(box[5], Z + 3); }
    let after = -1; if (b.id !== NONE) for (const o of this.boxes) if (o.turn > after && o.box[0] < box[3] && box[0] < o.box[3] && o.box[1] < box[4] && box[1] < o.box[4] && o.box[2] < box[5] && box[2] < o.box[5]) after = o.turn;
    if (per && TABLE_VS) { const G = (q.G = this.page(fs, per, key, look, ds, mall ? art : null, after)), N = Int8Array.from(k.n); this.boxes.push({ box, turn: G.turn }); q.row = G.of.length; G.of.push(q); for (let j = 3; j < N.length; j += 4) N[j] = q.row - 127; G.parts.push({ a: { position: [new Float32Array(k.p), 3], aN: [N, 4, true], aCol: [new Uint8Array(k.c), 4], aUv: [new Float32Array(k.u), 2] }, ix: k.i, sphere: at }); }
    else { // a building drawn by itself: with the paint and the number as attributes, or, if the shader could not be read, with a material of its own
      const dep = this.one(1, ds, mall ? art : null, () => plain(HEAD + KIT_VS, ds, { ...e.depthUniforms(), uSummer: U.uSummer, ...(mall ? art.u : null) }, DOUBLE)), u = (q.u = per ? null : { uMe: { value: b.id }, uDim: city.u.uDim, uTint: { value: new THREE.Vector4(0, 0, 0, 0) }, ...look }), mat = per ? this.one(0, fs, key, () => material(OWN_VS, per, { uDim: city.u.uDim, ...look }, DOUBLE)) : material(KIT_VS, fs, u, DOUBLE);
      const geo = k.geo(at, A, B); if (per) { geo.setAttribute('iT', attribute(T, 4, false, true)); geo.setAttribute('iM', attribute(new Float32Array([b.id]), 1, false, true)); } else if (!this.warned) { this.warned = true; console.warn('Own: a fragment shader declares uMe or uTint in an unknown way, its buildings are drawn with a material each'); }
      this.boxes.push({ box, turn: this.turn }); q.solid = e.add(geo, mat, { depth: dep, order: 1 + this.turn++ * 1e-4, street: true });
    }
    q.glass = g && e.add(g.geo(at, A, B), this.one(2, gfs, null, () => material(KIT_VS, gfs, {}, CLEAR)), { order: 12, street: true }); this.all.push(q);
  }
  /** Things that lie before those who sell on the street are there by day and in dry weather */
  setTime(date, wx) { this.open = market((date.getTime() / 36e5 + 4) % 24, wx?.rain || 0); }
  update(eye) {
    if (this.e.quiet) for (const { art, of } of this.arts) if (!art.done) { let near = 1e9; for (const q of of) near = Math.min(near, Math.hypot(eye[0] - q.b.cx, eye[1] - q.b.cy, eye[2] - q.b.zg)); art.near(near); }
    const p = this.city.paintData, y = this.city.u.uYear.value; for (const q of this.all) { const i = q.b.id * 4, own = i >= 0, k = y > 9000 ? 1 : Math.min(Math.max((y - (q.b.yr || 0)) / 0.9, 0), 1), z = q.z - (1 - k * k * (3 - 2 * k)) * (q.b.h + 1), T = q.T;
      if (own && q.u) q.u.uTint.value.set(p[i] / 255, p[i + 1] / 255, p[i + 2] / 255, p[i + 3] / 255); else if (own) { const c = (p[i] * 16777216 + p[i + 1] * 65536 + p[i + 2] * 256 + p[i + 3]); if (c !== q.paint) { q.paint = c; T[0] = p[i] / 255; T[1] = p[i + 1] / 255; T[2] = p[i + 2] / 255; T[3] = p[i + 3] / 255; if (q.G) { q.G.data.set(T, q.row * 12 + 4); q.G.tex.needsUpdate = true; } else q.solid.geometry.attributes.iT.needsUpdate = true; } } // sent only when the paint changes
      const on = k > 0 && (!q.day || this.open); if (q.G) q.piece.show(q.i, on); else this.e.show(q.solid, on); if (q.glass) this.e.show(q.glass, k > 0);
      if (Math.abs(q.A[2] - z) > 1e-3) { q.A[2] = z; if (q.G) { q.G.data[q.row * 12 + 2] = z; q.G.tex.needsUpdate = true; } for (const m of [q.solid, q.glass]) if (m) { m.geometry.attributes.iA.array[2] = z; m.geometry.attributes.iA.needsUpdate = true; } } }
  }
}
