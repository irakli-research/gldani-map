// Arms that hold something: the hand slides round what it holds and the elbow swings until the wrist lies as easily as it can.
import { add, sub, mul, dot, cross, unit, axis, by, back, turn, carry, about } from './math.js';
import { at, between } from './rig.js';

/** Turns that are tried: of the hand round the handle, of the elbow round the line from shoulder to hand (radians) */
const ROLL = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1], SPAN = 1.8, SWING = [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2], STILL = [0], SHARP = 0.12, SLANT = 0.7;
const cost = new Float64Array(ROLL.length * SWING.length), sq = (x) => x * x, over = (x, a, b) => (x < a ? a - x : x > b ? x - b : 0);

/** Pose P in the person's own frame, with the hands that hold something laid as wrists and elbows like it. A hand may carry `rod`: a line { at, d } that it can go round, span: how far, item: what turns with it; or `two`: it is on its way from one hold to another, [from, to, how far] */
export function hands(g, P) {
  g.rig.pose(P); for (const s of 'LR') { const H = P[s]; if (H.two) { const [a, b, k] = H.two; P[s] = k <= 0 ? lay(g, P, s, { ...a }) : k >= 1 ? lay(g, P, s, { ...b }) : between(lay(g, P, s, { ...a }), lay(g, P, s, { ...b }), k); } else if (H.rod || !(H.free > 0.99)) lay(g, P, s, H); } return P;
}

function lay(g, P, s, H) {
  const r = g.rig, L = r.len, rod = H.rod; delete H.rod;
  const k = s === 'R' ? 1 : -1, R = r.rest[s], A = r.P[at['arm' + s]], C = r.Q[at.spine01], c0 = r.P[at.spine01], n = unit(R.fore), up = turn(C, [0, 0, 1]), side = turn(C, [k, 0, 0]), f0 = turn(H.q, R.hand[0]), p0 = turn(H.q, R.hand[1]), w0 = cross(f0, p0), rolls = rod ? ROLL : STILL, span = rod?.span ?? SPAN;
  const spot = (a) => (rod && a ? add(rod.at, turn(axis(rod.d, a), sub(H.p, rod.at))) : H.p), bow = (p, b) => { const u = unit(sub(p, A)); return turn(axis(u, b), sub(H.pole, mul(u, dot(H.pole, u)))); };
  let low = 1e9, i = 0; for (const o of rolls) {
    const a = o * span;
    const q = rod && a ? axis(rod.d, a) : null, p = spot(a), f = q ? turn(q, f0) : f0, m = q ? turn(q, p0) : p0, w = q ? turn(q, w0) : w0, Q = q ? by(q, H.q) : H.q;
    for (const b of SWING) {
      const [e, h, o] = r.reach(A, L.arm, L.fore, p, bow(p, b)), v = unit(sub(h, e)), bend = Math.atan2(dot(v, m), dot(v, f)), dev = Math.asin(Math.min(Math.max(dot(v, w), -1), 1)), tw = -k * about(by(back(carry(R.fore, R.arm[1], v, o)), Q), n), y = sub(e, c0), out = dot(y, side), hi = dot(sub(e, A), up) / L.arm;
      const c = sq(bend / 0.95) + sq((rod ? dev - SLANT * Math.tanh(dev / 0.7) : dev) / 0.5) + 6 * sq(over(tw, -1.3, 0.9)) + 0.45 * (1 + hi) + 5 * sq(Math.max(hi + 0.2, 0)) + 15 * sq(Math.max(0.19 - out, 0) / 0.19) + 0.55 * sq(b / 0.8) + 0.22 * sq(a / 0.9); cost[i++] = c; if (c < low) low = c;
    }
  }
  let W = 0, U = 0, V = 0; i = 0; for (const a of rolls) for (const b of SWING) { const w = Math.exp((low - cost[i++]) / SHARP); W += w; U += w * a * span; V += w * b; } U /= W; V /= W;
  const p = spot(U); if (rod) { const q = axis(rod.d, U); H.q = by(q, H.q); H.p = p; if (rod.item && P.items?.[rod.item]) { const t = P.items[rod.item]; t[1] = by(q, t[1]); } }
  H.pole = bow(p, V);
  // a handle may lie across the palm at a slant: that spares the wrist
  if (rod) { const [e, h] = r.reach(A, L.arm, L.fore, H.p, H.pole), v = unit(sub(h, e)), f = turn(H.q, R.hand[0]), m = turn(H.q, R.hand[1]), q = axis(m, -SLANT * Math.tanh(Math.asin(dot(v, cross(f, m))) / 0.7)); H.q = by(q, H.q); H.p = add(rod.grip ?? rod.at, turn(q, sub(H.p, rod.grip ?? rod.at))); }
  return H;
}
