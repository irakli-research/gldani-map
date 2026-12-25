// Buses and minibuses on the move: instanced models, articulation, slope, lights and destination signs.
import * as THREE from 'three';
import { kitMaterial, kitDepth } from './kit.js';
import { bellows } from './models.js';
import { BUS } from '../cars/form.js'; import { drawBus, drawVan } from '../cars/sheet.js'; import { Model } from '../cars/cars.js';

const CAP = 96, SHEET = { drawBus, drawVan };
/** Destination signs, one row for each route: on the left as it runs one way, on the right as it runs back */
export const ROWS = 48;
function signs(routes, small) {
  const H = small ? 32 : 64, W = H * 8, c = document.createElement('canvas'), at = new Map(); c.width = W * 2; c.height = H * ROWS; const g = c.getContext('2d'), F = '"Noto Sans Georgian", "FiraGO", system-ui, sans-serif'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textBaseline = 'middle';
  routes.slice(0, ROWS).forEach((r, i) => { at.set(r.ref, i); for (const k of [0, 1]) { g.save(); g.translate(k * W, i * H); g.scale(H / 64, H / 64); g.font = `700 52px ${F}`; g.textAlign = 'center'; g.fillText(r.ref, 66, 35, 108); g.textAlign = 'left'; const L = lines(r.dirs[Math.min(k, r.dirs.length - 1)]?.b || '', (s) => { g.font = `600 40px ${F}`; return g.measureText(s).width; }), px = L.length > 1 ? 28 : 40; g.font = `600 ${px}px ${F}`; L.forEach((s, j) => g.fillText(s, 138, L.length > 1 ? 18 + j * 30 : 34, 366)); g.restore(); } });
  const d = g.getImageData(0, 0, c.width, c.height).data, u = new Uint8Array(d.length / 4); for (let i = 0; i < u.length; i++) u[i] = d[i * 4]; const t = new THREE.DataTexture(u, c.width, c.height, THREE.RedFormat); t.unpackAlignment = 1; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return { at, uniform: { value: t } };
}
/** One line if it fits, else two of about the same length */
const lines = (s, wide) => { const w = s.split(' '); if (wide(s) < 366 || w.length < 2) return [s]; let best = null; for (let i = 1; i < w.length; i++) { const q = [w.slice(0, i).join(' '), w.slice(i).join(' ')], k = Math.max(...q.map(wide)); if (!best || k < best[0]) best = [k, q]; } return best[1]; };

