// ფოშის ჩიხი as it is: where the track runs, where fences, trees and other things stand. Measured from a photograph taken
// at its entrance, and the far end from a film turned once around, with the shed, the wooden house and the plot walls in the map
// data as fixed points. Board metres: x runs into the lane, y to its left.
import { clamp, hash, smooth } from '../util.js';

const D2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** A smooth line through points: `at(s)` gives place and direction s metres along */
export function curve(P) {
  const L = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, P.length - 1)], n = Math.max(2, Math.ceil(D2(b, c) / 0.4)); for (let k = 0; k < n; k++) { const t = k / n; L.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } } L.push(P.at(-1)); const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + D2(L[i - 1], L[i]));
  return { L, S, length: S.at(-1), at(s) { let i = 1; while (i < L.length - 1 && S[i] < s) i++; const a = L[i - 1], b = L[i], d = S[i] - S[i - 1] || 1, t = (s - S[i - 1]) / d, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u }; } };
}
/** Middle of the track, from the pavement to the turning place */
export const TRACK = curve([[802.2, 759.5], [806, 759.6], [812, 759.6], [818, 759.3], [824, 759.1], [830, 759.05], [835, 759.35], [839.5, 759.95], [845, 760.85], [851.5, 761.95], [857.2, 762.8]]);
/** Ruts: distance from the middle and half their width; half the grass strip between them; half the whole track with its gravel */
export const RUT = 0.84, RUTW = 0.29, STRIP = 0.44, HALF = 1.42;
/** How much wider the gravel is at a place: at the mouth and where cars turn */
export const flare = (s) => 1.0 * (1 - clamp(s / 3.5)) ** 2 + 1.3 * smooth(41, 47, s);
/** Where along the track the thin pale layer of cement lies, and where the grass before the gate begins */
export const POURED = [42.6, 51.6], LAWN = 52.4;
/** The board fence on the left up to the switch box, the grey pickets from there to the end; the netting on the right */
export const BOARDS = curve([[819.4, 762.1], [822.6, 761.72], [826, 761.42], [830, 761.42], [834.5, 761.7], [838.55, 762.02]]), PICKETS = curve([[841.3, 763.05], [843.9, 763.6], [848.5, 764.48], [854.4, 765.5]]), NET = curve([[809.6, 756.75], [816, 756.9], [820.6, 756.72], [823.6, 756.95]]), GATE = [[829.75, 757.3], [829.3, 755.35]], WICKET = [[829.82, 757.34], [830.4, 757.62]];
export const POLE = [839.6, 762.97], POLES = [[812.6, 771.5, 7.8, 1], [866.5, 744.5, 7.6, 1]], YUCCA = [825.1, 754.9], CRATES = [828.3, 751.4], FRAME = [830.75, 761.12], WHITE = [822.55, 761.42];
/** The switch box: its near left corner, width along the lane, depth, turn. The cement it stands over, as a ring. The loose panel beside it, end to end */
export const BOX = { x: 838.88, y: 762.33, w: 0.4, d: 0.56, a: 0.1 }, MOUND = [[837.95, 762.1], [838.05, 761.78], [838.6, 761.66], [839.1, 761.72], [839.42, 761.95], [839.5, 762.5], [839.45, 763.1], [838.3, 763.1]], PANEL = [[839.62, 762.78], [840.92, 762.98]];
/** At the very end: the low gate, the trunk that lies beside it, the trough before its other post, the flat pale stones where one steps into the garden */
export const END = [[857.05, 766.0], [857.85, 762.1]], TRUNK = [[857.95, 761.75], [857.7, 759.35], 0.37], TROUGH = [856.95, 766.62], STEPS = [[854.5, 764.35, 0.55], [855.5, 764.75, 0.42], [853.75, 764.0, 0.3]];
/** Field stones against the foot of the pickets: place along them, how far out, height above the ground, radius */
export const COBBLES = [[4.6, 0.3, 0, 0.2], [4.95, 0.42, 0, 0.17], [5.2, 0.24, 0, 0.23], [5.3, 0.5, 0, 0.15], [5.55, 0.3, 0.17, 0.16], [5.7, 0.55, 0, 0.18], [6.35, 0.22, 0.05, 0.31], [6.75, 0.45, 0, 0.19], [6.95, 0.66, 0, 0.16], [7.1, 0.28, 0, 0.21], [7.35, 0.5, 0, 0.2], [7.5, 0.25, 0.2, 0.17], [7.75, 0.62, 0, 0.17], [7.95, 0.3, 0, 0.24], [8.3, 0.5, 0, 0.22], [8.45, 0.24, 0.22, 0.19], [8.75, 0.66, 0, 0.18], [8.95, 0.32, 0, 0.25], [9.35, 0.55, 0, 0.21], [9.5, 0.26, 0.2, 0.2], [9.85, 0.4, 0, 0.23], [10.2, 0.62, 0, 0.17], [10.45, 0.28, 0, 0.22], [10.9, 0.45, 0, 0.19]];
/** Middle of the track across from a place */
export const across = (x) => { const L = TRACK.L; let i = 1; while (i < L.length - 1 && L[i][0] < x) i++; const a = L[i - 1], b = L[i]; return a[1] + ((b[1] - a[1]) * clamp(x - a[0], 0, b[0] - a[0])) / (b[0] - a[0] || 1); };
/** The bank the board fence stands on: metres above the ground of the map */
export const rise = (x, y) => (x < 823 || x > 842 || y < 759 || y > 763.6 ? 0 : 0.42 * smooth(823.5, 832, x) * (1 - smooth(839.7, 841.6, x)) * smooth(1.2, 2.05, y - across(x)) * (1 - smooth(762.75, 763.5, y)));
/** Trees and bushes with branches of their own: x, y, height, form, seed */
export const PLANTS = [
  [830.5, 757.0, 5.5, 'tree', 3], [826.5, 752.0, 5.3, 'wide', 8], [822.4, 764.3, 4.9, 'tree', 14], [824.7, 763.5, 4.1, 'tree', 21], [834.7, 764.3, 4.4, 'tree', 5], [837.6, 765.2, 4.9, 'tree', 30], [819.2, 753.2, 4.4, 'tree', 41],
  ...[[832.1, 756.5, 2.9], [833.7, 756.0, 3.3], [835.3, 756.9, 3.0], [836.9, 756.4, 3.7], [833.9, 754.4, 3.6], [837.1, 754.7, 3.9], [835.9, 763.6, 2.9], [833.3, 763.6, 2.6]].map(([x, y, h], i) => [x, y, h, 'bush', 60 + i]),
  ...[[804.5, 763.7, 3.4], [806.6, 764.2, 4.1], [808.7, 763.5, 3.6], [810.6, 764.3, 4.2], [812.5, 763.5, 3.3], [814.9, 764.2, 3.9], [817.3, 763.7, 3.5], [808.0, 766.0, 4.3], [812.9, 766.1, 4.4], [804.6, 755.2, 2.6], [806.8, 754.7, 3.1], [812.6, 754.6, 2.7]].map(([x, y, h], i) => [x, y, h, 'hedge', 90 + i]),
  ...[[825.7, 756.45, 3.1], [827.4, 756.9, 2.6], [824.3, 756.2, 2.2]].map(([x, y, h], i) => [x, y, h, 'bare', 110 + i]),
  ...[[824.6, 756.6, 1.7], [825.6, 755.9, 1.9], [826.7, 756.7, 1.5], [827.6, 756.0, 2.0], [828.6, 756.9, 1.6], [823.8, 755.6, 1.5], [820.8, 755.7, 1.2], [816.2, 755.9, 1.3], [811.4, 755.9, 1.4]].map(([x, y, h], i) => [x, y, h, 'cane', 120 + i]),
  // the far end, on the right: a forked tree, a trunk cut short, then saplings shoulder to shoulder with brambles at their feet
  [839.0, 756.7, 6.2, 'tree', 131], [842.0, 757.3, 6.4, 'tree', 133], [840.35, 757.55, 2.0, 'pollard', 134],
  ...[[841.0, 756.4, 4.2], [843.2, 757.1, 4.7], [844.3, 757.6, 5.2], [845.4, 757.0, 4.9], [846.4, 757.8, 5.0], [847.6, 757.3, 5.3], [848.7, 758.1, 4.8], [850.0, 757.7, 5.1], [851.3, 758.3, 4.7], [852.6, 757.9, 5.0], [853.9, 758.5, 4.5], [855.3, 758.2, 4.8], [856.7, 758.6, 4.3]].map(([x, y, h], i) => [x, y, h, 'bush', 140 + i]),
  ...[[840.9, 757.0, 1.8], [843.6, 757.3, 1.9], [846.6, 757.6, 1.8], [850.4, 757.9, 1.7], [841.2, 757.7, 1.6], [842.7, 757.9, 1.7], [844.1, 758.1, 1.5], [845.7, 758.2, 1.7], [847.4, 758.4, 1.5], [849.4, 758.6, 1.6], [851.9, 758.9, 1.6]].map(([x, y, h], i) => [x, y, h, 'cane', 160 + i]),
  ...[[843.0, 765.6, 4.4], [846.6, 766.5, 4.2]].map(([x, y, h], i) => [x, y, h, 'bush', 190 + i]),
  ...[[850.6, 758.5, 1.2], [853.0, 758.9, 1.4], [842.2, 764.75, 1.6], [843.9, 766.1, 1.9]].map(([x, y, h], i) => [x, y, h, 'ever', 170 + i]),
  // behind the pickets fruit trees, beyond the gate a spruce and two old trees
  [841.5, 764.9, 6.0, 'tree', 181], [844.2, 764.6, 5.4, 'tree', 182], [845.2, 766.0, 5.0, 'wide', 183], [848.7, 766.0, 4.7, 'tree', 184], [870.0, 766.9, 8.2, 'wide', 185], [871.2, 763.4, 7.8, 'wide', 186], [860.7, 768.1, 9.0, 'spruce', 187],
];
/** The car that stands behind the netting */
export const CARS = [['suv', 829.9, 748.2, -0.35, '#8f1f1f']];

