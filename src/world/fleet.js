// Buses and minibuses on the move: instanced models, articulation, slope, lights and destination signs.
import * as THREE from 'three';
import { once, tier } from '../gfx/common.js';
import { kitMaterial, kitDepth } from './kit.js';
import { bellows } from './models.js';
import { BUS } from '../cars/form.js'; import { drawBus, drawVan } from '../cars/sheet.js'; import { Model } from '../cars/cars.js';

const CAP = 96, GIVE = 16, SHEET = { drawBus, drawVan };
/** Destination signs, one row for each route: on the left as it runs one way, on the right as it runs back */
export const ROWS = 48;
function signs(routes, small) {
  const H = small ? 32 : 64, W = H * 8, c = document.createElement('canvas'), at = new Map(); c.width = W * 2; c.height = H * ROWS; const g = c.getContext('2d'), F = '"Noto Sans Georgian", "FiraGO", system-ui, sans-serif'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textBaseline = 'middle';
  routes.slice(0, ROWS).forEach((r, i) => { at.set(r.ref, i); for (const k of [0, 1]) { g.save(); g.translate(k * W, i * H); g.scale(H / 64, H / 64); g.font = `700 52px ${F}`; g.textAlign = 'center'; g.fillText(r.ref, 66, 35, 108); g.textAlign = 'left'; const L = lines(r.dirs[Math.min(k, r.dirs.length - 1)]?.b || '', (s) => { g.font = `600 40px ${F}`; return g.measureText(s).width; }), px = L.length > 1 ? 28 : 40; g.font = `600 ${px}px ${F}`; L.forEach((s, j) => g.fillText(s, 138, L.length > 1 ? 18 + j * 30 : 34, 366)); g.restore(); } });
  const d = g.getImageData(0, 0, c.width, c.height).data, u = new Uint8Array(d.length / 4); for (let i = 0; i < u.length; i++) u[i] = d[i * 4]; const t = new THREE.DataTexture(u, c.width, c.height, THREE.RedFormat); t.unpackAlignment = 1; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; once(t); return { at, uniform: { value: t } };
}
/** One line if it fits, else two of about the same length */
const lines = (s, wide) => { const w = s.split(' '); if (wide(s) < 366 || w.length < 2) return [s]; let best = null; for (let i = 1; i < w.length; i++) { const q = [w.slice(0, i).join(' '), w.slice(i).join(' ')], k = Math.max(...q.map(wide)); if (!best || k < best[0]) best = [k, q]; } return best[1]; };

