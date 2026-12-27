// Puts the buildings on screen: solids in chunks, balconies and small parts as instances near the camera.
import * as THREE from 'three';
import { hash } from '../util.js';
import { festive } from './festive.js';
import { material, plain, HEAD, geometry, once, reach } from '../gfx/common.js';
import { mirrored } from '../gfx/mirror.js';
import { chunks } from './buildings.js';
import * as G from './facadeGL.js';

const boxGeo = (parts) => { // parts: [x0,y0,z0,x1,y1,z1, part, faces]
  const p = [], n = [], k = [], ix = []; for (const [x0, y0, z0, x1, y1, z1, part, faces = 'udlrfb'] of parts) { const add = (a, b, c, d, m) => { const i = p.length / 3; p.push(...a, ...b, ...c, ...d); for (let q = 0; q < 4; q++) { n.push(...m); k.push(part); } ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }; for (const f of faces) f === 'u' ? add([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]) : f === 'd' ? add([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1]) : f === 'f' ? add([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0]) : f === 'b' ? add([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]) : f === 'l' ? add([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]) : add([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]); } return { p: new Float32Array(p), n: new Float32Array(n), k: new Float32Array(k), ix: new Uint16Array(ix) };
};
const dish = () => { const p = [0, 0.12, 0], n = [0, 1, 0], ix = [], N = 10; for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832; p.push(Math.cos(a) * 0.95, 0.42, Math.sin(a) * 0.95); n.push(-Math.cos(a) * 0.5, 0.86, -Math.sin(a) * 0.5); ix.push(0, 1 + i, 1 + ((i + 1) % N)); } const b = boxGeo([[-0.05, -0.75, -0.05, 0.05, 0.15, 0.05, 0, 'udlr'], [-0.03, 0.15, -0.6, 0.03, 0.85, -0.54, 0, 'udlrf']]), o = p.length / 3; return { p: new Float32Array([...p, ...b.p]), n: new Float32Array([...n, ...b.n]), k: new Float32Array(o + b.k.length).fill(1), ix: new Uint16Array([...ix, ...Array.from(b.ix, (i) => i + o)]) }; };

