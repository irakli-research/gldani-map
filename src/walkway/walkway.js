// The footbridges on screen, and what walkers need to know about them.
import * as THREE from 'three';
import { HEAD, geometry, material, plain } from '../gfx/common.js';
import { HAZE } from '../world/trees.js';
import { HOUSE, columns, floor, inside, shut, top } from './place.js';
import { build } from './form.js';
import { DEPTH, FS, VS } from './look.js';
import { stand } from '../inside/place.js';

const geo = (k, ball) => geometry({ position: [new Float32Array(k.p), 3], aN: [Int8Array.from(k.n), 4, true], aCol: [new Uint8Array(k.c), 4], aUv: [new Float32Array(k.u), 2] }, k.v > 65535 ? new Uint32Array(k.i) : new Uint16Array(k.i), ball);
const within = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
export class Walkways {
  /** gz(x, y): height of the ground; list: the buildings */
  constructor(e, gz, list) {
    this.e = e; this.gz = (x, y) => stand(x, y, gz(x, y)); const hole = list.find((b) => b.osm === HOUSE.osm)?.rings[1]; this.yard = hole ? (x, y) => within(hole, x, y) : null; const { k, near, veil } = build(gz, hole), o = { side: THREE.DoubleSide }, depth = plain(HEAD + VS, DEPTH, e.depthUniforms(), o);
    this.all = e.add(geo(k), material(VS, FS(false), {}, o), { depth, order: 2, cull: false, street: true }); this.veil = e.add(geo(veil), material(VS, FS(true), {}, { ...o, ...HAZE }), { depth, maps: [true, true, false], order: 7, cull: false }); this.near = e.add(geo(near), this.all.material, { depth, maps: [true, false, false], order: 2, cull: false });
  }
  floor(x, y, z) { return floor(x, y, z, this.gz(x, y), this.yard); }
  /** Where the feet of one of the made-up people are who crosses a bridge; z: where they were */
  foot(x, y, z) { const h = top(x, y, this.yard); if (h != null) return h; const g = this.gz(x, y); return z != null && z - g > 1.2 ? z : g; }
  shut(x, y, z) { return shut(x, y, z, this.gz(x, y), this.yard); }
  inside(x, y, z) { return inside(x, y, z, this.yard); }
  update(w) { const [x, y, z] = w.eye; let m = 1e9; for (const c of columns()) m = Math.min(m, Math.hypot(c.x - x, c.y - y, c.z1 - z)); this.e.show(this.near, m < 130 * (this.e.q.near || 1)); }
}
