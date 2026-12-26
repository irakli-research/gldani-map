// Five cats of the lane. Loaded when the camera comes near.
import * as THREE from 'three';
import { CATS } from './form.js';
import { Body } from './body.js';
import { Coat, Form } from './coat.js';
import { Clowder } from './mind.js';
import { Place } from './place.js';
import { Things } from './things.js';
import { Meows } from './sound.js';
import { loadCats } from '../data.js';
import { U } from '../gfx/common.js';

const FAR = 170;
export class Cats {
  constructor(e, house, gz, clear) { this.e = e; this.clear = clear; this.m = house; this.gz = gz; this.house = new THREE.Vector4(house.x, house.y, house.z, house.a); this.list = []; this.voice = new Meows('./data/cats.mp3'); this.off = false; }
  load() {
    return (this.p ??= loadCats(CATS).then((M) => {
      const form = new Form(M); this.place = new Place(this.m, this.gz); this.things = new Things(this.e, this.house, (x, y) => this.place.level(x, y)); this.list = CATS.map((c, i) => ({ c, coat: new Coat(this.e, form, c, [0, 8, 12, 16][this.e.level] || 6, this.house), body: new Body(c, 0, 0, 0, i * 0.37) })); this.mind = new Clowder(this.list, this.place, { say: (g, what) => this.hear(g, what), mark: (p, kind) => this.things.mark(p, kind) }); this.e.dirty = true;
    }).catch((x) => { console.warn('cats', x); this.p = null; this.retry = performance.now() + 2e4; }));
  }
  /** date: the moment the map shows; wx: its weather */
  setTime(date, wx, dark) { this.hour = (((date.getTime() / 36e5 + 4) % 24) + 24) % 24; this.bad = (wx?.rain || 0) > 0.05 || (wx?.snow || 0) > 0.05 ? 2 : (wx?.temp ?? 8) < 1 || (wx?.wet || 0) > 0.5 ? 1 : 0; if (this.date === undefined || Math.abs(date - this.date) > 6e5) this.jump = true; this.date = +date; void dark; }
  /** Where a cat is for the ear */
  ear(g) { const B = g.body, c = this.e.cam, dx = B.x - c.position.x, dy = B.y - c.position.y, D = Math.hypot(dx, dy, B.z - c.position.z), m = c.matrixWorld.elements; return { D, pan: (dx * m[0] + dy * m[1]) / Math.max(D, 2), dull: this.place.inside(B.x, B.y) !== this.place.inside(c.position.x, c.position.y) }; }
  hear(g, what) { this.voice.play(what, g, g.c.voice, this.ear(g)); }
  /** The cat under a screen position; touch: with a finger */
  at([px, py], touch) { if (!this.on) return null; let best = null, bd = 1e9; for (const g of this.list) { const B = g.body, p = this.e.project(B.x, B.y, B.z + 0.14); if (!p || p[2] > 75 || !this.seen(B, p[2])) continue; const r = Math.max(touch ? 24 : 13, (0.3 * this.e.H) / (2 * Math.tan((this.e.cam.fov * Math.PI) / 360) * p[2])), D = Math.hypot(p[0] - px, p[1] - py); if (D < r && D < bd) { bd = D; best = g; } } return best; }
  /** Is nothing solid between it and the camera: one in the room is seen through the glass front only */
  seen(B, D) { const c = this.e.cam.position, P = this.place; if (P.inside(B.x, B.y)) return P.in(c.x, c.y)[1] < 0.2 || P.inside(c.x, c.y); return D < 9 ? !P.inside(c.x, c.y) || P.in(B.x, B.y)[1] < 0 : this.clear(B.x, B.y, B.z + 0.3); }
  /** Where its name is written: over the head */
  tip(g) { const B = g.body, h = B.J.head; if (!this.on || !h || !this.seen(B, this.near)) return null; const [x, y] = B.out(h[0] * 0.7, h[1]); return this.e.project(x, y, B.z + Math.max(h[2] * B.s + 0.085, 0.16)); }
  greet(g) { this.mind.greet(g); this.voice.load(); }
  /** People of the house in the way, and whether the table is laid */
  people(w) { const L = w.people?.life?.both, P = this.place; return (w.people?.on && L ? L.map((o) => o.last?.hip).filter(Boolean) : []).map((h) => P.out(h[0], h[1])); }
  update(w, t) {
    const e = w.eye, D = Math.hypot(e[0] - this.m.x, e[1] - this.m.y + 9, e[2] - this.m.z); this.near = D; if (D < FAR * 0.9 && !this.off && (this.p || this.e.quiet) && !(performance.now() < this.retry)) this.load(); if (!this.mind) return; this.voice.follow((g) => this.ear(g)); const on = D < FAR && !this.off; if (on !== this.on) { this.on = on; this.things.show(on); if (!on) for (const g of this.list) g.coat.show(false, 1e9); } if (!on) return; if (D < 70) this.voice.load();
    const M = this.mind, life = w.people?.on ? w.people.life : null, ctx = { eye: e, hour: this.hour, bad: this.bad, people: this.people(w), door: life ? life.door : 1, meal: this.hour > 13.5 && this.hour < 15.1 && !this.bad }; if (this.jump) { this.jump = false; M.scatter(ctx); } let dt = Math.min(Math.max((t - (this.t ?? t)) / 1000, 0), 0.25); this.t = t; if (this.held) dt = 0; this.things.lay(dt); for (; dt > 0; dt -= 1 / 40) M.step(Math.min(dt, 1 / 40), ctx); if (life) life.guest = M.ask ? 0.55 : 0; this.things.roll(M.ball); for (const g of this.list) this.draw(g, e);
  }
  draw(g, e) {
    const { body: B, coat: c } = g, u = c.u, room = this.place.inside(B.x, B.y), dark = Math.max(U.uNight.value, room ? 0.35 : 0); B.pose(); B.bones(c.B); u.uAt.value.set(B.x, B.y, B.z, B.a); u.uLife.value.x = Math.sin(B.breath * 6.283) * 0.0022; u.uLife.value.y = B.blink; u.uHair.value.z = B.now.puff; u.uIn.value = room ? 1 : 0; const wide = Math.min(0.1 + dark * 0.9 + (B.now.puff + B.now.wiggle) * 0.45, 1); u.uPupil.value += (wide - u.uPupil.value) * 0.08; c.show(true, Math.hypot(e[0] - B.x, e[1] - B.y, e[2] - B.z));
  }
}