const BALC = reach(900, 1400);
export class City {
  constructor(engine, M, shared = {}) {
    this.e = engine; this.M = M; const F = (d, w, h, type, fmt) => { const t = new THREE.DataTexture(d, w, h, fmt || THREE.RGBAFormat, type); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
    this.paintData = new Uint8Array(256 * Math.ceil(M.count / 256) * 4); this.u = { uInfo: { value: once(F(M.info, M.TW, M.TH, THREE.FloatType)) }, uLook: { value: once(F(M.look, M.TW, M.TH, THREE.FloatType)) }, uCells: { value: once(F(M.cells, M.AW, M.AH, THREE.UnsignedByteType)) }, uPaint: { value: F(this.paintData, 256, this.paintData.length / 1024, THREE.UnsignedByteType) }, uBalcR: { value: BALC }, uDim: shared.uDim || { value: 0 }, uCut: { value: new THREE.Vector4(0, 0, 0, 0) }, uYear: { value: 1e4 }, uYr: { value: F(new Float32Array(256 * Math.ceil(M.count / 256) * 4), 256, Math.ceil(M.count / 256), THREE.FloatType) } };
    const mat = (this.mat = material(G.WALL_VS, G.WALL_FS, this.u)), dep = plain(HEAD + G.DEPTH_VS, G.DEPTH_FS, engine.depthUniforms(this.u)); this.solids = chunks(M).map((g) => mirrored(engine.add(g, mat, { depth: dep, order: 1 }))); for (const k of ['P', 'NR', 'UV', 'CC', 'IX', 'cells', 'info', 'look']) M[k] = null; // the graphics card has them now
    const S = { side: THREE.DoubleSide }, bm = material(G.BALC_VS, G.BALC_FS, this.u, S), bd = plain(HEAD + G.BALC_VS, G.BALC_DEPTH_FS, engine.depthUniforms(this.u), S), tm = material(G.BITS_VS, G.BITS_FS, this.u, S); this.sets = [];
    const B = boxGeo([[-0.5, 0, 0, 0.5, 1, 1, 0, 'udlrf'], [-0.5, 0, 0, 0.5, 1, 1, 1, 'lrf'], [-0.53, 0, 0, 0.53, 1.06, 1, 2, 'udlrf']]), ac = boxGeo([[-0.4, 0.06, 0, 0.4, 0.3, 0.55, 0, 'udlrf']]), cl = boxGeo([[-0.5, 0, -1, 0.5, 0, 0, 2, 'f']]), po = boxGeo([[-1.5, 0, 2.55, 1.5, 1.7, 2.72, 3, 'udlrf'], [-1.35, 1.45, -1, -1.2, 1.6, 2.55, 3, 'lrfb'], [1.2, 1.45, -1, 1.35, 1.6, 2.55, 3, 'lrfb'], [-1.5, 0, -1, 1.5, 1.7, 0, 3, 'ulrf']]);
    this.inst(M.inst.balc, B, bm, bd, BALC, (r) => [r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10]]); this.inst(M.inst.ac, ac, tm, null, reach(260, 700), (r) => [r[0], r[1], r[2], r[3], 1, 1, 1, 0, r[4] * 5 % 1, 0, 0]); this.inst(M.inst.dish, dish(), tm, null, reach(320, 750), (r) => [r[0], r[1], r[2], r[3], r[4], 1, 1, 0, 0, 0, 0]); this.inst(M.inst.cloth, cl, tm, null, reach(260, 700), (r) => [r[0], r[1], r[2], r[3], r[4], 1, 1, 0, r[5], 0, 0]); this.inst(M.inst.porch, po, tm, plain(HEAD + G.BITS_VS, G.DEPTH_FS, engine.depthUniforms(this.u), S), reach(320, 1100), (r) => [r[0], r[1], r[4], r[3], Math.max(r[4] - r[2], 0.15), 1, 1, 0, r[5], 0, 0]); this.fairy(M.inst.balc);
  }
  /** Christmas lights on a few balconies; `setDate` shows them from 15 December to the end of January */
  fairy(rows) {
    const p = [], ix = [], few = rows.filter((r, i) => hash(r.at(-1) * 13 + i * 7) < 0.062); for (let i = 0; i < 72; i++) { const o = p.length / 3; p.push(-1, -1, i, 1, -1, i, 1, 1, i, -1, 1, i); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } const b = { p: new Float32Array(p), n: new Float32Array(p.length), k: new Float32Array(p.length / 3), ix: new Uint16Array(ix) }, pick = (h, w) => { for (let i = 0; i < w.length; i++) if ((h -= w[i]) < 0) return i; return 0; }, n0 = this.sets.length;
    this.inst(few, b, material(G.FAIRY_VS, G.FAIRY_FS, this.u, { transparent: true, premultipliedAlpha: true, depthWrite: false }), null, 1500, (r) => { const h = (k) => hash(r[0] * 31 + r[1] * 17 + r[2] * 101 + k); return [r[0], r[1], r[2], r[3], r[4], r[5], r[6], h(1), pick(h(2), [0.3, 0.18, 0.34, 0.1, 0.08]), pick(h(3), [0.3, 0.2, 0.26, 0.1, 0.14]), h(4)]; }); this.fairies = this.sets.slice(n0); for (const s of this.fairies) s.m.renderOrder = 13; this.few = few.length;
  }
  setDate(date) { const on = festive(date); for (const s of this.fairies) s.off = !on; }
  inst(rows, b, mat, dep, far, f, size = 240) {
    const by = new Map(); for (const r of rows) { const k = `${Math.floor(r[0] / size)},${Math.floor(r[1] / size)}`; by.has(k) ? by.get(k).push(r) : by.set(k, [r]); }
    for (const q of by.values()) { const A = new Float32Array(q.length * 4), B = new Float32Array(q.length * 4), D = new Float32Array(q.length * 4); let x = 0, y = 0, z = 0; q.forEach((r, i) => { const v = f(r); A.set(v.slice(0, 4), i * 4); B.set(v.slice(4, 8), i * 4); D.set([v[8], v[9], v[10], r.at(-1)], i * 4); x += r[0]; y += r[1]; z += r[2]; }); x /= q.length; y /= q.length; z /= q.length; let R = 0; for (const r of q) R = Math.max(R, Math.hypot(r[0] - x, r[1] - y, r[2] - z)); const g = geometry({ position: [b.p, 3], normal: [b.n, 3], aPart: [b.k, 1], iA: [A, 4, false, true], iB: [B, 4, false, true], iD: [D, 4, false, true] }, b.ix, [x, y, z, R + 6], q.length); this.sets.push({ m: this.e.add(g, mat, { depth: dep, maps: [true, true, false], order: 2 }), x, y, z, R, far }); }
  }
  /** Shows only what the camera can make out */
  update(eye, k = 1) { this.u.uBalcR.value = BALC * k; for (const s of this.sets) this.e.show(s.m, !s.off && Math.hypot(eye[0] - s.x, eye[1] - s.y, eye[2] - s.z) - s.R < s.far * k); }
  /** The year each building appears, as a number per building */
  years(f) { const t = this.u.uYr.value, a = t.image.data; for (const b of this.M.list) a.set([f(b), b.top - b.zg, 0, 0], b.id * 4); t.needsUpdate = true; }
  /** Shows the district as it stood in a year; null brings back today */
  year(y) { this.u.uYear.value = y ?? 1e4; this.e.dirty = true; const t = performance.now(); if (y == null || t - (this.yt || 0) > 220) { this.yt = t; this.e.sh.invalidate(); } }
  /** Colours buildings by a function id -> [r, g, b, strength] or null; no argument restores the real look */
  paint(f, dim = 0) { const d = this.paintData; d.fill(0); if (f) for (const b of this.M.list) { const c = f(b); if (c) d.set([c[0] * 255, c[1] * 255, c[2] * 255, c[3] * 255], b.id * 4); } this.u.uPaint.value.needsUpdate = true; this.u.uDim.value = dim; this.e.dirty = true; }
}
