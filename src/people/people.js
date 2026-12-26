// Two people who live in the wooden house. Loaded when the camera comes near.
import * as THREE from 'three';
import { once, pic as file } from '../gfx/common.js';
import { loadPeople } from '../data.js';
import { HOME } from '../world/own.js';
import { Rig } from './rig.js';
import { Skin } from './skin.js';
import { Things } from './things.js';
import { Blanket, hem } from './blanket.js';
import { Life } from './life.js';

const FAR = 260, LOOK = { w: { tone: [0.24, 0.105, 0.035, 1], hair: [0.047, 0.026, 0.0155] }, m: { tone: [0.17, 0.09, 0.035, 0.85] } };

export class People {
  constructor(e, model, gz) { this.e = e; this.gz = gz; this.m = model; this.house = new THREE.Vector4(model.x, model.y, model.z, model.a); this.c = Math.cos(model.a); this.s = Math.sin(model.a); }
  /** House axes to the board */
  out(x, y) { return [this.m.x + x * this.c - y * this.s, this.m.y + x * this.s + y * this.c]; }
  picture(url, colour) { return new Promise((ok, no) => new THREE.TextureLoader().load(url, (t) => { t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = colour ? 8 : 4; ok(once(t)); }, undefined, no)); }
  load() { return (this.p ??= Promise.all([loadPeople(), ...['w', 'wn', 'm', 'mn'].map((n) => this.picture(file(`people-${n}`), n.length === 1))]).then(([M, ...t]) => {
    const l = this.e.level, L = ['m', 'w'].map((id) => { const i = id === 'w' ? 0 : 1, rig = new Rig(M[id].joint, M[id].tail); return { id: id.toUpperCase(), rig, k: rig.len.hip / 0.9, seed: i * 3 + 1, skin: new Skin(this.e, M[id], { map: t[i * 2], rel: t[i * 2 + 1] }, { ...LOOK[id], turn: l < 1 ? 7 : 10, skip: l < 1 ? 2 : 1 }, this.house) }; });
    this.things = new Things(this.e, this.house); this.blanket = new Blanket(this.e, this.house); this.life = new Life(L, (x, y) => this.gz(...this.out(x, y)) - this.m.z); this.list = L; for (const g of L) g.skin.u.uAt.value.copy(this.house); this.e.dirty = true;
  }).catch((x) => { console.warn('people', x); this.p = null; this.retry = performance.now() + 2e4; })); }
  /** date: the moment the map shows; wx: its weather. Between two settings of the clock the seconds run on by themselves */
  setTime(date, wx, dark) { const s = ((date.getTime() / 1000 + 14400) % 86400 + 86400) % 86400, now = performance.now() / 1000; this.wx = { out: (wx?.rain || 0) > 0.05 || (wx?.snow || 0) > 0.05 || (wx?.temp ?? 8) < 2 || dark, dark, air: wx }; const run = this.sec == null ? s : this.sec + now - this.set; this.sec = Math.abs(run - s) < 90 && !(this.date && Math.abs(date - this.date) > 9e4) ? run : s; this.set = now; this.date = +date; }
  update(w, t) {
    const e = w.eye, D = Math.hypot(e[0] - this.m.x, e[1] - this.m.y, e[2] - this.m.z); this.near = D; if (D < FAR * 0.85 && (this.p || this.e.quiet) && !(performance.now() < this.retry)) this.load(); if (!this.list) return; const on = D < FAR; if (on !== this.on) { this.on = on; for (const g of this.list) g.skin.show(on); this.things.show(on); if (!on) this.blanket.show(false); } if (!on) return;
    const now = performance.now() / 1000, dt = Math.min(Math.max(now - (this.then ?? now), 0), 0.25), c = this.fixed; this.then = now; const P = c ? this.life.step(c.dt ?? 0, c.t ?? 0, c.sec, !!c.in, !!c.dark, c.air) : this.life.step(dt, now, (this.sec + now - this.set) % 86400, this.wx.out, this.wx.dark, this.wx.air);
    P.forEach((p, i) => { const g = this.list[i]; g.rig.pose(p).write(g.skin.B); g.skin.u.uIn.value = p.hip[1] > 0.12 ? 1 : 0; const k = this.life.both[i].under; g.skin.u.uBed.value = k > 0 ? hem(k) - 0.12 : 0; }); this.things.lay(this.life.items); this.blanket.lay(this.life.both.map((o) => ({ rig: o.g.rig, k: o.under })).filter((o) => o.k > 0)); HOME.value.set(...this.life.home); void t;
  }
}
