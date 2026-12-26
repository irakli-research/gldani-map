// ფოშის ჩიხი as it is: where the track runs, where fences, trees and other things stand. Measured from a photograph taken
// in the lane, with the shed in the map data as the fixed point. Board metres: x runs into the lane, y to its left.
import { clamp, hash } from '../util.js';

const D2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** A smooth line through points: `at(s)` gives place and direction s metres along */
export function curve(P) {
  const L = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, P.length - 1)], n = Math.max(2, Math.ceil(D2(b, c) / 0.4)); for (let k = 0; k < n; k++) { const t = k / n; L.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } } L.push(P.at(-1)); const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + D2(L[i - 1], L[i]));
  return { L, S, length: S.at(-1), at(s) { let i = 1; while (i < L.length - 1 && S[i] < s) i++; const a = L[i - 1], b = L[i], d = S[i] - S[i - 1] || 1, t = (s - S[i - 1]) / d, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u }; } };
}
/** Middle of the track, from the pavement to the turning place */
export const TRACK = curve([[802.2, 759.5], [806, 759.6], [812, 759.6], [818, 759.3], [824, 759.1], [830, 759.05], [835, 759.5], [839.5, 760.3], [845, 761.2], [851.5, 762.3]]);
/** Ruts: distance from the middle and half their width; half the grass strip between them; half the whole track with its gravel */
export const RUT = 0.84, RUTW = 0.29, STRIP = 0.44, HALF = 1.42;
/** How much wider the gravel is at a place: at the mouth and where cars turn */
export const flare = (s) => 1.0 * (1 - clamp(s / 3.5)) ** 2 + 1.6 * clamp((s - 40) / 7) ** 2;
/** The board fence on the left, the sheet fence after the pole, boards again behind the open gateway; the netting on the right */
export const BOARDS = curve([[819.4, 762.1], [822.6, 761.72], [826, 761.42], [830, 761.42], [834.5, 761.72], [838.9, 762.4]]), SHEETS = curve([[839.6, 762.75], [844.7, 763.65]]), BOARDS2 = curve([[850.4, 764.75], [853.6, 765.45]]), NET = curve([[809.6, 756.75], [816, 756.9], [820.6, 756.72], [823.6, 756.95]]), GATE = [[829.75, 757.3], [829.3, 755.35]], WICKET = [[829.82, 757.34], [830.4, 757.62]];
export const POLE = [839.3, 762.78], POLES = [[812.6, 771.5, 7.8, 1], [866.5, 744.5, 7.6, 1]], YUCCA = [825.1, 754.9], CRATES = [828.3, 751.4], HEAP = [853.0, 760.0], FRAME = [830.75, 761.12], WHITE = [822.55, 761.42];
/** Trees and bushes with branches of their own: x, y, height, form, seed */
export const PLANTS = [
  [830.5, 757.0, 5.5, 'tree', 3], [826.5, 752.0, 5.3, 'wide', 8], [822.4, 764.3, 4.9, 'tree', 14], [824.7, 763.5, 4.1, 'tree', 21], [834.7, 764.3, 4.4, 'tree', 5], [837.6, 765.2, 4.9, 'tree', 30], [819.2, 753.2, 4.4, 'tree', 41],
  ...[[832.1, 756.5, 2.9], [833.7, 756.0, 3.3], [835.3, 756.9, 3.0], [836.9, 756.4, 3.7], [838.5, 757.6, 3.1], [840.1, 757.2, 3.6], [841.8, 758.4, 3.0], [843.4, 757.9, 3.5], [845.2, 759.0, 3.1], [833.9, 754.4, 3.6], [837.1, 754.7, 3.9], [840.3, 755.4, 3.8], [835.9, 763.3, 2.9], [833.3, 763.1, 2.6]].map(([x, y, h], i) => [x, y, h, 'bush', 60 + i]),
  ...[[804.5, 763.7, 3.4], [806.6, 764.2, 4.1], [808.7, 763.5, 3.6], [810.6, 764.3, 4.2], [812.5, 763.5, 3.3], [814.9, 764.2, 3.9], [817.3, 763.7, 3.5], [808.0, 766.0, 4.3], [812.9, 766.1, 4.4], [804.6, 755.2, 2.6], [806.8, 754.7, 3.1], [812.6, 754.6, 2.7]].map(([x, y, h], i) => [x, y, h, 'hedge', 90 + i]),
  ...[[825.7, 756.45, 3.1], [827.4, 756.9, 2.6], [824.3, 756.2, 2.2]].map(([x, y, h], i) => [x, y, h, 'bare', 110 + i]),
  ...[[824.6, 756.6, 1.7], [825.6, 755.9, 1.9], [826.7, 756.7, 1.5], [827.6, 756.0, 2.0], [828.6, 756.9, 1.6], [823.8, 755.6, 1.5], [820.8, 755.7, 1.2], [816.2, 755.9, 1.3], [811.4, 755.9, 1.4], [845.6, 757.3, 1.6], [839.6, 758.7, 1.2]].map(([x, y, h], i) => [x, y, h, 'cane', 120 + i]),
];
/** Cars that stand here: in the turning place, and behind the netting */
export const CARS = [['hatch', 847.4, 762.35, 0.12, '#b9bdc0'], ['suv', 829.9, 748.2, -0.35, '#8f1f1f']];

