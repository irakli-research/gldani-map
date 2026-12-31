// The way from the street to an entrance, along paths and yard lanes.
import { Walks, PAVE, SIDE } from '../crowd/walks.js';
import { loadWalks } from '../data.js';

let W = null;
/** The network of all ways on foot, fetched once */
export const walks = (meta) => (W ??= loadWalks().then((b) => new Walks(b, meta)));
/** x, y of the way from a pavement to the door, and its length in metres; null where the door is on no way */
export function doorway(w, [x, y], most = 600) {
  const s = w.near(x, y, 60); if (!s) return null; const D = new Map(), prev = new Map(), open = [], add = (n, d, from) => { if (d < (D.get(n) ?? Infinity)) { D.set(n, d); prev.set(n, from); open.push([d, n]); } }, street = (k) => k === PAVE || k === SIDE;
  if (street(s.w.k)) return { line: [[s.x, s.y], [x, y]], len: s.d }; const pts = (q, a, b) => { const L = []; for (let t = Math.min(a, b); t < Math.max(a, b); t += 3) { const p = q.at(t); L.push([p.x, p.y]); } const e = q.at(Math.max(a, b)); L.push([e.x, e.y]); return a > b ? L.reverse() : L; };
  add(s.w.a, s.s, { q: s.w, from: s.s, to: 0 }); add(s.w.b, s.w.len - s.s, { q: s.w, from: s.s, to: s.w.len }); while (open.length) {
    let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i; const [d, n] = open.splice(k, 1)[0]; if (d > D.get(n)) continue; if (d > most) return null; const N = w.nodes[n];
    if (N.ways.some((q) => street(q.k))) { const L = []; let at = n; for (;;) { const p = prev.get(at); L.unshift(pts(p.q, p.from, p.to)); if (p.n == null) break; at = p.n; } const line = [[x, y], ...L.flat()].reverse(); return { line, len: d + s.d }; }
    for (const q of N.ways) if (q.a !== q.b) { const f = q.a === n; add(f ? q.b : q.a, d + q.len, { q, from: f ? 0 : q.len, to: f ? q.len : 0, n }); }
  } return null;
}
