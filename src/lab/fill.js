// How quickly the waste containers fill: who brings rubbish to which of them, how much there is by this hour, and when the truck was there last. No measurements exist, so this is worked out from the people around, and what is assumed stands here.
import { hash } from '../util.js';

/** Kilograms a person throws away in a day: 258 kg a year (sources.json, waste_tbilisi). Assumed: a container takes 1.1 cubic metres, and a cubic metre of loose household rubbish weighs 120 kg */
export const PERSON = 258 / 365, HOLDS = 1.1 * 120;
/** Assumed: kilograms a shop or a kitchen adds in a day. Malls and supermarkets have containers of their own */
export const SHOP = { marketplace: 40, restaurant: 35, fast_food: 25, fast_food_restaurant: 25, casual_eatery: 25, cafe: 20, coffee_shop: 15, bar: 15, pub: 15, convenience: 15, greengrocer: 15, butcher: 10, pastry: 8, bakery: 8, confectionery: 8 };
/** Full from here, overfull above that */
export const FULL = 0.85, OVER = 1.05;
export const state = (v) => (v > OVER ? 2 : v >= FULL ? 1 : 0);
/** Assumed: how the rubbish of a day is spread over its hours, most of it in the morning and after work */
const DAY = [1, 0.5, 0.3, 0.2, 0.2, 0.5, 2, 5, 7, 6, 5, 4.5, 5, 5, 4.5, 4.5, 5, 6, 8, 9, 8.5, 6.5, 4, 2], SUM = DAY.reduce((a, v) => a + v, 0), RUN = DAY.reduce((a, v) => [...a, a.at(-1) + v / SUM], [0]);
/** Midnight in Tbilisi */
const dayStart = (ms) => Math.floor((ms + 144e5) / 864e5) * 864e5 - 144e5;
/** The share of a day's rubbish that is there by an hour, days counted on */
export const by = (ms) => { const d = dayStart(ms), h = (ms - d) / 36e5, i = Math.min(Math.floor(h), 23); return Math.round(d / 864e5) + RUN[i] + (RUN[i + 1] - RUN[i]) * (h - i); };
/** When the truck was there last before a moment. every: days between two visits. Assumed: trucks work from 6 in the morning until midnight, one microdistrict after the other */
export function visit(p, every, ms) { const at = (6 + p.turn * 18) * 36e5; let d = dayStart(ms); if (d + at > ms) d -= 864e5; while ((Math.round(d / 864e5) + p.phase) % every) d -= 864e5; return d + at; }
/** How full the containers of a place are, 1 = to the brim. o: {every, rate: kg a person and day}; by hand: when somebody pressed "emptied" */
export function level(p, o, ms) { let t = visit(p, o.every, ms); if (p.hand && p.hand <= ms && p.hand > t) t = p.hand; return ((p.people * o.rate + p.shops) * (by(ms) - by(t))) / (p.n * HOLDS); }
/** The moment at which it is full; null: not before the truck comes */
export function fullAt(p, o, ms) { const last = visit(p, o.every, ms), end = ms + o.every * 864e5; for (let t = ms; t < end; t += 9e5) { if (visit(p, o.every, t) > last) return null; if (level(p, o, t) >= 1) return t; } return null; }

const REACH = 75, MOST = 5, NEED = 1.15;
/** The places with containers. skips: those that stand on the map after street photographs and map data; the photographs show the avenues only, so more are assumed at the small streets, where people would otherwise walk further than REACH metres.
 * Each: {x, y, a: turn, n, bins: [[x, y, a]], people, shops, homes: Map block -> people, made: assumed} */
