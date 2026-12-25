// Four dogs on the corner by the block: loaded when the camera comes near.
import { BREEDS } from './form.js';
import { Body } from './body.js';
import { Coat } from './coat.js';
import { loadDogs } from '../data.js';

export const HOME = [795.5, 683];
export class Dogs {
  constructor(e, d) { this.e = e; this.d = d; this.list = []; }
  async load() { return (this.p ??= loadDogs(BREEDS).then((M) => { this.list = BREEDS.map((b, i) => new Dog(this.e, b, M[b.id], [793.5 + i * 1.6, 683, -1.57], i)); this.e.dirty = true; })); }
  update(w, t) {
    const G = (this.G ??= (x, y) => w.gz(x, y)), D = Math.hypot(w.eye[0] - HOME[0], w.eye[1] - HOME[1], w.eye[2] - G(...HOME)); if (D < 420) this.load(); if (D > 520 || !this.list.length) { for (const g of this.list) g.coat.show(false, 1e9); return; }
    const dt = Math.min(Math.max((t - (this.t ?? t)) / 1000, 0), 0.05); this.t = t; for (const g of this.list) { g.body.step(dt); g.draw(w, G); }
  }
}
class Dog {
  constructor(e, b, mesh, [x, y, a], i) { this.b = b; this.coat = new Coat(e, mesh, [0, 10, 14, 18][e.level] || 6); this.body = new Body(b, x, y, a, i * 0.37); }
  draw(w, G) { const { body: B, coat: c } = this, f = B.foot; const z = (G(...f.FL.p) + G(...f.FR.p) + G(...f.HL.p) + G(...f.HR.p)) / 4, D = Math.hypot(w.eye[0] - B.x, w.eye[1] - B.y, w.eye[2] - z); this.z = z; B.pose(G, z); B.bones(c.B); c.u.uAt.value.set(B.x, B.y, z, B.a); c.u.uLife.value.set(Math.sin(B.breath * 6.283) * 0.004 * this.b.s, B.blink, 0, 0); c.show(true, D); }
}
