// Crowns of trees as bodies that light passes through in part. Sizes follow src/world/trees.js, which draws the same trees leaf by leaf.
import { SPECIES, isPlum } from '../world/trees.js';
export { SPECIES };
const TALL = [1.5, 1.25, 1.5, 1.6, 1.2, 1, 1, 1.2, 1], LOW = [0.24, 0.08, 0.2, 0.03, 0.2, 0.02, 0.02, 0.2, 0.06], PLUM = 7;
/** Middle, radius and half height of the crown of tree i, null for the smallest shrubs */
export function crownOf(st, i) { const B = st.bin, k0 = B.v_k[i], k = isPlum(i, k0, (B.v_h[i] / 10) * TALL[0]) ? PLUM : k0, h = (B.v_h[i] / 10) * TALL[k], r = Math.min((B.v_r[i] / 10) * (k === 5 || k === 6 ? 1 : 1.22), h * SPECIES[k].cap); return h < 0.6 ? null : { x: st.v_xy[i * 2], y: st.v_xy[i * 2 + 1], z: (h * (1 + LOW[k])) / 2, r, h: (h * (1 - LOW[k])) / 2, k }; }
