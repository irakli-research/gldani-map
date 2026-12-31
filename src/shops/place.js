// Finds a wall for every shop, pharmacy, cafe and bank on the map: the front goes where the place is mapped, on the nearest
// outer wall, between the stair doors. Nothing is invented: a front exists only where a place is known.
import { HUNG } from '../rows/index.js';
import { clamp, hash } from '../util.js';
import { BROAD, hall } from './brands.js';

/** Looks: how a front and its window are furnished */
export const LOOK = { grocery: 0, pharmacy: 1, clothes: 2, cafe: 3, beauty: 4, office: 5, goods: 6, bakery: 7 };
/** Category: look, usual width of the front in metres, usual hours */
export const TRADE = {
  grocery: [0, 7.4, 9, 23], market: [0, 9, 9, 20], alcohol: [0, 4.2, 10, 23], kiosk: [0, 2.8, 9, 22], tobacco: [0, 2.8, 10, 22], pharmacy: [1, 5.4, 9, 24], vet: [1, 4.2, 10, 20], optician: [1, 4.2, 10, 19], dentist: [5, 4.6, 10, 19], clinic: [5, 6.5, 9, 18],
  clothes: [2, 5.2, 10, 20], sport_shop: [2, 5, 10, 20], kids: [6, 4.8, 10, 20], restaurant: [3, 8, 11, 24], cafe: [3, 6, 9, 23], fast_food: [3, 4.4, 10, 24], bar: [3, 5.4, 12, 25], bakery: [7, 3.8, 8, 21], beauty: [4, 4.4, 10, 20], cosmetics: [4, 4.6, 10, 20],
  bank: [5, 7, 9.5, 18], loans: [5, 3.8, 10, 19], exchange: [5, 2.8, 9, 21], notary: [5, 3.4, 10, 18], post: [5, 6, 9, 17], telecom: [5, 4.6, 10, 19], office: [5, 4.4, 10, 18], print: [6, 3.4, 10, 19], electronics: [6, 4.8, 10, 19], home: [6, 6, 10, 19], household: [6, 5.2, 10, 20], auto: [6, 5.4, 9, 20], service: [6, 3.4, 10, 19], pet: [6, 4, 10, 20], books: [6, 4.2, 10, 20], flowers: [6, 3.4, 9, 21], shop: [6, 4.6, 10, 20], gambling: [5, 5, 10, 26],
};
const REACH = 9, MIN = 2.3, GAP = 0.22;
/** Places whose front is part of a building of its own; without this their neighbour would get a second one: the restaurant in the red house, the pharmacy in the block on Mirakishvili street */
const BUILT = new Set(['ch:aversi-2', 'ov:6c669c33-c95f-45eb-b25b-1d3d33f23a6e', 'n12445261480']);

/**
 * places: [{ id, cat, x, y, ... }]; model: buildings with their grid. Returns fronts:
 * { p, b, x, y (middle of the front on the wall), a (direction of the wall), w, z (floor), top (upper edge), rise (floor above the pavement), look, side, seed }
 */
