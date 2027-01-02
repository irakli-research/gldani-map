// The man with the guitar: what he does from moment to moment, as a pose for his skeleton. He starts a recording, plays and sings his song into the microphone, stops it, writes in his notebook, and begins again. Hands and mouth follow the real recording (tune.js).
// Everything follows from the time alone. Two frames: his own (right, forward, up, from the floor under the chair) and that of the guitar (guitar.js); hands on the guitar are kept in the latter.
import { add, sub, mul, dot, cross, unit, mix, axis, by, back, turn, slerp, euler, carry, ONE } from '../people/math.js';
import { Rig, at, stand } from '../people/rig.js';
import { hash } from '../util.js';
import { press, string } from './guitar.js';
import { STUDIO } from './place.js';
import { LONG, PULSES, VOICE } from './tune.js';

const { sin, cos, PI, min, max, exp, floor, abs } = Math, clamp = (v, a = 0, b = 1) => min(max(v, a), b), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, bump = (t) => (t > 0 && t < 1 ? sin(PI * t) ** 2 : 0);
/** Chords: which finger (2 forefinger to 5 little finger) is on which string behind which fret; bass: the string the thumb plucks */
export const CHORDS = {
  Am: { bass: 5, on: { 2: [2, 1], 3: [4, 2], 4: [3, 2] } }, C: { bass: 5, on: { 2: [2, 1], 3: [4, 2], 4: [5, 3] } }, G: { bass: 6, on: { 2: [5, 2], 3: [6, 3], 4: [2, 3], 5: [1, 3] } }, Em: { bass: 6, on: { 3: [5, 2], 4: [4, 2] } },
  F: { bass: 4, on: { 2: [2, 1], 3: [3, 2], 4: [4, 3] } }, Dm: { bass: 4, on: { 2: [1, 1], 3: [3, 2], 4: [2, 3] } },
};
export const SONG = ['Am', 'Em', 'F', 'C', 'Am', 'Em', 'F', 'G', 'C', 'G', 'Am', 'F', 'Dm', 'Am', 'F', 'G'];
/** Which finger plucks on each half beat: 1 thumb, 2 to 4 the fingers on strings 3, 2, 1 */
export const PICK = [1, 2, 3, 4, 1, 3, 2, 4];

/** What he does: name, seconds. The recording lasts as long as the song. The chair turns to the desk for `stop`, `write` and `press` */
export const PLAN = [['record', LONG + 0.6], ['stop', 6], ['write', 62], ['press', 6]], ROUND = PLAN.reduce((s, p) => s + p[1], 0), PRESS = ROUND - 6;
/** The part of the round that a moment lies in: [name, seconds since it began, its length] */
export function part(t) { t = ((t % ROUND) + ROUND) % ROUND; for (const [n, l] of PLAN) { if (t < l) return [n, t, l]; t -= l; } return [...PLAN[0].slice(0, 1), 0, PLAN[0][1]]; }
/** Beats at a moment of the round; two strings to a beat, four beats to a chord. Between two songs they run on, so that a round holds whole turns of the chords */
const LAST = (PULSES.length - 1) * 2, TURN = 128, ALL = Math.ceil((LAST + 100) / TURN) * TURN, END = PULSES.at(-1) / 100, FIRST = PULSES[0] / 100;
export function beats(t) {
  t = ((t % ROUND) + ROUND) % ROUND; if (t < FIRST || t >= END) return ((((t - END + ROUND) % ROUND) / (ROUND - END + FIRST)) * (ALL - LAST) + LAST) % ALL; let a = 0, b = PULSES.length - 1; t *= 100; while (b - a > 1) { const m = (a + b) >> 1; if (PULSES[m] <= t) a = m; else b = m; } return (a + (t - PULSES[a]) / (PULSES[b] - PULSES[a])) * 2;
}
/** His voice: how open the mouth is (ten times a second), and whether he is in the middle of a line */
const MOUTH = Float32Array.from(VOICE, (c) => c / 9), LINE = MOUTH.map((_, i) => { let m = 0, n = 0; for (let j = max(i - 8, 0); j <= min(i + 6, MOUTH.length - 1); j++, n++) m += MOUTH[j]; return clamp((m / n) * 4); }), read = (A, t) => { t *= 10; if (t < 0 || t >= A.length - 1) return 0; const i = floor(t), f = t - i; return A[i] * (1 - f) + A[i + 1] * f; };
/** Where the song is loudest he strums, elsewhere he plucks: from, to */
export const STRUM = [[64.5, 81.5], [146, 181]];
/** The song at a moment: beats, does he play, does he sing, is it being recorded, how loud, how open his mouth */
export function song(t) {
  const [n, u, l] = part(t), beat = beats(t), fade = n === 'record' ? ease((u + 0.1) / 0.6) * ease((l - u - 1.6) / 1.5) : 0, rec = (n === 'press' && u > 3.1) || n === 'record' || (n === 'stop' && u < 2.9) ? 1 : 0;
  const voice = n === 'record' ? read(LINE, u) : n === 'write' ? 0.18 * bump(((u % 17) - 9) / 5) : 0, open = n === 'record' ? read(MOUTH, u) * 0.85 : voice * (0.25 + 0.75 * hash(floor(t * 3) * 2.7)) * sin(PI * ((t * 3) % 1));
  let strum = 0; if (n === 'record') for (const [a, b] of STRUM) strum = max(strum, ease((u - a) / 0.5) * ease((b - u) / 0.5)); const hit = exp(-((beat * 2) % 1) * 1.6); return { n, u, l, beat, fade, rec, voice, open, loud: clamp(fade * (0.32 + 0.34 * hit) + voice * 0.28 * (0.4 + open)), strum };
}