/** What the rule-made street data put here before the photograph: plot walls, shrubs in the way */
const RING = [[801, 755], [812, 754.2], [830, 753], [845, 755.4], [856, 757.6], [855, 766], [845, 764.9], [833, 764.6], [820, 764.6], [801, 764.8]];
export const mine = (x, y) => { let c = false; for (let i = 0, j = RING.length - 1; i < RING.length; j = i++) { const [ax, ay] = RING[i], [bx, by] = RING[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; } return c; };

/** The painted strip: position, metres along, metres across (left is positive), half width of the gravel there */
export function strip() {
  const P = [], T = [], I = [], w = 4.2, n = Math.ceil(TRACK.length / 0.5); for (let i = 0; i <= n; i++) { const s = (i / n) * TRACK.length, { p, u } = TRACK.at(s); for (const t of [-w, w]) { P.push(p[0] - u[1] * t, p[1] + u[0] * t); T.push(s, t, flare(s)); } if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2); } return { P, T, I };
}
/** Colour and kind of the ground across the track, painted into the ground maps. Alpha: 1 grass, .66 soil, .5 gravel */
export const STRIP_FS = /* glsl */ `in vec3 vT; in vec2 vP; layout(location=0) out vec4 o; uniform float uSummer; void main(){
  vec4 a = texture(uNoise,vP*.17), b = texture(uNoise,vP*.63+.3), f = texture(uNoise,vP*2.1); float s = vT.x, t = vT.y+(a.g-.5)*.22, w = vT.z, d = abs(t), end = smoothstep(.5,2.2,w), half_ = ${HALF}+w+(b.g-.5)*.42+(a.r-.5)*.3; if (d > half_+1.0+(b.r-.5)*1.3) discard;
  vec3 grey = mix(vec3(.37,.36,.345),vec3(.58,.56,.53),b.b)*(.72+.56*f.b), tan_ = mix(vec3(.66,.59,.47),vec3(.74,.67,.55),a.g)*(.9+.2*f.b), green = mix(vec3(.36,.40,.22),vec3(.44,.47,.27),b.g), dry = mix(vec3(.60,.53,.36),vec3(.67,.60,.42),b.g), turf = mix(dry,green,clamp(smoothstep(.35,.62,a.r+(b.g-.5)*.4)*mix(.75,1.,uSummer)+uSummer*.35,0.,1.));
  float rut = smoothstep(${RUTW}+.18,${RUTW}-.12,abs(d-${RUT}-w*.25)), mid = (1.-smoothstep(${STRIP}-.10,${STRIP}+.12,d+(f.g-.5)*.16))*smoothstep(.2,2.5,s)*(1.-end), edge = smoothstep(half_-.16,half_+.10,d+(f.g-.5)*.2);
  vec3 c = mix(grey,tan_,rut*(.70+.30*smoothstep(.3,.6,b.r))); c = mix(c, grey*1.02, end*.6); float k = .5+.12*rut; c = mix(c,turf,mid); k = mix(k,.97,mid); c = mix(c,mix(turf,vec3(.50,.45,.36),smoothstep(.62,.8,b.r)*.6),edge); k = mix(k,.95,edge); o = vec4(c,k); }`;

