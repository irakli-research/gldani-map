// What a face does by itself: blinking, small jumps of the eyes, a mouth that forms words, a smile that comes and goes.
import { hash, smooth, clamp, lerp } from '../util.js';
import { MOVE, FACE } from './face.js';
import { by, euler, turn } from './math.js';

/** Shapes of the mouth in the order of FACE: jaw, round, wide, press, part */
const VOICE = [[0.36, 0, 0.14, 0, 0.26], [0.26, 0.5, 0, 0, 0.18], [0.14, 0, 0.36, 0, 0.26], [0.0, 0, 0, 0.75, 0], [0.20, 0.2, 0, 0, 0.2], [0.42, 0.1, 0.04, 0, 0.2], [0.10, 0.7, 0, 0, 0.1], [0.06, 0, 0.2, 0.1, 0.24], [0.22, 0, 0.26, 0, 0.2]], SAY = ['jaw', 'round', 'wide', 'press', 'part'].map((n) => MOVE[n]);
const h = (i, s) => hash(i * 7.31 + s * 13.7);
/** One blink that began u seconds ago: shut quickly, open more slowly */
const lash = (u) => (u < 0 || u > 0.32 ? 0 : u < 0.075 ? smooth(0, 0.075, u) : 1 - smooth(0.11, 0.32, u));

export class Mien {
  /** rest: what this face looks like when nothing moves it */
  constructor(rest, seed) { this.rest = rest; this.seed = seed; this.m = new Float32Array(FACE.length); this.say = 0; this.smile = 0; this.neck = null; this.level = 0; this.eye = [0, 0]; this.jerk = -9; }
  /** The head follows where the eyes already are. P: pose; dt: seconds since the last picture */
  gaze(P, dt, t) {
    const N = P.neck, was = this.neck; if (!was || dt > 0.2) this.neck = [...N]; else { const k = 1 - Math.exp(-dt / 0.13); for (let i = 0; i < 3; i++) was[i] += (N[i] - was[i]) * k; }
    // whoever stands or sits holds the head almost level, whatever the back does
    const n = this.neck; { const q = by(P.hq, by(euler(...P.spine), euler(...n))), x = turn(q, [1, 0, 0])[2], z = turn(q, [0, 0, 1])[2], r = -Math.asin(clamp(x, -1, 1)); this.level = (Math.tanh(r / 0.11) * 0.11 - r) * smooth(0.55, 0.85, z); }
    const i = Math.floor(t * 0.9 + this.seed), u = t * 0.9 + this.seed - i, a = h(i, this.seed) > 0.35 ? 1 : 0, b = h(i - 1, this.seed) > 0.35 ? 1 : 0, e = smooth(0, 0.045, u - h(i, 5) * 0.5), J = (q, c) => (h(q, c) - 0.5) * (c === 1 ? 0.10 : 0.05), x = clamp(P.eye[0] + (N[2] - n[2]) + lerp(b * J(i - 1, 1), a * J(i, 1), e), -0.5, 0.5), y = clamp(P.eye[1] + (N[0] - n[0]) + lerp(b * J(i - 1, 2), a * J(i, 2), e), -0.32, 0.4);
    if (Math.abs(x - this.eye[0]) > 0.16 && t - this.jerk > 1.4) this.jerk = t; this.eye = [x, y]; P.neck = [n[0], n[1] + this.level, n[2]]; P.eye = this.eye; return P;
  }
  /** How far each movement of the face goes */
  step(P, dt, t) {
    const m = this.m, r = this.rest, s = this.seed, k = 1 - Math.exp(-dt / 0.18); m.fill(0); this.say += ((P.say || 0) - this.say) * k; this.smile += ((P.smile || 0) - this.smile) * (1 - Math.exp(-dt / 0.5));
    // words of three to eight sounds with short stops between them
    { const v = this.say, p = Math.floor(t / 2.3 + s), q = t / 2.3 + s - p, on = v * smooth(0, 0.06, q) * (1 - smooth(0.62 + 0.3 * h(p, 3), 0.70 + 0.3 * h(p, 3), q)), x = t * 7.4 + 0.8 * Math.sin(t * 2.9 + s), i = Math.floor(x), u = smooth(0.1, 0.9, x - i), A = VOICE[Math.floor(h(i, s) * VOICE.length)], B = VOICE[Math.floor(h(i + 1, s) * VOICE.length)], loud = 0.65 + 0.5 * h(p, 9); for (let j = 0; j < 5; j++) m[SAY[j]] += lerp(A[j], B[j], u) * on * loud; m[MOVE.up] += on * 0.45 * smooth(0.55, 0.9, h(Math.floor(t * 1.3), s + 2)) * Math.sin(Math.PI * ((t * 1.3) % 1)); this.on = on; }
    const smile = this.smile * (1 - 0.45 * this.say); m[MOVE.smile] += smile; m[MOVE.squint] += smile * 0.35; m[MOVE.jaw] += (P.jaw || 0) * (1 - 0.5 * this.say); for (const n in r) m[MOVE[n]] += r[n] * (n === 'smile' ? 1 - 0.6 * smile : 1);
    { const T = 3.4, i = Math.floor(t / T + s * 0.37), u = (t / T + s * 0.37 - i) * T, at = 0.3 + h(i, s) * 2.2; let b = Math.max(lash(u - at), h(i, 4) > 0.8 ? lash(u - at - 0.42) : 0, lash(t - this.jerk)); b = Math.max(b, P.lid || 0); m[MOVE.blink] += b * (1 - m[MOVE.blink]); } return m;
  }
}
