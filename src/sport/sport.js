// Pitches and courts on screen: one far shape for all of them, near shapes built for those around the camera and let go again when it leaves.
// A near shape is begun a little before it is needed and made in pieces (porches/ahead.js), so that no picture waits for it.
import * as THREE from 'three';
import { material, plain, HEAD, geometry, reach, tier } from '../gfx/common.js';
import { bars, into, on } from './place.js';
import { build, steps, tables } from './form.js';
import * as padel from './padel.js';
import { DEPTH, FS, VEIL, VS } from './look.js';
import { HAZE } from '../world/trees.js';
import { again, job, warm, work } from '../porches/ahead.js';

/** What makes the shape of a pitch: the padel club has its own */
const form = (p) => (p.k === 'padel' ? padel : { build, steps });
const AHEAD = 25; // metres before a pitch is near at which its near shape is begun

/** Triangles of what is solid and of the nets, which are drawn after it */
const parts = (k) => { const o = [[], []]; for (let i = 0; i < k.i.length; i += 3) o[VEIL.has(k.c[k.i[i] * 4 + 3]) ? 1 : 0].push(k.i[i], k.i[i + 1], k.i[i + 2]); return o.map((q) => (k.v > 65535 ? new Uint32Array(q) : new Uint16Array(q))); };
const arrays = (k, x, y, z) => ({ position: [Float32Array.from(k.p, (v, i) => v + (i % 3 ? (i % 3 > 1 ? z : y) : x)), 3], aN: [Int8Array.from(k.n), 4, true], aCol: [new Uint8Array(k.c), 4], aUv: [new Float32Array(k.u), 2] });
export class Sport {
  /** list: see pitches(); at: what form.js asks of the place */
  constructor(e, list, odd, at) {
    this.e = e; this.list = list; this.at = at; this.near = new Map(); this.on = Array.from({ length: 32 }, () => new THREE.Vector4(0, 0, 0, 0)); this.far = reach(1100, 2600); this.close = reach(28, 48); const o = { side: THREE.DoubleSide }, U = { uOn: { value: this.on } }; this.mats = [false, true].map((far) => [material(VS(far), FS(false), far ? U : {}, o), material(VS(far), FS(true), far ? U : {}, HAZE), plain(HEAD + VS(far), DEPTH, e.depthUniforms(far ? U : {}), o)]); const A = { p: [], n: [], c: [], u: [], a: [], i: [] }; let v = 0; this.bars = new Map();
    const put = (k, x, y, z, n) => { for (const c of ['n', 'c', 'u']) for (const q of k[c]) A[c].push(q); for (let i = 0; i < k.v; i++) { A.p.push(k.p[i * 3] + x, k.p[i * 3 + 1] + y, k.p[i * 3 + 2] + z); A.a.push(n); } for (const i of k.i) A.i.push(i + v); v += k.v; };
    list.forEach((p, i) => { const { k, runs, z0 } = form(p).build(p, false, at); p.z = z0; put(k, p.x, p.y, z0, i); for (const b of bars(runs)) this.wall(b); }); for (const q of odd) if (q[1] === 'tables') { const t = tables(q, at.gz); put(t.k, t.x, t.y, t.z, 127); }
    this.all = this.add({ ...arrays({ ...A, v }, 0, 0, 0), aI: [new Float32Array(A.a), 1] }, parts({ ...A, v }), null, 1);
    this.jobs = new Map(); this.warm = [warm(e, this.mats[0][0], this.mats[0][2]), warm(e, this.mats[0][1])]; // the shaders of the near shapes are compiled with all others, not when the first pitch comes near
  }
  /** Both parts of a shape */
  add(a, ix, ball, far) { const [solid, veil, depth] = this.mats[far], o = { depth, maps: [true, true, false], cull: !far }; return ix.map((q, i) => this.e.add(geometry(a, q, ball), i ? veil : solid, { ...o, order: i ? 7 : 2 })); }
  /** Remembers a stretch of fence in squares of 6 m */
  wall(b) { const n = Math.ceil(Math.hypot(b[2] - b[0], b[3] - b[1]) / 2), s = new Set(); for (let i = 0; i <= n; i++) { const x = b[0] + ((b[2] - b[0]) * i) / n, y = b[1] + ((b[3] - b[1]) * i) / n; for (const [u, v] of [[-0.6, 0], [0.6, 0], [0, -0.6], [0, 0.6]]) s.add(Math.floor((x + u) / 6) * 4096 + Math.floor((y + v) / 6)); } for (const k of s) this.bars.has(k) ? this.bars.get(k).push(b) : this.bars.set(k, [b]); }
  /** Does a fence stand within r metres of a spot? */
  stops(x, y, r = 0.3) { for (const [ax, ay, bx, by] of this.bars.get(Math.floor(x / 6) * 4096 + Math.floor(y / 6)) || []) { const dx = bx - ax, dy = by - ay, k = Math.min(Math.max(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0), 1); if (Math.hypot(x - ax - dx * k, y - ay - dy * k) < r) return true; } return false; }
  /** The pitch at a spot */
  find(x, y) { return this.list.find((p) => on(p, x, y)); }
  /** The near shape of a pitch as a job in pieces: what form.js makes, then the arrays for the graphics card */
  *make(p) { const { k } = yield* form(p).steps(p, true, this.at); yield; const a = arrays(k, p.x, p.y, p.z); yield; return [a, parts(k)]; }
  /** Makes the near shape from a job that has ended; it stays unseen until show() */
  made(i, [a, ix]) { const p = this.list[i], m = this.add(a, ix, [p.x, p.y, p.z + 3, Math.hypot(p.L, p.W) / 2 + 14], 0); for (const q of m) this.e.show(q, false); m.last = this.now; this.near.set(i, m); this.jobs.delete(i); }
  show(i, up) { const m = this.near.get(i); if (up && !m) return; if (m) { for (const q of m) this.e.show(q, up); m.last = this.now; } this.on[i >> 2].setComponent(i & 3, up ? 1 : 0); this.e.dirty = true; }
  update(w, t) {
    this.now = t; const [x, y, z] = w.eye, e = this.e, high = z - w.gz(x, y), keep = tier.lean ? 5 : 14; for (const m of this.all) e.show(m, high < this.far); const R = this.close * (e.q.near || 1), far = new Set(); let next = -1, nd = Infinity, wait = false;
    this.list.forEach((p, i) => { const [u, v] = into(p, x, y), D = Math.hypot(Math.max(Math.abs(u) - p.L / 2, 0), Math.max(Math.abs(v) - p.W / 2, 0), z - p.z), has = this.near.has(i), up = has && this.on[i >> 2].getComponent(i & 3) > 0.5, want = D < R * (up ? 1.12 : 1); if (!has) { if (D < R + AHEAD) { if (D < nd) { nd = D; next = i; } } else this.jobs.delete(i); } else if (D >= R * 1.12 + AHEAD) far.add(i); if (want === up) return; if (want && !has) { wait = true; return; } this.show(i, want); });
    // the nearest pitch without a near shape gets the time this picture can spare; one that is not needed yet is only begun while there is room for it
    if (next >= 0 && (nd < R || this.near.size < keep || far.size)) { let j = this.jobs.get(next); if (!j) this.jobs.set(next, (j = job(this.make(this.list[next])))); if (work(j, e, t, nd < R)) { this.made(next, j.value); if (nd < R) this.show(next, true); } } if (wait) again(e);
    if (this.near.size > keep) { const old = [...this.near].filter(([, m]) => !m[0].visible).sort((a, b) => far.has(b[0]) - far.has(a[0]) || a[1].last - b[1].last).slice(0, this.near.size - keep); for (const [i, m] of old) { for (const q of m) { e.scene.remove(q); e.sh.scene.remove(q.userData.shadow); q.geometry.dispose(); } this.near.delete(i); } }
  }
}
