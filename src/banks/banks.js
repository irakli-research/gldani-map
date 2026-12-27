// The walls and stairs of the banks beside the avenues on screen. The ground itself is drawn with the rest of it in world/ground.js.
import * as THREE from 'three';
import { HEAD, geometry, material, plain } from '../gfx/common.js';
import { HAZE } from '../world/trees.js';
import { DEPTH, FS, VS } from '../walkway/look.js';
import { BANKS, foot } from './place.js';
import { works } from './form.js';

const geo = (k) => geometry({ position: [new Float32Array(k.p), 3], aN: [Int8Array.from(k.n), 4, true], aCol: [new Uint8Array(k.c), 4], aUv: [new Float32Array(k.u), 2] }, k.v > 65535 ? new Uint32Array(k.i) : new Uint16Array(k.i));
export class Banks {
  constructor(e, d) {
    this.e = e; this.gz = d.ground; const { k, near, veil } = works(d.banks), o = { side: THREE.DoubleSide }, depth = plain(HEAD + VS, DEPTH, e.depthUniforms(), o), solid = material(VS, FS(false), {}, o);
    this.all = e.add(geo(k), solid, { depth, maps: [true, true, false], order: 2, cull: false, street: true }); this.veil = e.add(geo(veil), material(VS, FS(true), {}, { ...o, ...HAZE }), { depth, maps: [true, false, false], order: 7, cull: false }); this.near = e.add(geo(near), solid, { depth, maps: [true, false, false], order: 2, cull: false });
    this.at = BANKS.flatMap((b) => b.stairs.map((y) => [foot(b, y), y]));
  }
  update(w) { const [x, y, z] = w.eye, h = z - this.gz(x, y); this.e.show(this.near, this.at.some(([a, b]) => Math.hypot(a - x, b - y, h) < 110 * (this.e.q.near || 1))); }
}
