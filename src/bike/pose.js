// How the person sits on the bicycle: hips on the saddle, hands round the grips, one finger over each brake, feet on the pedals.
import { Rig } from '../people/rig.js';
import { add, sub, by, axis, turn, euler, unit, cross } from '../people/math.js';
import { AXIS, BB, CRANK, GRIP } from './form.js';

const { sin, cos, min } = Math;
/** Turn of the front about the steering axis; right is positive */
export const steering = (a) => axis(AXIS.d, -a), steered = (q, p) => add(AXIS.p, turn(q, sub(p, AXIS.p)));
/** Where a pedal is: s -1 left, 1 right; a: angle of the right crank, 0 forward, growing as one rides on */
export const pedal = (s, a) => [s * 0.13, s * CRANK * cos(a), BB[2] - s * CRANK * sin(a)];

export class Rider {
  constructor(joint, tail) { this.rig = new Rig(joint, tail); this.ease = { brake: 0, ring: 0, shift: 0, stand: 0 }; }
  /** m: { steer, crank, push (0..1), brake (0..1), ring, shift, low (0 upright to 1 in a sprint) } */
  pose(m, dt) {
    const E = this.ease, to = (k, v, r) => (E[k] += (v - E[k]) * min(dt * r, 1)); to('brake', m.brake, 14); to('ring', m.ring, 22); to('shift', m.shift, 22); const low = m.low || 0, q = steering(m.steer), beat = sin(m.crank * 2), rock = cos(m.crank) * m.push * (0.012 + 0.02 * low), hip = [rock * 0.6, -0.235 + 0.04 * low, 1.05 + 0.004 * beat * m.push];
    const far = min(Math.abs(m.steer), 0.7); // the shoulders follow a bar that is turned far
    const P = { hip, hq: euler(0.09 + 0.10 * low, rock * 1.5, 0), spine: [0.09 + 0.12 * low + far * 0.36, -rock * 2, -m.steer * 0.55], neck: [-0.35, 0, 0], jaw: 0, lid: 0, eye: [0, 0] };
    for (const [n, s] of [['L', -1], ['R', 1]]) {
      const d = turn(q, unit([s * GRIP.d[0], GRIP.d[1], GRIP.d[2]])), g = steered(q, [s * GRIP.p[0], GRIP.p[1], GRIP.p[2]]), wave = E.brake * 0.05, ahead = unit(cross(s > 0 ? [0, 0, 1] : [0, 0, -1], d)); // along the back of the hand, square to the bar
      const tip = by(axis(unit(d), s * (-0.20 - wave)), [0, 0, 0, 1]), f = unit(turn(tip, ahead)), palm = turn(tip, [0, 0, -1]); const wrist = add(add(g, f, -0.083), palm, -0.030); const thumb = s > 0 ? 0.55 + 0.35 * E.shift : 0.55 + 0.4 * E.ring;
      P[n] = { p: add(wrist, d, -0.006), q: this.rig.hand(n, f, palm), pole: [s * 0.55, -0.35, -1], grip: [thumb, [-0.12 + 0.2 * E.brake, 0.22 + 0.3 * E.brake, 0.8 + 0.1 * E.brake], 0.86, 0.90, 0.94] };
      const a = pedal(s, m.crank), dip = 0.10 + 0.16 * sin(m.crank * s) * m.push, foot = [0, -0.105 * cos(dip) - 0.085 * sin(dip), 0.098 * cos(dip) - 0.03 * sin(dip)]; P[s < 0 ? 'l' : 'r'] = { p: add([s * 0.128, a[1], a[2]], foot), yaw: -s * 0.04, tilt: dip * 0.7, pole: [s * 0.10, 1, 0.35], toe: 0 };
    }
    return this.rig.pose(P);
  }
}