/** What a wheel cannot pass, as lines from point to point */
export const BARS = [BOARDS.L, NET.L, [BOARDS.L.at(-1), [839.3, 762.3], ...PANEL, ...PICKETS.L], END, TRUNK.slice(0, 2)];
/** What the rule-made street data put here before the pictures: plot walls, shrubs in the way, shrubs in the open field on the right */
const RING = [[801, 755], [812, 754.2], [830, 753], [845, 755], [860, 756.3], [866, 758], [866, 769], [857, 768.6], [850, 766.6], [845, 765.6], [839, 764.9], [833, 764.6], [820, 764.6], [801, 764.8]];
/** The open field on the right, short dry grass */
export const FIELD = [[836.5, 755.6], [842, 756.6], [848, 757.4], [856, 758.4], [864, 757.5], [871, 753.5], [873, 746], [870, 738], [862, 733.5], [854, 741.5], [844, 742], [838.5, 745], [836, 750]];
const holds = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [ax, ay] = R[i], [bx, by] = R[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; } return c; };
export const mine = (x, y) => x > 800 && x < 874 && y > 732 && y < 770 && (holds(RING, x, y) || holds(FIELD, x, y));

/** The painted strip: position, metres along, metres across (left is positive), half width of the gravel there */
export function strip() {
  const P = [], T = [], I = [], w = 4.3, n = Math.ceil(TRACK.length / 0.5); for (let i = 0; i <= n; i++) { const s = (i / n) * TRACK.length, { p, u } = TRACK.at(s); for (const t of [-w, w]) { P.push(p[0] - u[1] * t, p[1] + u[0] * t); T.push(s, t, flare(s)); } if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2); } return { P, T, I };
}
/** The field as a fan from its middle: position, 0 in the middle to 1 at the rim */
export function field() { const n = FIELD.length, c = [0, 1].map((e) => FIELD.reduce((s, p) => s + p[e], 0) / n); return { P: [...c, ...FIELD.flat()], T: [0, ...FIELD.map(() => 1)], I: FIELD.flatMap((_, i) => [0, i + 1, ((i + 1) % n) + 1]) }; }
export const FIELD_FS = /* glsl */ `in float vT; in vec2 vP; layout(location=0) out vec4 o; uniform float uSummer; void main(){ vec4 a = texture(uNoise,vP*.055), b = texture(uNoise,vP*.31+.2), f = texture(uNoise,vP*1.7); if (vT > .70+.16*a.g+.09*b.g+.09*f.g) discard; o = vec4(mix(mix(vec3(.60,.56,.39),vec3(.67,.63,.45),b.g),mix(vec3(.36,.42,.22),vec3(.44,.48,.27),b.g),clamp(uSummer*.9+.45*smoothstep(.5,.75,a.r),0.,1.))*(.92+.16*f.b),.93); }`;
/** Colour and kind of the ground across the track, painted into the ground maps. Alpha: 1 grass, .66 soil, .5 gravel */
export const STRIP_FS = /* glsl */ `in vec3 vT; in vec2 vP; layout(location=0) out vec4 o; uniform float uSummer; void main(){
  vec4 a = texture(uNoise,vP*.17), b = texture(uNoise,vP*.63+.3), f = texture(uNoise,vP*2.1); float s = vT.x, t = vT.y+(a.g-.5)*.22, w = vT.z, d = abs(t), end = max(smoothstep(.5,2.2,w),smoothstep(41.,44.,s)), half_ = ${HALF}+w+(b.g-.5)*.42+(a.r-.5)*.3; if (d > half_+1.0+(b.r-.5)*1.3) discard; if (s > ${(TRACK.length - 0.3).toFixed(2)}-b.g*1.3) discard;
  vec3 grey = mix(vec3(.37,.36,.345),vec3(.58,.56,.53),b.b)*(.72+.56*f.b)*(1.+.34*smoothstep(28.,37.,s)), tan_ = mix(vec3(.66,.59,.47),vec3(.74,.67,.55),a.g)*(.9+.2*f.b), green = mix(vec3(.36,.40,.22),vec3(.44,.47,.27),b.g), dry = mix(vec3(.60,.53,.36),vec3(.67,.60,.42),b.g), turf = mix(dry,green,clamp(smoothstep(.35,.62,a.r+(b.g-.5)*.4)*mix(mix(.42,.2,smoothstep(28.,37.,s)),1.,uSummer)+uSummer*.35,0.,1.)); turf = mix(turf,vec3(dot(turf,vec3(.33,.5,.17))),.36*smoothstep(28.,37.,s));
  float rut = smoothstep(${RUTW}+.18,${RUTW}-.12,abs(d-${RUT}-w*.25)), mid = (1.-smoothstep(${STRIP}-.10,${STRIP}+.12,d+(f.g-.5)*.16))*smoothstep(.2,2.5,s)*(1.-smoothstep(${(POURED[0] - 1.6).toFixed(1)},${POURED[0].toFixed(1)},s+(b.r-.5)*1.8)), edge = smoothstep(half_-.16,half_+.10,d+(f.g-.5)*.2);
  vec3 c = mix(grey,tan_,rut*(.70+.30*smoothstep(.3,.6,b.r))*(1.-.62*smoothstep(28.,36.,s))*mix(.75,1.,uSummer)); c = mix(c, grey*1.02, end*.6); float k = .5+.12*rut; c = mix(c,turf,mid); k = mix(k,.97,mid); c = mix(c,mix(turf,vec3(.50,.45,.36),smoothstep(.62,.8,b.r)*.6),edge); k = mix(k,.95,edge);
  float q = min(smoothstep(${POURED[0].toFixed(1)},${(POURED[0] + 0.5).toFixed(1)},s+(b.g-.5)*2.6+(f.g-.5)*.5),smoothstep(${(POURED[1] + 0.9).toFixed(1)},${POURED[1].toFixed(1)},s+(a.r-.5)*3.+(f.r-.5)*.6))*smoothstep(half_-.05,half_-.32,d+(b.b-.5)*.5); // a thin layer of cement, broken at its rim, worn through here and there
  q *= 1.-.7*smoothstep(.78,.86,b.g+.12*f.b); c = mix(c,mix(vec3(.70,.67,.605),vec3(.775,.75,.685),b.r)*(.95+.10*f.g),q); k = mix(k,.465,q);
  float lawn = smoothstep(${LAWN.toFixed(1)},${(LAWN + 1).toFixed(1)},s+(b.r-.5)*2.4+(f.g-.5)*.8); c = mix(c,mix(dry,green,smoothstep(.45,.75,b.g)*.5),lawn*.9); k = mix(k,.95,lawn); o = vec4(c,k); }`;