export class Fleet {
  constructor(e, d, routes, info) { // info: transport.json; routes: transit.list
    this.e = e; this.d = d; this.info = info; this.m = {}; this.models = {}; this.far = 280; this.close = [18, 34, 48][Math.min(e.level | 0, 2)];
    const s = signs(routes, e.level < 1); this.row = s.at; this.signs = s.uniform; this.ways = new Map(routes.map((r) => [r.ref, r.dirs])); this.sm = new Map(); this.drawn = [];
  }
  /** Mesh for one level of detail: 0 the full model, 1 lighter, 2 far away. Each is made when it is first needed */
  mesh(n, l) {
    const id = n + l; if (this.m[id]) return this.m[id]; const e = this.e, A = new Float32Array(CAP * 4), B = new Float32Array(CAP * 4), E = new Float32Array(CAP * 4), D = BUS[n], M = D && (this.models[n] ??= new Model(e, D, SHEET[D.draw], { see: D.bus ? 0.5 : 0.6, lamps: D.bus ? 0.02 : 0.008, cover: 9, signs: this.signs })); if (!D && n !== 'bellows') return null;
    const g = M ? M.copies([e.level < 1 ? 2 : 3, 1, 0][l], null, A, B, E) : bellows().geo(null, A, B, E); g.instanceCount = 0; for (const a of ['iA', 'iB', 'iE']) g.attributes[a].usage = THREE.DynamicDrawUsage; return (this.m[id] = { A, B, E, g, n: 0, mesh: e.add(g, M ? M.mat(0) : kitMaterial(), { depth: M ? M.dep(0) : kitDepth(e), maps: [true, true, false], order: 2, cull: false }) });
  }
  model(ref, mini) { return mini ? 'transit' : this.info?.routes?.[ref]?.model || 'bmc12'; }
  length(m) { return this.info?.models?.[m]?.length || 12; }
  put(n, x, y, z, a, pitch, row, lights, brake, sel) { const D = Math.hypot(x - this.eye[0], y - this.eye[1], z - this.eye[2]), m = this.mesh(n, n === 'bellows' || D < this.close ? 0 : D < this.far ? 1 : 2); if (!m || m.n >= CAP) return; const i = m.n++ * 4; m.A.set([x, y, z, a], i); m.B.set([1, 1, 1, row], i); m.E.set([pitch, lights, brake, sel], i); }
  /** list: Transit.now(); sel: id of the chosen vehicle */
  update(list, t, sel, eye = [0, 0, 1e4]) {
    this.eye = eye; for (const n in this.m) this.m[n].n = 0; const g = this.d.ground, seen = new Set(); this.drawn = [];
    for (const v of list) {
      const kind = this.model(v.ref, v.mini), L = this.length(kind), at = this.row.get(v.ref), row = at === undefined ? -1 : at + (this.ways.get(v.ref).indexOf(v.dir) > 0 ? 0.5 : 0); seen.add(v.id); const pose = (back) => { if (v.path && v.s != null) return v.path.at(Math.max(v.s - back, 0)); return { x: v.x - Math.cos(v.a) * back, y: v.y - Math.sin(v.a) * back, a: v.a }; };
      // the body lies between two points on the route, so it swings through corners instead of snapping round
      const chord = (f, r) => { const p = pose(f), q = pose(r); return Math.hypot(p.x - q.x, p.y - q.y) > 0.5 ? { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, a: Math.atan2(p.y - q.y, p.x - q.x) } : { ...p }; }, slope = (p, w) => Math.atan2(g(p.x + Math.cos(p.a) * w, p.y + Math.sin(p.a) * w) - g(p.x - Math.cos(p.a) * w, p.y - Math.sin(p.a) * w), 2 * w), side = -1.6, s = this.sm.get(v.id) || { s: v.s, t, sp: 0 }, dt = (t - s.t) / 1000; if (dt > 0.2) { const sp = v.s != null && s.s != null ? Math.abs(v.s - s.s) / dt : 3; s.br = sp < s.sp - 0.8 || sp < 0.4 ? 1 : 0; s.sp = sp; s.s = v.s; s.t = t; } this.sm.set(v.id, s);
      const lane = (p) => ({ ...p, x: p.x - Math.sin(p.a) * side, y: p.y + Math.cos(p.a) * side }), chosen = sel === v.id ? 0 : 1, main = (p, n, w) => { const q = lane(p), z = g(q.x, q.y); this.put(n, q.x, q.y, z + 0.02, q.a, slope(q, w), row, 1, s.br || 0, chosen); return { ...q, z }; };
      let c; if (kind === 'man18c') { const f = main(chord(2.8, 8), 'man18a', 3), r = main(chord(11.6, 16.6), 'man18b', 2.5), jx = f.x - Math.cos(f.a) * 5.2, jy = f.y - Math.sin(f.a) * 5.2, kx = r.x + Math.cos(r.a) * 4.0, ky = r.y + Math.sin(r.a) * 4.0; let da = r.a - f.a; da = Math.atan2(Math.sin(da), Math.cos(da)); this.put('bellows', (jx + kx) / 2, (jy + ky) / 2, g(jx, jy) + 0.02, f.a + da / 2, slope(f, 3), row, 0, 0, chosen); c = { ...f, x: (f.x + r.x) / 2, y: (f.y + r.y) / 2 }; } else c = main(chord(L * 0.22, L * 0.75), kind, L * 0.3);
      this.drawn.push({ v, id: v.id, x: c.x, y: c.y, z: c.z, a: c.a, L, kind });
    }
    for (const id of this.sm.keys()) if (!seen.has(id)) this.sm.delete(id); for (const n in this.m) { const m = this.m[n]; m.g.instanceCount = m.n; for (const a of ['iA', 'iB', 'iE']) m.g.attributes[a].needsUpdate = true; this.e.show(m.mesh, m.n > 0); } return this.drawn;
  }
}
