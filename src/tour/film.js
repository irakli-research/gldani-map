// The film behind the tour: which line is heard, what year it is and where the camera stands at every moment of a chapter.
// Everything is a function of the time in the chapter, so the tour can be stopped, continued and leafed through at will.
import { clamp, lerp } from '../util.js';

/** Seconds of flight before a chapter's first word, after its last one, and by how much the camera is ahead of the words */
export const LEAD = 3.4, TAIL = 1.5, AHEAD = 0.5;
/** Seconds in which the years run up to the present when a beat says 'now' */
const RUSH = 3.4;
export const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180, long = Math.log;

/** When each line would be read if nobody had recorded it: about as fast as a calm reader. words: {beat: [line, …]} as they are read out */
export function guess(words) { let t = 0.25; return Object.fromEntries(Object.entries(words).map(([b, L]) => [b, L.map((s, i) => { const a = t, z = a + 0.5 + s.length / 14.5; t = z + (i < L.length - 1 ? 0.42 : 0.75); return [a, z]; })])); }

/** Puts the times of the lines and the scenes of a chapter together. now: the present year. times: {beat: [[from, to], …]} */
export function cut(scenes, times, now) {
  const beats = Object.keys(times).map((id) => ({ id, scene: scenes[id], lines: times[id], t0: times[id][0][0], t1: times[id].at(-1)[1] })); beats.forEach((b, i) => { b.from = i ? Math.max(b.t0 - AHEAD, beats[i - 1].t1 + 0.1) : -LEAD; b.to = i < beats.length - 1 ? Math.max(beats[i + 1].t0 - AHEAD, b.t1 + 0.1) : b.t1 + TAIL; });
  return { beats, end: beats.at(-1).to, years: years(beats, 'y', now), shore: years(beats, 'shore', now) };
}
/** [[time, year], …]. A beat names the year at its start and at the end of each of its lines, or 'now' */
function years(beats, key, now) {
  const K = []; for (const b of beats) { const y = b.scene[key]; if (!y) continue; if (y === 'now') { if (K.length && K.at(-1)[1] !== now) K.push([Math.max(b.from, K.at(-1)[0]), K.at(-1)[1]]); K.push([(K.length ? b.from : 0) + (K.length ? RUSH : 0), now]); continue; }
    const at = b.from < 0 ? 0 : b.from + 1.2; if (K.length) K.push([Math.max(b.from, K.at(-1)[0]), K.at(-1)[1]]); K.push([at, y[0]]); for (let i = 1; i < y.length; i++) { const l = b.lines[Math.min(i, b.lines.length) - 1]; K.push([Math.max(lerp(l[0], l[1], 0.92), K.at(-1)[0] + 0.1), y[i] === 'now' ? now : y[i]]); } } return K;
}
/** The year at a moment; before the first key it runs there from the year in which the chapter was entered */
export function yearAt(K, t, was) { if (!K.length) return null; if (t <= K[0][0]) return was == null ? K[0][1] : lerp(was, K[0][1], clamp((t + LEAD) / (K[0][0] + LEAD || 1))); for (let i = 1; i < K.length; i++) if (t < K[i][0]) return lerp(K[i - 1][1], K[i][1], (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0] || 1)); return K.at(-1)[1]; }
/** Number of the beat at a moment, and of its line; a line stays until the next one comes */
export const beatAt = (B, t) => { let i = 0; while (i < B.length - 1 && t >= B[i].to) i++; return i; };
export const lineAt = (b, t) => { if (t < b.t0 - 0.15) return -1; let i = 0; while (i < b.lines.length - 1 && t >= b.lines[i + 1][0] - 0.15) i++; return t > b.t1 + 1.1 ? -1 : i; };

/** The distance from which a piece of ground w metres wide and h metres deep fills the free part of the picture. aspect: its width by its height, share: how much of the picture's height it has. A narrow screen comes nearer than would hold all of it */
export function reach({ w, h, el }, aspect, share = 0.66) { const K = 0.689, up = (h * Math.sin((el * Math.PI) / 180)) / (K * share), wide = w / (K * aspect); return clamp(Math.min(Math.max(up, wide), Math.max(up, w / (K * 1.3)) * 1.75), 60, 4300); }

/** Where a beat's camera stands at a moment: round its spot, slowly turning. o is written to and given back */
export function pose(P, t, o) { const s = t - P.t; o.x = P.x; o.y = P.y; o.z = P.z; o.el = P.el; o.az = P.az + P.turn * s; o.dist = P.dist * Math.exp(-P.near * s); return o; }
/** From a to b, k of the way. Angles take the short way round; over a long way the camera rises first. Written to o, which may be a or b */
export function between(a, b, k, o) {
  const q = ease(clamp(k)), far = Math.hypot(b.x - a.x, b.y - a.y), hop = Math.max(0, far * 0.62 - Math.max(a.dist, b.dist)) * Math.sin(Math.PI * q), az = a.az + wrap(b.az - a.az) * q, d = Math.exp(lerp(long(a.dist), long(b.dist), q)) + hop, x = lerp(a.x, b.x, q), y = lerp(a.y, b.y, q), z = lerp(a.z, b.z, q), el = lerp(a.el, b.el, q);
  o.x = x; o.y = y; o.z = z; o.dist = d; o.az = az; o.el = el; return o;
}
/** Seconds that a flight from a to b takes */
export const flight = (a, b) => clamp(1.9 + Math.hypot(b.x - a.x, b.y - a.y) / 420 + Math.abs(long(b.dist / a.dist)) * 0.9 + Math.abs(wrap(b.az - a.az)) / 90, 2, 4.8);