/** Trees that stand further back: x, y, kind, height in decimetres, seed */
export const ADDED = [[836.4, 766.8, 3, 40, 3], [842.3, 768.9, 4, 38, 17], [820.4, 767.3, 4, 41, 19]];
/** Takes the old guesses out of the street data and adds what stands beside the lane */
export function tidy(st) {
  const B = st.bin; for (let i = 0; i < B.v_k.length; i++) if (mine(st.v_xy[i * 2], st.v_xy[i * 2 + 1])) B.v_h[i] = 0; const add = ADDED, join = (a, b) => { const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  st.v_xy = join(st.v_xy, add.flatMap((v) => [v[0], v[1]])); B.v_k = join(B.v_k, add.map((v) => v[2])); B.v_h = join(B.v_h, add.map((v) => v[3])); B.v_r = join(B.v_r, add.map((v) => v[4])); return st;
}
/** Grass, gravel and leaves for one stretch of lane: tufts [x, y, turn, size, height, dry, hash], stones [x, y, turn, size, shade], dead leaves [x, y, turn, size, hash] */
export function litter(s0, s1, k = 1) {
  const T = [], G = [], F = [], len = s1 - s0, fence = (x) => (x < 819.4 ? 763.2 : x < 838.55 ? BOARDS.at(clamp(x - 819.4, 0, BOARDS.length)).p[1] - 0.12 : x < 841.3 ? 762.6 : x < 854.4 ? PICKETS.at((x - 841.3) * 1.018).p[1] - 0.1 : 767), taken = (x, y) => y > fence(x) || holds(MOUND, x, y) || Math.hypot(x - 806.1, y - 762.1) < 0.3; let q = Math.round(s0 * 977) + 5; const r = () => hash(++q), place = (s, t) => { const { p, u } = TRACK.at(s); return [p[0] - u[1] * t, p[1] + u[0] * t]; };
  for (let i = 0, n = Math.round(len * 420 * k); i < n; i++) { const s = s0 + r() * len, z = r(), f = flare(s); let t = z < 0.27 ? (r() - 0.5) * 2 * STRIP * 0.98 : z < 0.62 ? HALF + f - 0.12 + r() ** 0.8 * 1.9 : -(HALF + f - 0.12 + r() ** 0.8 * 1.75); if (z < 0.27 && (s < 1.6 || s > POURED[0] - 1.4)) continue; const [x, y] = place(s, t); if (taken(x, y)) continue; const a = hash(Math.floor(x * 1.3) * 91 + Math.floor(y * 1.3) * 57), far = clamp((Math.abs(t) - HALF - f) / 1.6), dry = r() < 0.34 + 0.34 * (a - 0.5) * 2 + 0.2 * far, tall = far > 0.75 && r() < 0.3; if (r() < (a > 0.82 ? 0.6 : 0.12)) continue; T.push([x, y, r() * 6.28, 0.7 + 0.7 * r(), (z < 0.27 ? 0.04 : 0.055 + 0.075 * far) * (0.6 + 0.9 * r()) * (tall ? 2.3 : 1), dry || tall ? 1 : 0, r()]); }
  // long dead grass at the foot of the board fence and of the pickets, short grass before the gate
  for (let i = 0, n = Math.round(len * 150 * k); i < n; i++) { const s = s0 + r() * len, x = TRACK.at(s).p[0], o = r(), far = r() ** 1.5, y = fence(x) + 0.02 - 0.95 * far; if (s < 17 || x > 854.6 || o > clamp((s - 17) / 7) || holds(MOUND, x, y) || (x > 838 && x < 841.3 && y > 761.9)) continue; T.push([x, y, r() * 6.28, 0.9 + 0.9 * r(), (0.13 + 0.17 * r()) * (1.15 - 0.6 * far), 1, r()]); }
  for (let i = 0, a = Math.max(s0, LAWN), n = Math.round(Math.max(s1 - a, 0) * 300 * k); i < n; i++) { const s = a + r() * (s1 - a), [x, y] = place(s, (r() - 0.5) * 2 * (HALF + flare(s) + 0.4)); if (!taken(x, y)) T.push([x, y, r() * 6.28, 0.7 + 0.6 * r(), 0.035 + 0.05 * r(), r() < 0.62 ? 1 : 0, r()]); }
  for (let i = 0, n = Math.round(len * 330 * k); i < n; i++) { const s = s0 + r() * len, f = flare(s), v = r(), t = (r() < 0.5 ? 1 : -1) * (v < 0.34 ? STRIP + 0.02 + r() * 0.14 : v < 0.86 ? HALF + f - 0.42 + r() * 0.55 : 0.4 + r() * (HALF + f)), [x, y] = place(s, t); if (taken(x, y) || (s > POURED[0] + 0.5 && Math.abs(t) < HALF + f - 0.5 && r() < 0.85)) continue; G.push([x, y, r() * 6.28, 0.006 + 0.015 * r() ** 2.2 + (r() > 0.992 ? 0.025 : 0), 0.6 + 0.5 * r()]); }
  // last year's leaves gather under the pickets and under the saplings
  for (let i = 0, n = Math.round(len * 95 * k); i < n; i++) { const s = s0 + r() * len, left = r() < 0.55, x = TRACK.at(s).p[0], [, y] = left ? [0, fence(x) - 0.05 - 1.1 * r() ** 1.4] : place(s, -(HALF + flare(s) * 0.6 + 0.35 + 1.5 * r())); if (s < (left ? 37 : 34) || x > 855 || holds(MOUND, x, y)) continue; F.push([x, y, r() * 6.28, 0.02 + 0.022 * r(), r()]); }
  return { T, G, F };
}
