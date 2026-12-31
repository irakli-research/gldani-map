// What a new building takes from its neighbours: hours of direct sun on every storey of every wall around it, before and after. No trees, no clouds.
import { sunAt, sunTimes } from '../sky.js';
import { meets, GRAZE, LOW } from '../flat/measure.js';

const D = Math.PI / 180, MIN = 6e4;
/** Minutes between two looks at the sun; metres of wall that count as the side of one flat; hours of sun that every home should get on 20 March (EN 17037, lowest step) */
export const STEP = 20, SIDE = 6.5, LEAST = 1.5;

/** The way of the sun on a day: a its angle on the board, s how much its ray rises on a metre, c the cosine of its height */
export function path(date, bearing) { const { rise, set } = sunTimes(date), L = []; for (let t = +rise + (STEP * MIN) / 2; t < +set; t += STEP * MIN) { const s = sunAt(new Date(t)); if (s.alt > LOW) L.push({ a: Math.PI / 2 - (s.az - bearing) * D, s: Math.tan(s.alt * D), c: Math.cos(s.alt * D), t }); } return L; }
/** Places on the walls of the blocks near a spot, one for each side of a flat */
export function sides(list, x, y, far) {
  const S = []; for (const b of list) {
    if (!(b.home ?? (b.kind === 1 || b.kind === 2)) || b.model || Math.hypot(b.cx - x, b.cy - y) > far + Math.sqrt(Math.abs(b.area))) continue; const R = b.rings[0], F = Math.max(b.floors, 1), base = b.zg + (b.plinth || 0);
    R.forEach((p, i) => { const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < (b.kind === 1 ? 5 : 3.5)) return; const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, n = Math.max(1, Math.round(L / SIDE)), w = L / n; for (let k = 0; k < n; k++) for (let f = 0; f < F; f++) { const t = (k + 0.5) * w; S.push({ b, x: p[0] + ux * t + uy * 0.6, y: p[1] + uy * t - ux * 0.6, z: base + (f + 0.55) * b.fh, n: Math.atan2(-ux, uy), w, f, was: 0, lost: 0 }); } });
  } return S;
}
/** How far along a ray a standing box is met, and where it is left; null if the ray passes it. B: x, y, a, l, w */
export function through(B, x, y, a) {
  const c = Math.cos(B.a), s = Math.sin(B.a), dx = x - B.x, dy = y - B.y, o = [dx * c + dy * s, dy * c - dx * s], d = [Math.cos(a - B.a), Math.sin(a - B.a)], h = [B.l / 2, B.w / 2]; let t0 = 0, t1 = Infinity;
  for (const i of [0, 1]) { if (Math.abs(d[i]) < 1e-9) { if (Math.abs(o[i]) > h[i]) return null; continue; } const p = (-h[i] - o[i]) / d[i], q = (h[i] - o[i]) / d[i]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } return t0 < t1 ? [t0, t1] : null;
}
/** Works out was and lost, in hours, for every side. B: the new building with its top z1. Only sides that lose something get their hours of before */
export function shade(S, B, sun, top) {
  const g = Math.sin(GRAZE * D), h = STEP / 60; for (const q of S) {
    q.was = q.lost = 0; for (const r of sun) { if (Math.cos(r.a - q.n) * r.c <= g) continue; const t = through(B, q.x, q.y, r.a); if (t && q.z + r.s * t[0] < B.z1 && meets(top, [q.x, q.y, q.z], r.a, r.s) === Infinity) q.lost += h; }
    if (q.lost) for (const r of sun) if (Math.cos(r.a - q.n) * r.c > g && meets(top, [q.x, q.y, q.z], r.a, r.s) === Infinity) q.was += h;
  } return S;
}
/** What it comes to: sides that lose half an hour or more, those that fall under the least, the most that one loses, and the blocks with their count */
export function sum(S) {
  const by = new Map(), o = { hit: 0, under: 0, most: 0 }; for (const q of S) { if (q.lost < 0.5) continue; o.hit++; o.most = Math.max(o.most, q.lost); const e = by.get(q.b) || by.set(q.b, { b: q.b, hit: 0, under: 0, most: 0 }).get(q.b); e.hit++; e.most = Math.max(e.most, q.lost); if (falls(q)) { o.under++; e.under++; } }
  o.blocks = [...by.values()].sort((a, b) => b.under - a.under || b.hit - a.hit); return o;
}
/** Whether a side had enough sun and has not any more */
export const falls = (q) => q.was >= LEAST - 1e-6 && q.was - q.lost < LEAST - 1e-6;
/** Who would live there: flats and people by the rates of the growth forecast (rates of forecast.json) */
export const dwellers = (B, F, rates) => { const m2 = B.l * B.w * F; return { m2, flats: Math.round(m2 / rates.gross), people: Math.round(m2 / rates.head) }; };
