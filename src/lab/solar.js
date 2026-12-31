// Solar modules on the flat roofs of the blocks: where they fit between the stair houses, and what they give in a year.
import { ROOFTOPS } from '../world/rooftops.js';
import { meets } from '../flat/measure.js';
import { path } from './sun.js';

/** A module: metres across and up, kilowatts. Rows stand so far apart, lean so many degrees and keep so far from the edge */
export const MOD = [1.13, 1.76], KW = 0.43, PITCH = 2.5, TILT = 15, EDGE = 1.4;
/** What a kilowatt gives in a year in Tbilisi without shade, kWh (BSW Solar, 2023: "1250+") ; tetri a kWh for shared meters of blocks from 1 July 2026; dollars a kilowatt for plants of about 100 kW */
export const YIELD = 1250, TARIFF = 20.041, PRICE = 600;
const pip = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const edge = (R, x, y) => { let m = 1e9; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [a, b] = R[j], ux = R[i][0] - a, uy = R[i][1] - b, k = Math.min(Math.max(((x - a) * ux + (y - b) * uy) / (ux * ux + uy * uy || 1), 0), 1); m = Math.min(m, Math.hypot(x - a - ux * k, y - b - uy * k)); } return m; };

export const suits = (b) => b.kind === 1 && b.floors >= 5 && !b.model && b.zr != null && b.info?.flats > 0;
/** What stands on a roof: middle, angle, half length and half width with room to walk round */
function blocked(b) {
  const T = ROOFTOPS.get(b.osm); if (!T) return (b.huts || []).map(([x, y]) => ({ x, y, a: b.ax, l: 3.4, w: 3.4 })); const c = Math.cos(T.a), s = Math.sin(T.a), at = (u, v) => [T.x + u * c - v * s, T.y + u * s + v * c];
  return [...T.huts.map(([u, v, l, w, , turn]) => { const [x, y] = at(u, v); return { x, y, a: T.a + turn, l: l / 2 + 0.8, w: w / 2 + 0.8 }; }), ...T.pipes.map(([u, v, d]) => { const [x, y] = at(u, v); return { x, y, a: T.a, l: d / 2 + 0.3, w: d / 2 + 0.3 }; })];
}
/** Modules of a roof, in rows that follow the walls and lean to the side nearest to the south. south: the angle of the south on the board */
export function lay(b, south) {
  const turn = Math.round((south - b.ax) / (Math.PI / 2)) * (Math.PI / 2) + b.ax, f = [Math.cos(turn), Math.sin(turn)], u = [-f[1], f[0]], R = b.rings[0], H = blocked(b), dep = MOD[1] * Math.cos((TILT * Math.PI) / 180), P = R.map(([x, y]) => [x * u[0] + y * u[1], x * f[0] + y * f[1]]), lo = [0, 1].map((i) => Math.min(...P.map((p) => p[i]))), hi = [0, 1].map((i) => Math.max(...P.map((p) => p[i]))), out = [];
  const free = (x, y) => pip(R, x, y) && !b.rings.slice(1).some((q) => pip(q, x, y) || edge(q, x, y) < EDGE) && edge(R, x, y) >= EDGE && !H.some((h) => { const c = Math.cos(h.a), s = Math.sin(h.a), dx = x - h.x, dy = y - h.y; return Math.abs(dx * c + dy * s) < h.l && Math.abs(dy * c - dx * s) < h.w; });
  const rows = Math.floor((hi[1] - lo[1] - 2 * EDGE - dep) / PITCH) + 1, first = (lo[1] + hi[1] - (rows - 1) * PITCH) / 2; for (let r = 0; r < rows; r++) for (let q = lo[0] + EDGE + MOD[0] / 2; q < hi[0] - EDGE; q += MOD[0]) { const v = first + r * PITCH, x = u[0] * q + f[0] * v, y = u[1] * q + f[1] * v; if ([[0, 0], [-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].every(([i, j]) => free(x + u[0] * MOD[0] * i + f[0] * dep * j, y + u[1] * MOD[0] * i + f[1] * dep * j))) out.push([x, y]); }
  return { at: out, f, u, dep };
}
/** The share of a year's direct sun that no other building keeps from a roof: three days, each hour by its height */
export function open(b, top, days, bearing) { let all = 0, got = 0; for (const d of days) for (const r of path(d, bearing).filter((_, i) => i % 2 === 0)) { const k = Math.sin(Math.atan(r.s)); all += k; if (meets(top, [b.cx, b.cy, b.zt + 1], r.a, r.s) === Infinity) got += k; } return all ? got / all : 1; }
/** kW, kWh a year and lari a year of a roof */
export const gives = (n, share) => { const kw = n * KW, kwh = kw * YIELD * (0.35 + 0.65 * share); return { kw, kwh, gel: (kwh * TARIFF) / 100 }; };