/** Where the guitar lies in his lap: saddle, turn. The neck points to his left, a little up and forward */
const NECK = unit([-0.89, 0.17, 0.42]), FACE = unit(sub([0.05, 0.965, 0.27], mul(NECK, dot([0.05, 0.965, 0.27], NECK)))), GUITAR = [[0.232, 0.268, 0.700], carry([1, 0, 0], [0, 0, 1], NECK, FACE)];
const UP = turn(GUITAR[1], [0, 1, 0]);

/** Tips of the fingers of a hand: H.p wrist, H.q its turn, grip and fan as in the rig */
export function tips(rig, s, H) {
  const R = rig.rest[s], [f, p] = R.hand, side = unit(cross(f, p)), W = rig.J[at['hand' + s]], out = []; for (let i = 1; i <= 5; i++) { const ax = i === 1 ? unit(cross(R.thumb, unit(add(mul(p, 0.9), side, s === 'L' ? 0.55 : -0.55)))) : side; let q = H.q, o = H.p, j0 = W; for (let j = 1; j <= 3; j++) { const J = rig.J[at[`f${i}${j}${s}`]]; o = add(o, turn(q, sub(J, j0))); let b = axis(ax, H.grip[i - 1][j - 1]); if (j === 1) b = by(axis(p, H.fan[i - 1]), b); q = by(q, b); j0 = J; } out.push(add(o, turn(q, sub(rig.E[at[`f${i}3${s}`]], j0)))); } return out;
}
/** Finds a hand whose fingertips lie where they should. want: spot for each finger or null; rest: how each finger is bent when it has nothing to do [fan, first joint, second]; keep: how willingly the hand leaves p and q; from: where the forearm comes from */
export function hold(rig, s, { p, q, want, rest, from, keep = [6, 1.1] }) {
  const N = 6 + 15, x = new Float64Array(N); for (let i = 0; i < 5; i++) x.set(rest[i], 6 + i * 3); const H = (v) => ({ p: [p[0] + v[0], p[1] + v[1], p[2] + v[2]], q: by(euler(v[3], v[4], v[5]), q), fan: [0, 1, 2, 3, 4].map((i) => v[6 + i * 3]), grip: [0, 1, 2, 3, 4].map((i) => [v[7 + i * 3], v[8 + i * 3], v[8 + i * 3] * (i ? 0.62 : 0.8)]) });
  const err = (v) => { const h = H(v), T = tips(rig, s, h), e = []; for (let i = 0; i < 5; i++) { const w = want[i], k = w ? 100 : 0; for (let c = 0; c < 3; c++) e.push(w ? (T[i][c] - w[c]) * k : 0); const [a, b, c_] = [v[6 + i * 3], v[7 + i * 3], v[8 + i * 3]], r = rest[i], z = w ? 0.22 : 1; e.push((a - r[0]) * 1.1 * max(z, 0.5), (b - r[1]) * 0.6 * z, (c_ - r[2]) * 0.6 * z, 6 * (max(-0.35 - b, 0) + max(b - 1.45, 0)), 6 * (max(0.06 - c_, 0) + max(c_ - 1.75, 0)), 6 * max(abs(a) - (i ? 0.32 : 0.6), 0)); }
    for (let i = 0; i < 3; i++) e.push(v[i] * keep[0], v[3 + i] * keep[1]); if (from) { const d = unit(sub(h.p, from)), f = turn(h.q, rig.rest[s].hand[0]); e.push(2.2 * max(0.80 - dot(d, f), 0)); } return e; };
  let e = err(x), c = e.reduce((a, b) => a + b * b, 0), l = 0.05; for (let n = 0; n < 60; n++) {
    const J = []; for (let i = 0; i < N; i++) { const y = x.slice(); y[i] += 1e-4; const d = err(y); J.push(d.map((v, k) => (v - e[k]) / 1e-4)); } const A = Array.from({ length: N }, (_, i) => Array.from({ length: N + 1 }, (_, j) => (j < N ? J[i].reduce((a, v, k) => a + v * J[j][k], 0) : -J[i].reduce((a, v, k) => a + v * e[k], 0)))); let better = false;
    for (let m = 0; m < 6 && !better; m++) { const M = A.map((r, i) => r.map((v, j) => (i === j ? v * (1 + l) + 1e-6 : v))); for (let i = 0; i < N; i++) { const d = M[i][i]; for (let j = i; j <= N; j++) M[i][j] /= d; for (let r = 0; r < N; r++) if (r !== i && M[r][i]) { const f = M[r][i]; for (let j = i; j <= N; j++) M[r][j] -= f * M[i][j]; } } const y = x.map((v, i) => v + clamp(M[i][N], -0.4, 0.4)), d = err(y), g = d.reduce((a, b) => a + b * b, 0); if (g < c) { const small = c - g < 1e-6 * c; x.set(y); e = d; c = g; l = max(l * 0.3, 1e-4); better = true; if (small) n = 99; } else l *= 5; } if (!better) break;
  }
  const o = H(x), T = tips(rig, s, o); o.off = want.map((w, i) => (w ? Math.hypot(...sub(T[i], w)) : 0)); return { ...o, side: s, free: 0 };
}
/** Something between two hands */
const blend = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : { ...a, p: mix(a.p, b.p, k), q: slerp(a.q, b.q, k), pole: a.pole && b.pole ? mix(a.pole, b.pole, k) : a.pole, fan: mix(a.fan, b.fan, k), grip: a.grip.map((g, i) => mix(g, b.grip[i], k)) });

