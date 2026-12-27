// The traffic circle with the monument on screen. The sculpture is fetched when somebody comes near.
import { HEAD, geometry, material, plain } from '../gfx/common.js';
import { loadPomegranate } from '../data.js';
import { BOX } from './shape.js';
import { AT, stops } from './place.js';
import { build, carve } from './form.js';
import { DEPTH, FS, VS } from './look.js';

const geo = (k) => geometry({ position: [new Float32Array(k.p), 3], aN: [Int8Array.from(k.n), 4, true], aCol: [new Uint8Array(k.c), 4], aUv: [new Float32Array(k.u), 2] }, new Uint16Array(k.i));
export class Circle {
  /** gz(x, y): height of the ground */
  constructor(e, gz) { this.e = e; const { k, z } = build(gz); this.z = z; this.mat = material(VS, FS); this.depth = plain(HEAD + VS, DEPTH, e.depthUniforms()); this.all = this.add(k); this.shapes = null; this.wait = 0; }
  add(k) { return this.e.add(geo(k), this.mat, { depth: this.depth, order: 2 }); }
  stops(x, y, r) { return stops(x, y, r); }
  load() { return (this.job ??= loadPomegranate().then((L) => { this.shapes = L.map((b) => this.add(carve(b, BOX, this.z))); this.e.dirty = true; }).catch(() => { this.job = null; this.wait = performance.now() + 20000; })); }
  update(w) {
    const [x, y, z] = w.eye, d = Math.hypot(x - AT.x, y - AT.y, z - this.z); if (!this.shapes) { if (d < 1800 && this.e.quiet && performance.now() > this.wait) this.load(); return; }
    const near = d < 70 * (this.e.q.near || 1); this.e.show(this.shapes[0], near); this.e.show(this.shapes[1], !near);
  }
}