export function places({ bin: b }, list, skips, shops, taken) {
  const P = [], add = (q) => { P.push({ ...q, people: 0, shops: 0, homes: new Map() }); return P.at(-1); };
  for (const c of skips) { if (c[3] === 'c') continue; const g = P.find((p) => p.bins.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < 4)); if (g) g.bins.push(c); else add({ bins: [c], made: false }); }
  const doors = []; for (const h of list) { const n = h.info?.people; if (!n) continue; const G = h.info.gates?.length ? h.info.gates : [[h.cx, h.cy]]; for (const g of G) doors.push({ x: g[0], y: g[1], h, n: n / G.length, free: true }); }
  for (const p of P) { mid(p); let room = (p.n * HOLDS) / PERSON; for (const [d, D] of doors.filter((d) => d.free).map((d) => [d, Math.hypot(d.x - p.x, d.y - p.y)]).filter((q) => q[1] < REACH + 20).sort((q, r) => q[1] - r[1])) { void D; if (room <= 0) break; d.free = false; room -= d.n; } }
  // where more could stand: beside the small streets, clear of buildings and of what else is there
  const C = []; for (let i = 0, v = 0; i < b.r_n.length; v += b.r_n[i++]) { const k = b.r_class[i] & 15; if (k < 2 || k > 4) continue; let left = 7; for (let j = 1; j < b.r_n[i]; j++) { const at = (m) => [b.r_xy[(v + m) * 2] / 10, b.r_xy[(v + m) * 2 + 1] / 10], p = at(j - 1), q = at(j), L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1) continue; const u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; for (; left < L; left += 9) for (const s of [-1, 1]) { const off = b.r_w[i] / 20 + 0.95, x = p[0] + u[0] * left - u[1] * off * s, y = p[1] + u[1] * left + u[0] * off * s; C.push({ x, y, a: Math.atan2(u[1], u[0]) - Math.PI / 2, u, near: null }); } left -= L; } }
  const cell = new Map(), K = (x, y) => `${Math.floor(x / REACH)},${Math.floor(y / REACH)}`; for (const d of doors) (cell.get(K(d.x, d.y)) || cell.set(K(d.x, d.y), []).get(K(d.x, d.y))).push(d);
  for (const c of C) { c.near = []; let close = 1e9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const d of cell.get(K(c.x + i * REACH, c.y + j * REACH)) || []) { const D = Math.hypot(d.x - c.x, d.y - c.y); close = Math.min(close, D); if (D < REACH) c.near.push([d, D]); } if (close < 11) c.near = []; else c.near.sort((p, q) => p[1] - q[1]); }
  const clear = (c) => [-4, -2, 0, 2, 4].every((e) => [-1.1, 0, 1.1].every((f) => !taken(c.x + c.u[0] * e - c.u[1] * f, c.y + c.u[1] * e + c.u[0] * f))), top = (MOST * HOLDS) / PERSON / NEED; let left = C.filter((c) => c.near.length);
  const worth = (c) => { let s = 0; for (const [d, D] of c.near) if (d.free) { s += d.n * (1 - D / 200); if (s > top) break; } return s; };
  for (let k = 0; k < 400; k++) { let best = null, W = 60; for (const c of left) { if (c.w != null && c.w <= W) continue; const w = (c.w = worth(c)); if (w > W) { W = w; best = c; } } if (!best) break; left = left.filter((c) => c !== best); if (!clear(best) || P.some((p) => Math.hypot(p.x - best.x, p.y - best.y) < 38)) continue; let s = 0; for (const [d] of best.near) if (d.free && s < top) { d.free = false; s += d.n; } const n = Math.min(Math.max(Math.ceil((s * PERSON * NEED) / HOLDS), 2), MOST); mid(add({ made: true, bins: Array.from({ length: n }, (_, j) => { const e = (j - (n - 1) / 2) * 1.5; return [best.x + best.u[0] * e, best.y + best.u[1] * e, best.a + (hash(best.x + j) - 0.5) * 0.12]; }) })); }
  // everybody goes to the nearest place, a shop too
  const nearest = (x, y, far) => { let o = null; for (const p of P) { const D = Math.hypot(p.x - x, p.y - y); if (D < far) { far = D; o = p; } } return o; };
  for (const d of doors) { const p = nearest(d.x, d.y, 260); if (p) { p.people += d.n; p.homes.set(d.h, (p.homes.get(d.h) || 0) + d.n); } } for (const q of shops) { const kg = SHOP[q.sub] || 0, p = kg && nearest(q.x, q.y, 150); if (p) p.shops += kg; }
  return P.filter((p) => p.people + p.shops > 0).map((p, id) => { const md = [...p.homes].sort((q, r) => r[1] - q[1])[0]?.[0].md || 0; return { ...p, id, md, people: Math.round(p.people), turn: (md % 10) / 10 + hash(id) * 0.09, phase: Math.floor(hash(id * 7 + 3) * 60) }; });
}
function mid(p) { p.n = p.bins.length; p.x = p.bins.reduce((s, q) => s + q[0], 0) / p.n; p.y = p.bins.reduce((s, q) => s + q[1], 0) / p.n; p.a = p.bins[0][2]; return p; }