export class Player {
  constructor(joint, tail) {
    const r = (this.rig = new Rig(joint, tail)), I = (v) => turn(back(GUITAR[1]), sub(v, GUITAR[0])), D = (v) => turn(back(GUITAR[1]), v), lift = (v, h = 0.0035) => [v[0], v[1], v[2] + h];
    // left hand: under the neck, the fingers come up before it, the thumb is behind it
    const elbowL = I([-0.36, 0.12, 0.78]), qL = by(back(GUITAR[1]), r.hand('L', unit(add(add(mul(UP, 0.66), FACE, 0.72), NECK, 0.15)), unit(add(add(mul(FACE, -0.68), UP, 0.70), NECK, -0.25)))); this.left = {};
    const left = (on, x, up = 0.0035) => { const want = [[x - 0.004, 0.004, -0.031], ...[2, 3, 4, 5].map((f) => (on[f] ? lift(press(...on[f]), up) : null))]; return hold(r, 'L', { p: [x - 0.028, -0.092, -0.030], q: qL, want, from: elbowL, rest: [[0.1, 0.25, 0.3], [0.05, 0.75, 1.0], [0, 0.75, 1.05], [-0.05, 0.75, 1.05], [-0.12, 0.7, 0.95]] }); };
    for (const n in CHORDS) { const on = CHORDS[n].on, k = Object.values(on); this.left[n] = left(on, k.reduce((s, q) => s + press(...q)[0], 0) / k.length + 0.012); } this.left.rest = left({ 2: [3, 3], 3: [3, 4], 4: [3, 5] }, press(3, 4)[0] + 0.01, 0.006);
    // right hand: over the sound hole; one hand for each string of the thumb
    const elbowR = I([0.29, 0.20, 0.95]), qR = by(back(GUITAR[1]), r.hand('R', unit(add(add(mul(NECK, 0.62), UP, -0.70), FACE, -0.10)), unit(add(add(mul(FACE, -0.86), UP, -0.30), NECK, -0.30)))); this.right = {};
    for (const b of [4, 5, 6]) { const S = (s, x) => lift(string(s, x), 0.002); this.right[b] = hold(r, 'R', { p: [0.075, 0.085, 0.062], q: qR, from: elbowR, want: [S(b, 0.178), S(3, 0.148), S(2, 0.138), S(1, 0.128), null], rest: [[0.05, 0.15, 0.2], [0, 0.55, 0.75], [0, 0.6, 0.8], [0, 0.6, 0.8], [-0.1, 0.55, 0.7]] }); }
    this.loose = hold(r, 'R', { p: [0.10, 0.075, 0.066], q: qR, from: elbowR, want: [lift(string(5, 0.165), 0.008), lift(string(4, 0.158), 0.006), null, null, null], rest: [[0.1, 0.2, 0.25], [0, 0.5, 0.7], [0, 0.65, 0.8], [0, 0.75, 0.9], [-0.05, 0.8, 0.95]] });
    // right hand with a pen, from the point of the pen; the pen leans back over the hand
    const d = unit([0.30, -0.42, 0.86]); this.slant = carry([0, 0, 1], [1, 0, 0], d, [1, 0, 0]); const G = mul(d, 0.036), a = unit(cross(d, [0, 0, 1])), b = unit(cross(a, d)); this.pen = hold(r, 'R', { p: [0.055, -0.105, 0.045], q: r.hand('R', unit([-0.36, 0.90, -0.22]), unit([-0.62, -0.32, -0.72])), want: [add(add(G, a, -0.0085), b, -0.002), add(add(add(G, d, 0.004), b, 0.0085), a, 0.001), add(add(add(G, d, -0.008), a, 0.0075), b, -0.004), null, null], rest: [[0.1, 0.35, 0.3], [0, 0.6, 0.7], [0, 0.75, 0.9], [0, 0.95, 1.05], [0, 1.05, 1.1]] });
    // forefinger on a key
    this.key = hold(r, 'R', { p: [0.02, -0.165, 0.075], q: r.hand('R', unit([-0.12, 0.95, -0.28]), unit([-0.12, -0.28, -0.95])), want: [null, [0, 0, 0.006], null, null, null], rest: [[0, 0.3, 0.3], [0, 0.25, 0.4], [0, 0.6, 0.8], [0, 0.75, 0.9], [0, 0.8, 0.9]] });
    this.items = { guitar: null, pen: null }; this.P = stand(); const m = this.where(STUDIO.notes); this.turned = this.reach(m); this.pressed = this.reach(this.where(STUDIO.keys));
  }
  /** A spot of the room from the axis of the chair: right (west) and forward (to the window) when he looks straight to the window */
  where([x, y]) { return [STUDIO.chair[0] - x, STUDIO.chair[1] - y]; }
  /** How far the chair turns to the right so that a spot lies a little to the right before him */
  reach([x, y]) { return Math.atan2(x, y) - 0.12; }
  /** The guitar at a moment: it goes with his breath and leans with him. lean: how far he bends forward */
  guitar(b, lean) { const q = by(axis([1, 0, 0], -0.10 * lean), GUITAR[1]); return [add(GUITAR[0], [0, 0.004 * b + 0.035 * lean, 0.002 * b]), q]; }
  /** Hand kept with the guitar, in his own frame */
  onGuitar(h, G, pole) { return { ...h, p: add(G[0], turn(G[1], h.p)), q: by(G[1], h.q), pole }; }
  /** The left hand on the neck: chords, one after the other, with fingers that lift between them */
  neck(s) { const { beat, fade } = s, k = floor(beat / 4), f = (beat / 4 - k) * 4, L = SONG.length, a = this.left[SONG[((k % L) + L) % L]], b = this.left[SONG[(((k + 1) % L) + L) % L]], go = ease((f - 3.62) / 0.36); let h = blend(a, b, go); const up = bump((f - 3.5) / 0.55) * (a === b ? 0 : 1); if (up) h = { ...h, p: add(h.p, [0, -0.004, 0.006], up), grip: h.grip.map((g, i) => (i ? [g[0] - 0.10 * up, g[1] - 0.18 * up, g[2]] : g)) }; const sh = 0.0011 * sin(beat * 15) * ease(f - 1.6) * ease(3.4 - f); /* a note held long trembles a little */ h = { ...h, p: add(h.p, [sh, 0, 0]) }; return blend(this.left.rest, h, fade); }
  /** The right hand at the strings */
  strings(s) {
    const { beat, fade } = s, k = floor(beat / 4), L = SONG.length, bass = CHORDS[SONG[((k % L) + L) % L]].bass;
    const eighth = beat * 2, n = floor(eighth), b4 = ((n % 8) + 8) % 8, thumb = b4 < 4 ? bass : 4, next = b4 < 4 ? 4 : CHORDS[SONG[(((b4 === 7 ? k + 1 : k) % L) + L) % L]].bass, h0 = blend(this.right[thumb], this.right[next], b4 % 4 === 3 ? ease((eighth - n) * 1.4) : 0), grip = h0.grip.map((g) => [...g]);
    for (let j = 0; j < 2; j++) { const e = n + j, f = PICK[((e % 8) + 8) % 8], u = eighth - e, back_ = bump((u + 0.75) / 0.75), pull = u > -0.12 ? ease((u + 0.12) / 0.14) * (1 - ease((u - 0.10) / 0.75)) : 0, g = grip[f - 1], w = fade * (0.75 + 0.5 * hash(e * 1.9)); if (f === 1) { g[0] += w * (0.14 * pull - 0.10 * back_); g[1] += w * 0.10 * pull; } else { g[0] += w * (0.16 * pull - 0.15 * back_); g[1] += w * (0.32 * pull - 0.10 * back_); g[2] += w * 0.14 * pull; } }
    const pick = { ...h0, p: add(h0.p, [0.0015 * sin(beat * 1.3), 0.002 * sin(beat * PI / 2) * fade, 0.0015]), grip }; if (!s.strum) return pick;
    const x = beat % 1, slow = hash(floor(beat) * 3.1) > 0.45, w = cos(beat * 2 * PI), a = w * (x < 0.5 || slow ? 1 : 0.55) * fade, h = this.loose; return blend(pick, { ...h, p: add(h.p, [0, 0.012 + 0.034 * a, 0.004 + 0.004 * abs(sin(beat * 2 * PI))]), q: by(axis([0, 0, 1], 0.10 + 0.24 * a), h.q) }, s.strum);
  }
  /** Pose at t seconds; what he holds goes to `items` */
  pose(t) {
    const s = song(t), { n, u, l } = s, desk = n === 'press' ? ease((u - 0.6) / 1.5) * (1 - ease((u - 4.1) / 1.6)) : n === 'stop' ? ease((u - 0.7) / 1.4) : n === 'write' ? 1 - ease((u - l + 2.6) / 1.8) : 0, notes = n === 'stop' ? ease((u - 4.0) / 1.4) : n === 'write' ? 1 : 0, home = -0.16, yaw = home + (mix([this.pressed], [this.turned], notes)[0] - home) * desk;
    const breath = sin(t * 1.55 + 0.4 * sin(t * 0.31)), sway = s.fade * sin((s.beat * PI) / 4), nod = s.fade * cos(s.beat * PI), lean = desk * (0.55 + 0.45 * notes), P = stand(), r = this.rig, c = cos(yaw), q0 = sin(yaw), own = ([x, y], z) => { const [a, b] = this.where([x, y]); return [a * c - b * q0, a * q0 + b * c, z]; };
    P.hip = [0, -0.045, STUDIO.seat + 0.095]; P.hq = euler(-0.10 + 0.10 * lean, 0.012 * sway, 0); P.spine = [0.20 + 0.36 * lean + 0.010 * breath + 0.012 * nod, 0.035 * sway + 0.06 * lean, -0.05 - 0.05 * lean]; const G = this.guitar(breath, lean);
    // the feet stay where they are and follow the chair one after the other
    for (const [k, o, d] of [['l', -1, 0.0], ['r', 1, 0.25]]) { const go = clamp(desk * 1.35 - d), a = home + (this.pressed + (this.turned - this.pressed) * notes - home) * 0.8 * ease(go) - yaw, x = o > 0 ? 0.13 : -0.17, y = o > 0 ? 0.33 : 0.42, tap = o > 0 && !desk ? s.fade * max(-nod, 0) ** 2 * 0.10 : 0; P[k] = { p: [x * cos(a) + y * sin(a), y * cos(a) - x * sin(a), r.sole + 0.035 * bump(go) * (desk > 0 && desk < 1 ? 1 : 0) + 0.02 * bump(notes)], yaw: -a - o * 0.22, tilt: tap, pole: [o > 0 ? 0.0 : -0.35, 1, 0.5], toe: -tap }; }
    P.L = this.onGuitar(this.neck(s), G, [-0.55, -0.25, -0.85]);
    // right hand: strings, key, pen
    const play = this.onGuitar(this.strings(s), G, [0.72, 0.30, 0.62]), side = [0.8, -0.35, -0.5]; let R = play, pen = null, nib = null;
    if (desk > 0 || n === 'write') {
      const top = STUDIO.desk[4], K = own(STUDIO.keys, top + 0.016), hit = n === 'press' ? bump((u - 3.1) / 0.6) : n === 'stop' ? bump((u - 2.6) / 0.6) : 0, key = { ...this.key, p: add(add(K, this.key.p), [0, 0, 0.022 * (1 - hit)]), pole: side };
      if (n !== 'write') { const k = n === 'press' ? ease((u - 1.7) / 1.1) * (1 - ease((u - 4.0) / 1.2)) : ease((u - 1.3) / 1.1); R = blend(play, key, k); const o = bump(k); R = { ...R, p: add(R.p, [0.07 * o, 0.05 * o, 0.07 * o]) }; }
      const W = this.ink(n === 'write' ? u : -9), O = own([STUDIO.notes[0] + W[1], STUDIO.notes[1] + W[0]], top + 0.0095 + W[2]), hand = { ...this.pen, p: add(O, this.pen.p), pole: side };
      if (n === 'stop' && u > 3.3) { const k = ease((u - 3.4) / 1.5), o = bump(k); R = blend(key, hand, k); R = { ...R, p: add(R.p, [0, 0, 0.05 * o]) }; } else if (n === 'write') { const k = ease((u - l + 3.2) / 1.6), o = bump(k); R = blend(hand, play, k); R = { ...R, p: add(R.p, [0.07 * o, 0.05 * o, 0.07 * o]) }; }
      nib = O; pen = n === 'write' && u < l - 3.3 ? [O, this.slant] : null;
    }
    P.R = R; this.items.guitar = G; this.items.pen = pen; this.items.yaw = yaw;
    // where he looks: at the strings, out of the window, at the desk, nowhere
    const up = add(P.hip, turn(by(P.hq, euler(P.spine[0] * 0.8, P.spine[1] * 0.8, P.spine[2])), [0, 0.03, r.len.up])), fret_ = add(G[0], turn(G[1], [0.42, 0, 0])), out = [0.35, 3, 1.35], mic = own(STUDIO.mic, STUDIO.mic[2] + 0.02), slow = t * 0.13, far = ease((sin(slow * 2.1) + sin(slow * 3.7 + 1)) * 1.2 - 0.3);
    let to = mix(fret_, out, n === 'record' ? 0.10 + 0.65 * far : 0.2), shut = 0; if (n === 'record') { to = mix(to, mix(mic, out, 0.4 + 0.25 * s.strum), s.voice); shut = s.voice * ease(sin(t * 0.37) * 2 + s.strum * 2.5) * (0.75 + 0.2 * s.strum); } if (desk) { const screen = own(STUDIO.screen, STUDIO.screen[2]), think = n === 'write' ? this.muse(u) : 0, down = mix(own(STUDIO.keys, 0.77), screen, n === 'write' ? 0 : n === 'press' ? bump((u - 1.9) / 1.4) + ease((u - 3.4) / 0.5) : bump((u - 1.4) / 1.4)); to = mix(to, n === 'write' || notes > 0.5 ? mix(nib || down, own([2.0, -2.5], 1.5), think) : down, ease(desk * 1.3)); shut *= 1 - desk; }
    const d = unit(turn(back(by(P.hq, euler(...P.spine))), sub(to, up))), Y = clamp(Math.atan2(-d[0], d[1]), -1.3, 1.3), X = clamp(-Math.asin(clamp(d[2], -1, 1)), -0.5, 0.95), sing = s.voice * (n === 'write' ? 0 : 1); P.neck = [X * 0.72 + 0.03 * nod - (n === 'record' ? 0.16 * sing : 0) - 0.10 * sing * (0.3 + s.open) * (0.3 + 1.1 * s.strum), -0.05 * sway - 0.10 * sing * sin(t * 0.8), Y * 0.8]; P.eye = [clamp(Y * 0.2, -0.4, 0.4), clamp(X * 0.28, -0.3, 0.35)];
    const bl = (t * 0.31 + 0.35 * sin(t * 0.7)) % 1; P.lid = max(shut, clamp(X * 0.55, 0, 0.5), bl < 0.05 ? sin((bl / 0.05) * PI) : 0); P.jaw = s.open * 1.1; this.P = P; this.s = s; r.pose(P); return this;
  }
  /** Is he thinking about the next line (0 to 1), u seconds into the writing */
  muse(u) { const q = u % 17; return ease((q - 10) / 1.2) * (1 - ease((q - 15.4) / 1.2)); }
  /** Where the pen is on the page: along the line, up the page, how far lifted. It fills line after line and rests while he thinks */
  ink(u) { if (u < 0) return [0.03, -0.0, 0.02]; const q = u % 17, w = min(q, 10), row = min(floor(w / 5), 2), f = w / 5 - row, over = ease((f - 0.82) / 0.18), rest = ease((q - 10) / 0.6) * (1 - ease((q - 16.2) / 0.7)), up_ = over > 0 || q > 10, a = u * 21; return [0.016 + 0.115 * min(f / 0.82, 1) * (1 - over) + (up_ ? 0 : 0.0016 * cos(a)), 0.012 + 0.0128 * (floor(u / 17) * 2 + row + over) - (up_ ? 0 : 0.0028 * sin(a)), max(0.012 * bump(over), 0.012 * rest, up_ ? 0 : 0.0025 * max(sin(a * 0.31), 0) ** 6)]; }
}
