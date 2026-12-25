// Buses and minibuses on the move: instanced models, articulation, slope, lights and destination signs.
import * as THREE from 'three';
import { kitMaterial, kitDepth } from './kit.js';
import { VEHICLES, bellows } from './models.js';
import { signs } from './props.js';

const CAP = 96, TURN = 2.2;
export class Fleet {
  constructor(e, d, routes, info) { // info: transport.json; routes: transit.list
    this.e = e; this.d = d; this.info = info; const V = VEHICLES(); V.bellows = bellows(); this.m = {}; for (const [n, k] of Object.entries(V)) { const A = new Float32Array(CAP * 4), B = new Float32Array(CAP * 4), E = new Float32Array(CAP * 4), g = k.geo(null, A, B, E); g.instanceCount = 0; for (const a of ['iA', 'iB', 'iE']) g.attributes[a].usage = THREE.DynamicDrawUsage; this.m[n] = { A, B, E, g, n: 0, mesh: e.add(g, kitMaterial(), { depth: kitDepth(e), maps: [true, true, false], order: 2, cull: false }) }; }
    this.row = signs(routes.map((r) => ({ ref: r.ref, to: r.dirs.find((q) => q.b)?.b || r.dirs[0]?.b || '' }))); this.sm = new Map(); this.drawn = [];
  }
  model(ref, mini) { return mini ? 'transit' : this.info?.routes?.[ref]?.model || 'bmc12'; }
  length(m) { return this.info?.models?.[m]?.length || 12; }
  put(n, x, y, z, a, pitch, row, lights, brake, sel) { const m = this.m[n]; if (!m || m.n >= CAP) return; const i = m.n++ * 4; m.A.set([x, y, z, a], i); m.B.set([1, 1, 1, row], i); m.E.set([pitch, lights, brake, sel], i); }
  /** list: Transit.now(); sel: id of the chosen vehicle */
  update(list, t, sel) {
    for (const n in this.m) this.m[n].n = 0; const g = this.d.ground, seen = new Set(); this.drawn = [];
    for (const v of list) {
      const kind = this.model(v.ref, v.mini), L = this.length(kind), row = this.row.get(v.ref) ?? -1; seen.add(v.id); const pose = (back) => { if (v.path && v.s != null) return v.path.at(Math.max(v.s - back, 0)); return { x: v.x - Math.cos(v.a) * back, y: v.y - Math.sin(v.a) * back, a: v.a }; };
      // the body lies between two points on the route, so it swings through corners instead of snapping round
      const chord = (f, r) => { const p = pose(f), q = pose(r); return Math.hypot(p.x - q.x, p.y - q.y) > 0.5 ? { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, a: Math.atan2(p.y - q.y, p.x - q.x) } : { ...p }; }, slope = (p, w) => Math.atan2(g(p.x + Math.cos(p.a) * w, p.y + Math.sin(p.a) * w) - g(p.x - Math.cos(p.a) * w, p.y - Math.sin(p.a) * w), 2 * w), side = -1.6, s = this.sm.get(v.id) || { s: v.s, t, sp: 0 }, dt = (t - s.t) / 1000; if (dt > 0.2) { const sp = v.s != null && s.s != null ? Math.abs(v.s - s.s) / dt : 3; s.br = sp < s.sp - 0.8 || sp < 0.4 ? 1 : 0; s.sp = sp; s.s = v.s; s.t = t; } this.sm.set(v.id, s);
      const lane = (p) => ({ ...p, x: p.x - Math.sin(p.a) * side, y: p.y + Math.cos(p.a) * side }), chosen = sel === v.id ? 0 : 1, main = (p, n, w) => { const q = lane(p), z = g(q.x, q.y); this.put(n, q.x, q.y, z + 0.02, q.a, slope(q, w), row, 1, s.br || 0, chosen); return { ...q, z }; };
      let c; if (kind === 'man18c') { const f = main(chord(2.8, 8), 'man18a', 3), r = main(chord(11.6, 16.6), 'man18b', 2.5), jx = f.x - Math.cos(f.a) * 5.2, jy = f.y - Math.sin(f.a) * 5.2, kx = r.x + Math.cos(r.a) * 4.0, ky = r.y + Math.sin(r.a) * 4.0; let da = r.a - f.a; da = Math.atan2(Math.sin(da), Math.cos(da)); this.put('bellows', (jx + kx) / 2, (jy + ky) / 2, g(jx, jy) + 0.02, f.a + da / 2, slope(f, 3), row, 0, 0, chosen); c = { ...f, x: (f.x + r.x) / 2, y: (f.y + r.y) / 2 }; } else c = main(chord(L * 0.22, L * 0.75), kind, L * 0.3);
      this.drawn.push({ v, id: v.id, x: c.x, y: c.y, z: c.z, a: c.a, L, kind });
    }
    for (const id of this.sm.keys()) if (!seen.has(id)) this.sm.delete(id); for (const n in this.m) { const m = this.m[n]; m.g.instanceCount = m.n; for (const a of ['iA', 'iB', 'iE']) m.g.attributes[a].needsUpdate = true; this.e.show(m.mesh, m.n > 0); } void TURN; return this.drawn;
  }
}
