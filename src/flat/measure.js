// What a window gets: hours of direct sun and how far one sees from it. Worked out from the heights of the ground and of the buildings, without trees and clouds.
// top(x, y): the height of whatever stands at a spot; P: the middle of the window, x, y, z; n: the angle its wall faces, counted from x towards y.
import { sunAt, sunTimes } from '../sky.js';

const D = Math.PI / 180, MIN = 6e4;
/** The light has to fall on the glass at more than this many degrees off its plane to come in; the sun has to stand at least so high */
export const GRAZE = 6, LOW = 1;
/** Metres after which the way of a ray is no longer followed, and the height over the window from which nothing in Gldani can stand in it */
const FAR = 2600, HIGH = 110;

/** Whether nothing stands in a ray that leaves the window: a its angle, s how much it rises on a metre. Returns the metres to what it meets, or Infinity */
export function meets(top, P, a, s, far = FAR) {
  const c = Math.cos(a), q = Math.sin(a); for (let r = 2.5, st = 1.5; r < far; r += st, st = Math.min(st * 1.03, 9)) { const z = P[2] + s * r; if (z > P[2] + HIGH) return Infinity; const t = top(P[0] + c * r, P[1] + q * r); if (t != null && t > z) return r; } return Infinity;
}
/** Direct sun on a day. bearing: how the board is turned. Returns { h: hours, spans: [[from, to]] in milliseconds, up: hours the sun is up } */
export function sunIn(top, P, n, date, bearing, step = 5) {
  const { rise, set } = sunTimes(date), spans = []; let m = 0, on = null; for (let t = Math.ceil(+rise / (step * MIN)) * step * MIN; t <= +set; t += step * MIN) {
    const s = sunAt(new Date(t)), a = Math.PI / 2 - (s.az - bearing) * D, face = Math.cos(a - n) * Math.cos(s.alt * D), lit = s.alt > LOW && face > Math.sin(GRAZE * D) && meets(top, P, a, Math.tan(s.alt * D)) === Infinity;
    if (lit) { m += step; if (on) on[1] = t + step * MIN; else spans.push((on = [t, t + step * MIN])); } else on = null;
  } return { h: m / 60, spans, up: (set - rise) / 36e5 };
}
/** What stands before a window, looked at level: for every step of the angle over `wide` degrees the metres to the first thing in the way. ahead: straight before it, open: the share of the view that is free for more than `free` metres */
export function lookOut(top, P, n, { wide = 120, step = 2, free = 300 } = {}) {
  const rays = []; for (let a = -wide / 2; a <= wide / 2 + 1e-6; a += step) rays.push(meets(top, P, n + a * D, 0)); const mid = rays.slice((rays.length >> 1) - 2, (rays.length >> 1) + 3).sort((a, b) => a - b); return { rays, ahead: mid[0], open: rays.filter((r) => r > free).length / rays.length };
}
/** The three days that tell most of a year: shortest, middle, longest */
export const days = (y) => [Date.UTC(y, 11, 21, 9), Date.UTC(y, 2, 20, 9), Date.UTC(y, 5, 21, 9)].map((t) => new Date(t));
