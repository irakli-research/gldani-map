// Turns joint positions into the matrices that bend a dog's mesh.
import { BONES, skeleton } from './form.js';

/** Where each bone starts and ends; ears turn with the head, everything else keeps its side */
const SPAN = { pelvis: ['pelvis', 'belly'], belly: ['belly', 'chest'], chest: ['chest', 'neckA'], neckA: ['neckA', 'neckB'], neckB: ['neckB', 'head'], head: ['head', 'nose'], jaw: ['jaw', 'chin'], t0: ['t0', 't1'], t1: ['t1', 't2'], t2: ['t2', 't3'], t3: ['t3', 't4'], t4: ['t4', 't5'] };
for (const k of ['L', 'R']) Object.assign(SPAN, { ['ear' + k]: ['ear' + k, 'tip' + k], ['tip' + k]: ['tip' + k, 'end' + k], ['scap' + k]: ['scap' + k, 'hum' + k], ['hum' + k]: ['hum' + k, 'rad' + k], ['rad' + k]: ['rad' + k, 'met' + k], ['met' + k]: ['met' + k, 'toe' + k], ['toe' + k]: ['toe' + k, 'tipF' + k], ['fem' + k]: ['fem' + k, 'tib' + k], ['tib' + k]: ['tib' + k, 'tar' + k], ['tar' + k]: ['tar' + k, 'pha' + k], ['pha' + k]: ['pha' + k, 'tipH' + k] });
const LIST = BONES.map((b) => [...SPAN[b], /^(ear|tip)[LR]$/.test(b)]);

/** Rest frame: origin and the three axes of every bone */
export function rest(b) { const J = skeleton(b), g = 0.42, s = b.s * b.head, l = 0.032 + 0.092 * b.muz; J.chin = [J.jaw[0] + l * s * Math.cos(g), 0, J.jaw[2] - l * s * Math.sin(g)]; J.gape = g; const o = new Float32Array(BONES.length * 12); LIST.forEach(([a, e, ear], i) => frame(o, i * 12, J[a], J[e], ear ? [1, 0, 0] : [0, 1, 0])); return { J, o }; }
/** Origin at a, first axis towards e, second as near to r as it can be */
export function frame(o, k, a, e, r) {
  let x = e[0] - a[0], y = e[1] - a[1], z = e[2] - a[2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; let d = r[0] * x + r[1] * y + r[2] * z, sx = r[0] - x * d, sy = r[1] - y * d, sz = r[2] - z * d; const m = Math.hypot(sx, sy, sz) || 1; sx /= m; sy /= m; sz /= m;
  o[k] = x; o[k + 1] = y; o[k + 2] = z; o[k + 3] = sx; o[k + 4] = sy; o[k + 5] = sz; o[k + 6] = y * sz - z * sy; o[k + 7] = z * sx - x * sz; o[k + 8] = x * sy - y * sx; o[k + 9] = a[0]; o[k + 10] = a[1]; o[k + 11] = a[2];
}
const P = new Float32Array(12);
/** Rows of a 3x4 matrix per bone into `out`. J: posed joints; side: bone -> its side vector */
export function matrices(out, R, J, side, list = LIST, bones = BONES) {
  list.forEach(([a, e], i) => { frame(P, 0, J[a], J[e], side(bones[i])); const q = i * 12, o = R.o; for (let r = 0; r < 3; r++) { const m = [0, 1, 2].map((c) => P[r] * o[q + c] + P[3 + r] * o[q + 3 + c] + P[6 + r] * o[q + 6 + c]); out[q + r * 4] = m[0]; out[q + r * 4 + 1] = m[1]; out[q + r * 4 + 2] = m[2]; out[q + r * 4 + 3] = P[9 + r] - (m[0] * o[q + 9] + m[1] * o[q + 10] + m[2] * o[q + 11]); } }); return out;
}