export class Fleet {
  constructor(e, d, routes, info) { // info: transport.json; routes: transit.list
    this.e = e; this.d = d; this.info = info; this.m = {}; this.models = {}; this.far = 280; this.close = [18, 34, 48][Math.min(e.level | 0, 2)];
    const s = signs(routes, !tier.fine); this.row = s.at; this.signs = s.uniform; this.ways = new Map(routes.map((r) => [r.ref, r.dirs])); this.sm = new Map(); this.drawn = []; this.mine = null;
  }
  /** Mesh for one level of detail: 0 the full model, 1 lighter, 2 far away. Each is made when it is first needed */
  mesh(n, l) {
    const id = n + l; if (this.m[id]) return this.m[id]; const e = this.e, A = new Float32Array(CAP * 4), B = new Float32Array(CAP * 4), E = new Float32Array(CAP * 4), D = BUS[n], M = D && (this.models[n] ??= new Model(e, D, SHEET[D.draw], { see: D.bus ? 0.5 : 0.6, lamps: D.bus ? 0.02 : 0.008, cover: 9, signs: this.signs })); if (!D && n !== 'bellows') return null;
    const g = M ? M.copies([e.level < 1 ? 2 : 3, 1, 0][l], null, A, B, E) : bellows().geo(null, A, B, E); g.instanceCount = 0; for (const a of ['iA', 'iB', 'iE']) g.attributes[a].usage = THREE.DynamicDrawUsage; return (this.m[id] = { A, B, E, g, n: 0, mesh: e.add(g, M ? M.mat(0) : kitMaterial(), { depth: M ? M.dep(0) : kitDepth(e), maps: [true, true, false], order: 2, cull: false, live: true, street: true }) });
  }
  model(ref, mini) { return mini ? 'transit' : this.info?.routes?.[ref]?.model || 'bmc12'; }
  length(m) { return this.info?.models?.[m]?.length || 12; }
  put(n, x, y, z, a, pitch, row, lights, brake, sel) { const D = Math.hypot(x - this.eye[0], y - this.eye[1], z - this.eye[2]), m = this.mesh(n, n === 'bellows' || D < this.close ? 0 : D < this.far ? 1 : 2); if (!m || m.n >= CAP) return; const i = m.n++ * 4; m.A.set([x, y, z, a], i); m.B.set([1, 1, 1, row], i); m.E.set([pitch, lights, brake, sel], i); }
  /** Positions are good to some ten metres, so vehicles in a queue can be reported inside each other. Then the one behind is drawn further back, by at most GIVE metres */
  spread(list) {
    const P = list.map((v) => { const L = this.length(this.model(v.ref, v.mini)), q = v.path && v.s != null ? v.path.at(v.s - L / 2) : { x: v.x - (Math.cos(v.a) * L) / 2, y: v.y - (Math.sin(v.a) * L) / 2, a: v.a }; return { ...q, L, id: v.id, back: 0 }; }), near = [];
    for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) { const p = P[i], q = P[j], dx = p.x - q.x, dy = p.y - q.y; if (Math.abs(dx) > 40 || Math.abs(dy) > 40 || Math.cos(p.a - q.a) < 0.8) continue; const c = Math.cos(q.a), s = Math.sin(q.a), u = dx * c + dy * s; if (Math.abs(dy * c - dx * s) < 2.4) near.push((Math.abs(u) > 0.5 ? u > 0 : p.id < q.id) ? [p, q, Math.abs(u)] : [q, p, Math.abs(u)]); }
    for (let k = 0; k < 4; k++) for (const [a, b, u] of near) { const need = (a.L + b.L) / 2 + 1.2 - (u - a.back + b.back); if (need > 0) b.back = Math.min(b.back + need, GIVE); } return P;
  }
  /** Moves without jumps: what a new report changes at once is made up for within a few seconds */
  ease(s, p, t) { const dt = (t - (s.et ?? t)) / 1000, k = Math.exp(-dt * 1.3), w = (a) => Math.atan2(Math.sin(a), Math.cos(a)); s.et = t; s.o ??= [0, 0, 0]; if (s.p && dt < 2) { const dx = s.p.x - p.x, dy = s.p.y - p.y, d = Math.hypot(dx, dy), da = w(s.p.a - p.a); if (d > 1 + dt * 18 && d < 60) { s.o[0] += dx; s.o[1] += dy; } if (Math.abs(da) > 0.2 + dt) s.o[2] = w(s.o[2] + da); } s.p = p; for (let i = 0; i < 3; i++) s.o[i] *= k; return s.o; }
  /** list: Transit.now(); sel: id of the chosen vehicle */
  update(list, t, sel, eye = [0, 0, 1e4]) {
    this.eye = eye; const mine = this.mine; /* the one somebody sits in (src/bus/ride.js): only its inside is drawn, and it says itself where it stands */ for (const n in this.m) this.m[n].n = 0; const g = this.d.ground, seen = new Set(), room = this.spread(list); this.drawn = [];
    list.forEach((v, i) => {
      const kind = this.model(v.ref, v.mini), L = this.length(kind), at = this.row.get(v.ref), row = at === undefined ? -1 : at + (this.ways.get(v.ref).indexOf(v.dir) > 0 ? 0.5 : 0); seen.add(v.id); if (mine?.id === v.id) { mine.back += (room[i].back - mine.back) * 0.04; if (mine.inside && mine.at.length) { const f = mine.at[0], r = mine.at.at(-1); this.drawn.push({ v, id: v.id, x: (f.x + r.x) / 2, y: (f.y + r.y) / 2, z: f.z - 0.02, a: f.a, L, kind }); return; } } if (mine?.inside && mine.hits(room[i].x, room[i].y, L)) { this.drawn.push({ v, id: v.id, x: room[i].x, y: room[i].y, z: v.z, a: room[i].a, L, kind }); return; } /* reported on the same spot, as at a terminus: it would stand in one's lap */ const pose = (b) => { const back = b + room[i].back, on = v.path && v.s != null, q = on ? v.path.at(v.s - back) : v, r = on ? Math.max(back - v.s, 0) : back; return { x: q.x - Math.cos(q.a) * r, y: q.y - Math.sin(q.a) * r, a: q.a }; };
      // the body lies between two points on the route, so it swings through corners instead of snapping round
      const chord = (f, r) => { const p = pose(f), q = pose(r); return Math.hypot(p.x - q.x, p.y - q.y) > 0.5 ? { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, a: Math.atan2(p.y - q.y, p.x - q.x) } : { ...p }; }, slope = (p, w) => Math.atan2(g(p.x + Math.cos(p.a) * w, p.y + Math.sin(p.a) * w) - g(p.x - Math.cos(p.a) * w, p.y - Math.sin(p.a) * w), 2 * w), side = v.bay ? 0 : -1.6, s = this.sm.get(v.id) || { s: v.s, t, sp: 0 }, dt = (t - s.t) / 1000; if (dt > 0.2) { const sp = v.s != null && s.s != null ? Math.abs(v.s - s.s) / dt : 3; s.br = sp < s.sp - 0.8 || sp < 0.4 ? 1 : 0; s.sp = sp; s.s = v.s; s.t = t; } this.sm.set(v.id, s); const [ox, oy, oa] = this.ease(s, pose(L / 2), t), mid = pose(L / 2), tc = Math.cos(oa), ts = Math.sin(oa);
      const lane = (q) => { const dx = q.x - mid.x, dy = q.y - mid.y, p = { x: mid.x + ox + dx * tc - dy * ts, y: mid.y + oy + dx * ts + dy * tc, a: q.a + oa }; return { ...p, x: p.x - Math.sin(p.a) * side, y: p.y + Math.cos(p.a) * side }; }, chosen = sel === v.id ? 0 : 1, main = (p, n, w) => { const q = lane(p), z = g(q.x, q.y); this.put(n, q.x, q.y, z + 0.02, q.a, slope(q, w), row, 1, s.br || 0, chosen); return { ...q, z }; };
      let c; if (kind === 'man18c') { const f = main(chord(2.8, 8), 'man18a', 3), r = main(chord(11.6, 16.6), 'man18b', 2.5), jx = f.x - Math.cos(f.a) * 5.2, jy = f.y - Math.sin(f.a) * 5.2, kx = r.x + Math.cos(r.a) * 4.0, ky = r.y + Math.sin(r.a) * 4.0; let da = r.a - f.a; da = Math.atan2(Math.sin(da), Math.cos(da)); this.put('bellows', (jx + kx) / 2, (jy + ky) / 2, g(jx, jy) + 0.02, f.a + da / 2, slope(f, 3), row, 0, 0, chosen); c = { ...f, x: (f.x + r.x) / 2, y: (f.y + r.y) / 2 }; } else c = main(chord(L * 0.22, L * 0.75), kind, L * 0.3);
      this.drawn.push({ v, id: v.id, x: c.x, y: c.y, z: c.z, a: c.a, L, kind });
    });
    for (const id of this.sm.keys()) if (!seen.has(id)) this.sm.delete(id); for (const n in this.m) { const m = this.m[n]; m.g.instanceCount = m.n; for (const a of ['iA', 'iB', 'iE']) m.g.attributes[a].needsUpdate = true; this.e.show(m.mesh, m.n > 0); } return this.drawn;
  }
}