export function placeShops(places, model, ground) {
  const walls = new Map(), out = [], around = (x, y) => new Set([-REACH, REACH].flatMap((i) => [-REACH, REACH].flatMap((j) => model.grid.near(x + i, y + j))));
  for (const p of places) {
    const T = TRADE[p.cat]; if (!T || BUILT.has(p.id) || p.pos_c === 'mall' || (p.level && Number(p.level) !== 0)) continue; let best = null;
    for (const b of around(p.x, p.y)) {
      if (b.model || HUNG[b.osm] || b.kind === 11 || b.kind === 12 || b.kind === 6) continue; const R = b.rings[0];
      for (let i = 0; i < R.length; i++) {
        const a = R[i], e = R[(i + 1) % R.length], dx = e[0] - a[0], dy = e[1] - a[1], L = Math.hypot(dx, dy); if (L < MIN + 0.4) continue; const t = clamp(((p.x - a[0]) * dx + (p.y - a[1]) * dy) / (L * L)), d = Math.hypot(p.x - a[0] - dx * t, p.y - a[1] - dy * t); if (d > REACH) continue;
        const nx = dy / L, ny = -dx / L, mx = a[0] + dx * t + nx * 1.6, my = a[1] + dy * t + ny * 1.6, shut = model.grid.at(mx, my) ? 14 : 0, c = d + shut + (L < 4 ? 2 : 0); if (!best || c < best.c) best = { c, b, i, L, u: t * L, a, dx: dx / L, dy: dy / L, shut };
      }
    }
    if (!best || best.shut) continue; const k = `${best.b.id}|${best.i}`; (walls.get(k) || walls.set(k, { ...best, l: [] }).get(k)).l.push({ p, T, u: best.u });
  }
  const lay = (w, stop) => {
    const { b } = w, out = [], free = []; stop.sort((a, c) => a[0] - c[0]); let u = 0.2; for (const [s, e] of [...stop, [w.L - 0.2, w.L]]) { if (s - u > MIN) free.push({ a: u, b: s, l: [] }); u = Math.max(u, e); } if (!free.length) return out;
    for (const s of w.l) free.reduce((q, f) => { const d = Math.max(f.a - s.u, s.u - f.b, 0); return !q || d < q.d ? { d, f } : q; }, null).f.l.push(s);
    for (const f of free) {
      const room = f.b - f.a; f.l.sort((x, y) => !!(y.p.ka || y.p.en) - !!(x.p.ka || x.p.en)); f.l.length = Math.min(f.l.length, Math.floor((room + GAP) / (MIN + GAP))); f.l.sort((x, y) => x.u - y.u || (x.p.id < y.p.id ? -1 : 1)); if (!f.l.length) continue;
      const want = f.l.reduce((q, s) => q + s.T[1], 0) + GAP * (f.l.length - 1), k = Math.min(1, (room - GAP * (f.l.length - 1)) / (want - GAP * (f.l.length - 1))); let W = f.l.map((s) => Math.max(s.T[1] * k, MIN)); const over = W.reduce((q, v) => q + v, 0) + GAP * (W.length - 1) - room; if (over > 1e-6) { const slack = W.reduce((q, v) => q + v - MIN, 0) || 1; W = W.map((v) => v - ((v - MIN) * over) / slack); }
      const c = f.l.map((s, i) => clamp(s.u, f.a + W[i] / 2, f.b - W[i] / 2)); for (let i = 1; i < c.length; i++) c[i] = Math.max(c[i], c[i - 1] + (W[i - 1] + W[i]) / 2 + GAP); c[c.length - 1] = Math.min(c.at(-1), f.b - W.at(-1) / 2); for (let i = c.length - 2; i >= 0; i--) c[i] = Math.min(c[i], c[i + 1] - (W[i] + W[i + 1]) / 2 - GAP);
      // a supermarket of a chain takes what is left free on both sides of it
      f.l.forEach((s, i) => { if (!hall(s.p) || W[i] >= BROAD) return; const lo = i ? c[i - 1] + W[i - 1] / 2 + GAP : f.a, hi = i + 1 < c.length ? c[i + 1] - W[i + 1] / 2 - GAP : f.b, w = Math.min(BROAD, hi - lo); if (w <= W[i]) return; c[i] = clamp(c[i], lo + w / 2, hi - w / 2); W[i] = w; });
      f.l.forEach((s, i) => {
        const x = w.a[0] + w.dx * c[i], y = w.a[1] + w.dy * c[i], nx = w.dy, ny = -w.dx, g = Math.max(...[-0.5, 0, 0.5].map((q) => ground(x + w.dx * W[i] * q + nx * 0.7, y + w.dy * W[i] * q + ny * 0.7))), up = b.floors > 1 ? b.zg + b.plinth + b.fh - 0.14 : b.zt - 0.12, top = Math.min(up, g + 5), z = Math.max(g + 0.05, top - 3.75), seed = hash(Math.round(s.p.x * 10) * 31 + Math.round(s.p.y * 10)); if (top - z < 2.25) return;
        out.push({ p: s.p, b, i: w.i, x, y, a: Math.atan2(w.dy, w.dx), u: c[i], w: W[i], z, top, rise: z - g, ground: g, look: s.T[0], open: s.T[2], close: s.T[3], seed });
      });
    }
    return out;
  };
  // a front keeps its place where the wall has room for it; only one that would cover the entrance of a stair moves aside
  for (const w of walls.values()) { const old = (w.b.doorT?.[w.i] || []).map((t) => [t - 1.35, t + 1.35]), gates = w.b.gateT?.[w.i] || [], l = lay(w, old); out.push(...(l.some((f) => gates.some((t) => Math.abs(f.u - t) < f.w / 2 + 1.3)) ? lay(w, [...old, ...gates.map((t) => [t - 1.6, t + 1.6])]) : l)); }
  return out;
}
/** Takes away the air conditioners, dishes and washing that would stick through a front */
export function clear(fronts, inst) { const by = new Map(); for (const f of fronts) (by.get(f.b.id) || by.set(f.b.id, []).get(f.b.id)).push(f); for (const k of ['ac', 'dish', 'cloth']) inst[k] = inst[k].filter((r) => !by.get(r.at(-1))?.some((f) => { const c = Math.cos(f.a), s = Math.sin(f.a), x = r[0] - f.x, y = r[1] - f.y; return Math.abs(x * c + y * s) < f.w / 2 + 0.6 && Math.abs(-x * s + y * c) < 1.8 && r[2] < f.top + 0.2; })); }
/** Whether a place is open: its own hours if they are known, else the usual ones of its trade */
export const isOpen = (f, h, known) => (known ? known.open : (h >= f.open && h < f.close) || h + 24 < f.close);