/** Takes the old guesses out of the street data and adds what stands beside the lane */
export function tidy(st) {
  const B = st.bin; for (let i = 0; i < B.v_k.length; i++) if (mine(st.v_xy[i * 2], st.v_xy[i * 2 + 1])) B.v_h[i] = 0; const add = [[836.4, 766.3, 3, 40, 3], [842.3, 768.9, 4, 38, 17], [820.4, 767.3, 4, 41, 19]], join = (a, b) => { const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  st.v_xy = join(st.v_xy, add.flatMap((v) => [v[0], v[1]])); B.v_k = join(B.v_k, add.map((v) => v[2])); B.v_h = join(B.v_h, add.map((v) => v[3])); B.v_r = join(B.v_r, add.map((v) => v[4])); return st;
}
/** Grass and gravel for one stretch of lane: tufts [x, y, turn, size, height, dry, hash], stones [x, y, turn, size, shade] */
export function litter(s0, s1, k = 1) {
  const T = [], G = [], fence = (x, y) => (x > 819.4 && x < 838.9 ? BOARDS.at(clamp(x - 819.4, 0, 19.8)).p[1] - 0.12 : x < 819.4 ? 763.2 : 763.4); let q = Math.round(s0 * 977) + 5; const r = () => hash(++q); const len = s1 - s0;
  for (let i = 0, n = Math.round(len * 420 * k); i < n; i++) { const s = s0 + r() * len, z = r(), { p, u } = TRACK.at(s), f = flare(s); let t = z < 0.27 ? (r() - 0.5) * 2 * STRIP * 0.98 : z < 0.62 ? HALF + f - 0.12 + r() ** 0.8 * 1.9 : -(HALF + f - 0.12 + r() ** 0.8 * 1.75); if (z < 0.27 && (s < 1.6 || f > 0.9)) continue; const x = p[0] - u[1] * t, y = p[1] + u[0] * t; if (y > fence(x, y) || Math.hypot(x - 806.1, y - 762.1) < 0.3) continue; const a = hash(Math.floor(x * 1.3) * 91 + Math.floor(y * 1.3) * 57), far = clamp((Math.abs(t) - HALF - f) / 1.6), dry = r() < 0.34 + 0.34 * (a - 0.5) * 2 + 0.2 * far, tall = far > 0.75 && r() < 0.3; if (r() < (a > 0.82 ? 0.6 : 0.12)) continue; T.push([x, y, r() * 6.28, 0.7 + 0.7 * r(), (z < 0.27 ? 0.04 : 0.055 + 0.075 * far) * (0.6 + 0.9 * r()) * (tall ? 2.3 : 1), dry || tall ? 1 : 0, r()]); }
  for (let i = 0, n = Math.round(len * 330 * k); i < n; i++) { const s = s0 + r() * len, { p, u } = TRACK.at(s), f = flare(s), v = r(), t = (r() < 0.5 ? 1 : -1) * (v < 0.34 ? STRIP + 0.02 + r() * 0.14 : v < 0.86 ? HALF + f - 0.42 + r() * 0.55 : 0.4 + r() * (HALF + f)); G.push([p[0] - u[1] * t, p[1] + u[0] * t, r() * 6.28, 0.006 + 0.015 * r() ** 2.2 + (r() > 0.992 ? 0.025 : 0), 0.6 + 0.5 * r()]); } return { T, G };
}
