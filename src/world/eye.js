// The eye's adaptation: close to the ground in the shadow of a block, the picture opens up and loses the blue of the sky, as eyes and cameras do.
import { U } from '../gfx/common.js';
const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
/** Exposure for a mean luminance: bright days are held back, nights lifted, dusk in between */
export const expose = (lum) => (0.36 + 0.09 * smooth(0.02, 0.4, lum)) / (lum ** 0.8 * 0.62 + 0.022);
/** What a cloud leaves of the sun at a place: cloudShade() of the shaders, for the eye */
export function cloudAt(x, y, S = U.uCloudS.value, s = U.uSunDir.value, noise = U.uNoise.value?.image) {
  if (S.x < 0.01 || !noise) return 1; const { data, width: n } = noise, u = ((x + (s.x / Math.max(s.z, 0.12)) * 900) * 0.00041 + S.y) * n - 0.5, v = ((y + (s.y / Math.max(s.z, 0.12)) * 900) * 0.00041 + S.z) * n - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  const at = (p, q) => { const k = ((((q % n) + n) % n) * n + (((p % n) + n) % n)) * 4; return (data[k] * 0.84 + data[k + 1] * 0.16) / 255; }, t = (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b, k = 0.84 + (0.27 - 0.84) * S.x;
  return 1 - 0.86 * smooth(0.1, 0.32, S.x) * smooth(k - 0.05, k + 0.13, t);
}
const luma = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
/** How far to open in full shade (1 = not at all), and the gains that take the sky's tint out. up: light of the sky, open: exposure in the open */
export function inShade(up, open) { const l = luma(up); return { gain: Math.min(Math.max((expose(0.32 * 0.85 * l * 0.62) * 0.92) / open, 1), 2.2), tint: l > 1e-6 ? up.map((v) => Math.min(Math.max(1 + (l / Math.max(v, 1e-6) - 1) * 0.42, 0.7), 1.4)) : [1, 1, 1] }; }

const PTS = [[0.5, 0.5], [0.25, 0.55], [0.75, 0.55], [0.5, 0.7], [0.2, 0.78], [0.8, 0.78], [0.38, 0.38], [0.62, 0.38], [0.12, 0.42], [0.88, 0.42], [0.5, 0.88]], HIGH = [[0.5, 0.18], [0.3, 0.22], [0.7, 0.22], [0.5, 0.27], [0.15, 0.3], [0.85, 0.3]], ALL = [...PTS, ...HIGH]; // the upper ones only matter where they meet a sunlit wall, which must not burn out
export class Eye {
  constructor(w) { this.w = w; this.k = null; this.trees = this.grove = 0; this.goal = this.share = 0; this.room = this.lit = 0; this.at = -1e9; this.key = ''; }
  /** Share of the picture that no sun reaches, 0 to 1; the sky counts as light. From a wall the look towards the sun starts beyond the cells of the height map that hold the wall itself */
  shade() {
    const { w } = this, { e } = w, s = U.uSunDir.value; this.trees = 0; if (s.z < 0.02 || U.uSunCol.value.y < 1e-3) return 1; if (U.uNight.value > 0.5) return 0; let n = 0, nt = 0;
    for (const [u, v] of ALL) { const up = v < 0.36, h = w.pick(u * e.W, v * e.H); if (!h || (up && !h.b)) continue; const o = w.eye, L = Math.hypot(o[0] - h.x, o[1] - h.y, o[2] - h.z) || 1, q = [0, 1, 2].map((i) => [h.x, h.y, h.z][i] + ((o[i] - [h.x, h.y, h.z][i]) / L) * 0.6); const wall = !w.sees(q[0], q[1], q[2], h.b ? w.fields.S : 1.6, [q[0] + s.x * 400, q[1] + s.y * 400, q[2] + s.z * 400]), tree = !wall && w.fields.shaded(q[0], q[1], q[2], [s.x, s.y, s.z]), lit = !wall && !tree; if (tree && !up) nt++; if (up) n -= lit ? 1.3 : 0; else if (!lit) n++; } this.trees = nt / PTS.length; return Math.max(n, 0) / PTS.length;
  }
  /** now: without the slow adjustment. Returns true while the eye is still adjusting */
  update(t, now) {
    const { w } = this, { sky, post } = w.e, v = w.view, near = 1 - smooth(110, 420, v.dist), s = U.uSunDir.value;
    if (now || t - this.at > 240) { const key = near ? [v.x, v.y, v.z, v.dist, v.az, v.el, s.x * 50, s.y * 50, s.z * 50].map((q) => q.toFixed(1)).join() : ''; if (key !== this.key) { this.key = key; this.share = near ? near * smooth(0.3, 0.95, this.shade()) : 0; this.grove = near ? near * smooth(0.3, 0.9, this.trees || 0) : 0; this.dark = near && U.uNight.value > 0.5 ? near * (1 - 0.5 * w.fields.lampAt(v.x, v.y) - 0.5 * w.fields.lampAt(w.eye[0], w.eye[1])) * (1 - (w.yard?.lightAt(v.x, v.y) || 0)) : 0; } this.goal = Math.max(this.share, U.uNight.value > 0.5 ? 0 : near * 0.85 * (1 - cloudAt(v.x, v.y))); this.lit = 0; if (near && U.uNight.value > 0.5) for (const p of w.parts || []) if (p.lamplit) this.lit = Math.max(this.lit, p.lamplit(v)); this.at = t; } // a cloud drifting over is shade too
    const d = Math.min(Math.max(t - (this.t ?? t), 0), 100); this.t = t; this.k = this.k == null || now ? this.goal : this.k + (this.goal - this.k) * (1 - Math.exp(-d / 420)); if (Math.abs(this.goal - this.k) < 0.004) this.k = this.goal;
    this.kt = this.kt == null || now ? this.grove || 0 : this.kt + ((this.grove || 0) - this.kt) * (1 - Math.exp(-d / 420)); if (Math.abs(this.kt - (this.grove || 0)) < 0.004) this.kt = this.grove || 0; // under a roof of leaves there is far less light than in the shade of a wall, and the eye opens further
    const { gain, tint } = sky.shade, k = this.k; this.dk = this.dk == null || now ? this.dark || 0 : this.dk + ((this.dark || 0) - this.dk) * (1 - Math.exp(-d / 900)); if (Math.abs(this.dk - (this.dark || 0)) < 0.004) this.dk = this.dark || 0; this.room = now ? this.lit : this.room + (this.lit - this.room) * (1 - Math.exp(-d / 700)); if (Math.abs(this.room - this.lit) < 0.004) this.room = this.lit; // away from lamps the eye gets used to the dark, in a lit room to the light
    sky.exposure = U.uExpo.value = sky.open * (1 + (gain - 1) * k) * (1 + 0.7 * this.kt) * (1 + 0.6 * this.dk * U.uNight.value * (1 - this.room)) * (1 - 0.64 * this.room); post.f.uTint.value.set(1 + (tint[0] - 1) * k, 1 + (tint[1] - 1) * k, 1 + (tint[2] - 1) * k); return this.k !== this.goal || this.dk !== (this.dark || 0) || this.room !== this.lit || this.kt !== (this.grove || 0);
  }
}
