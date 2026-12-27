// What a bicycle cannot ride through, besides buildings and water: trunks, shrubs, posts, railings, garden walls, parked cars, and the cars and buses that pass by.
import { BARS, mine } from '../lane/place.js';

const C = 6;
export class Solids {
  /** st: streets with parked cars and posts; trees: { n, X, Y } as in world/trees.js */
  constructor(st, trees) {
    this.g = new Map(); this.moving = []; const { bin: B } = st, post = new Set(['lamp', 'bollard', 'gate', 'terminal', 'liftgate', 'tap', 'ball'].map((n) => st.furn.indexOf(n))), wide = new Set(['bin', 'dumpster', 'gym', 'swing'].map((n) => st.furn.indexOf(n)));
    for (let i = 0; i < trees.n; i++) { const k = trees.Y[i * 4 + 3], r = trees.Y[i * 4 + 1]; this.put([trees.X[i * 4], trees.X[i * 4 + 1], k === 5 || k === 6 ? Math.min(Math.max(r * 0.45, 0.25), 0.8) : 0.2]); }
    for (let i = 0; i < B.f_k.length; i++) { const k = B.f_k[i]; if (post.has(k) || wide.has(k)) this.put([st.f_xy[i * 2], st.f_xy[i * 2 + 1], post.has(k) ? 0.12 : 0.6]); }
    const line = (ax, ay, bx, by, w) => { const L = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax), n = Math.ceil(L / 4); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; this.put(car(ax + (bx - ax) * k, ay + (by - ay) * k, a, L / n, w)); } }, rail = st.furn.indexOf('rail');
    for (let i = 0; i < B.f_k.length; i++) if (B.f_k[i] === rail) { const x = st.f_xy[i * 2], y = st.f_xy[i * 2 + 1], a = st.f_a[i]; line(x, y, x + Math.cos(a) * 2, y + Math.sin(a) * 2, 0.06); }
    for (let i = 0, v = 0; i < B.w_k.length; v += B.w_n[i++]) { const p = Array.from({ length: B.w_n[i] }, (_, j) => [st.w_xy[(v + j) * 2], st.w_xy[(v + j) * 2 + 1]]); if (mine(...[0, 1].map((e) => p.reduce((s, q) => s + q[e], 0) / p.length))) continue; for (let j = 0; j + 1 < p.length; j++) line(...p[j], ...p[j + 1], 0.16); }
    for (const P of BARS) for (let j = 0; j + 1 < P.length; j++) line(...P[j], ...P[j + 1], 0.16);
    for (let i = 0; i < st.c_a.length; i++) this.put(car(st.c_xy[i * 2], st.c_xy[i * 2 + 1], st.c_a[i], 4.3, 1.75));
  }
  put(o) { const r = o[2] + (o.length > 3 ? 0 : 0.3), [x, y] = o; for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((y - r) / C); j <= Math.floor((y + r) / C); j++) { const k = i * 65536 + j; this.g.has(k) ? this.g.get(k).push(o) : this.g.set(k, [o]); } }
  /** Cars and buses near the bicycle now, [{ x, y, a, L, w }], and people on foot, [{ x, y }] */
  drive(list, x, y, people = []) { this.moving = list.filter((c) => c.x !== undefined && Math.abs(c.x - x) < 14 && Math.abs(c.y - y) < 14).map((c) => car(c.x, c.y, c.a, c.L, c.w)); for (const p of people) if (Math.abs(p.x - x) < 6 && Math.abs(p.y - y) < 6) this.moving.push([p.x, p.y, 0.1]); }
  /** The same for something that flies h metres over the ground: cars, walls and benches are low, trunks and posts are not */
  over(x, y, h) { const g = h < 3.4 ? this.g.get(Math.floor(x / C) * 65536 + Math.floor(y / C)) : null; if (g) for (const o of g) if ((h < 1.7 || (o.length < 4 && o[2] < 0.5)) && within(o, x, y)) return true; if (h < 2.6) for (const o of this.moving) if (within(o, x, y)) return true; return false; }
  at(x, y) { return (this.g.get(Math.floor(x / C) * 65536 + Math.floor(y / C)) || []).some((o) => within(o, x, y)) || this.moving.some((o) => within(o, x, y)); }
}
const car = (x, y, a, L, w) => [x, y, L / 2 + 0.4, Math.cos(a), Math.sin(a), L / 2, w / 2];
function within(o, x, y) { const dx = x - o[0], dy = y - o[1]; if (o.length < 4) return dx * dx + dy * dy < (o[2] + 0.28) ** 2; return Math.abs(dx * o[3] + dy * o[4]) < o[5] + 0.2 && Math.abs(dy * o[3] - dx * o[4]) < o[6] + 0.22; }
