// Turns joint positions into the matrices that bend a cat's mesh, and thins the mesh out for cats seen from afar.
import { BONES, TAIL, skeleton } from './form.js';
import { frame, matrices } from '../dogs/rig.js';

/** Where each bone starts and ends */
const SPAN = { pelvis: ['pelvis', 'belly'], belly: ['belly', 'chest'], chest: ['chest', 'neckA'], neckA: ['neckA', 'neckB'], neckB: ['neckB', 'head'], head: ['head', 'nose'], jaw: ['jaw', 'chin'] };
for (let i = 0; i < TAIL; i++) SPAN['t' + i] = ['t' + i, 't' + (i + 1)];
for (const k of ['L', 'R']) Object.assign(SPAN, { ['ear' + k]: ['ear' + k, 'tip' + k], ['tip' + k]: ['tip' + k, 'end' + k], ['scap' + k]: ['scap' + k, 'hum' + k], ['hum' + k]: ['hum' + k, 'rad' + k], ['rad' + k]: ['rad' + k, 'met' + k], ['met' + k]: ['met' + k, 'toe' + k], ['toe' + k]: ['toe' + k, 'tipF' + k], ['fem' + k]: ['fem' + k, 'tib' + k], ['tib' + k]: ['tib' + k, 'tar' + k], ['tar' + k]: ['tar' + k, 'pha' + k], ['pha' + k]: ['pha' + k, 'tipH' + k] });
const LIST = BONES.map((b) => SPAN[b]), EAR = BONES.map((b) => /^(ear|tip)[LR]$/.test(b));

/** Rest frame: joints, and origin and axes of every bone */
export const REST = (() => { const J = skeleton(), o = new Float32Array(BONES.length * 12); LIST.forEach(([a, e], i) => frame(o, i * 12, J[a], J[e], EAR[i] ? [1, 0, 0] : [0, 1, 0])); return { J, o }; })();
export const bend = (out, J, side) => matrices(out, REST, J, side, LIST, BONES);

/** The same mesh with fewer triangles: points that share a cell of `size` metres become one */
export function thin(pos, idx, size) {
  const n = pos.length / 3, to = new Uint32Array(n), M = new Map(), q = size * 65535; for (let i = 0; i < n; i++) { const k = Math.floor(pos[i * 3] / q) * 1e6 + Math.floor(pos[i * 3 + 1] / q) * 1e3 + Math.floor(pos[i * 3 + 2] / q); let j = M.get(k); if (j === undefined) M.set(k, (j = i)); to[i] = j; }
  const I = [], seen = new Set(); for (let i = 0; i < idx.length; i += 3) { const a = to[idx[i]], b = to[idx[i + 1]], c = to[idx[i + 2]]; if (a === b || b === c || a === c) continue; const m = Math.min(a, b, c), r = m === a ? [a, b, c] : m === b ? [b, c, a] : [c, a, b], k = r.join(); if (seen.has(k)) continue; seen.add(k); I.push(...r); } return new Uint32Array(I);
}
