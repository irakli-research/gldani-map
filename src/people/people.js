// Two people who live in the wooden house. Loaded when the camera comes near.
import * as THREE from 'three';
import { pic as file, U } from '../gfx/common.js';
import { loadPeople } from '../data.js';
import { HOME, LOFT_AT } from '../world/own.js';
import { Rig } from './rig.js';
import { Skin } from './skin.js';
import { Things } from './things.js';
import { Blanket, hem } from './blanket.js';
import { Life } from './life.js';
import { MOVE } from './face.js';
import { add, euler, turn } from './math.js';
import { at } from './rig.js';
import { SAMPLES } from './hair.js';
import { smooth } from '../util.js';

const FAR = 260, LOOK = { w: { rest: { blink: 0, squint: 0.03, smile: 0.12 }, yarn: [0.53, 0.275, 0.016, 0], eyes: [0.052, 0.021, 0.009], short: { dark: [0.012, 0.007, 0.005], light: [0.024, 0.0145, 0.010], grey: [0.3, 0.29, 0.28] }, long: [0.024, 0.0142, 0.0098] }, m: { rest: { blink: 0.07, squint: 0.12, smile: 0.1 }, yarn: [0.125, 0.113, 0.113, 1], eyes: [0.05, 0.022, 0.010], short: { dark: [0.016, 0.011, 0.009], light: [0.050, 0.038, 0.031], grey: [0.42, 0.41, 0.40] } } };

export class People {
  constructor(e, model, gz) { this.e = e; this.gz = gz; this.m = model; this.house = new THREE.Vector4(model.x, model.y, model.z, model.a); this.c = Math.cos(model.a); this.s = Math.sin(model.a); }
  /** House axes to the board */
  out(x, y) { return [this.m.x + x * this.c - y * this.s, this.m.y + x * this.s + y * this.c]; }
  /** How much of a view is the lit room, 0 to 1 */
  lamplit(v) { if (!(this.near < 60)) return 0; const x = v.x - this.m.x, y = v.y - this.m.y, a = x * this.c + y * this.s, b = y * this.c - x * this.s, h = HOME.value; return Math.min(Math.max(h.x, h.y), 1) * smooth(-1.2, 0.4, b) * (1 - smooth(8, 10, b)) * (1 - smooth(4, 5.5, Math.abs(a))) * (1 - smooth(9, 26, v.dist)); }
  load() { return (this.p ??= Promise.all([loadPeople(), ...['w', 'wn', 'wc', 'wcn', 'm', 'mn', 'mc', 'mcn'].map((n) => this.e.picture(file(`people-${n}`), 8))]).then(([M, ...t]) => {
    const L = ['m', 'w'].map((id) => { const i = id === 'w' ? 0 : 1, rig = new Rig(M[id].joint, M[id].tail); return { id: id.toUpperCase(), rig, k: rig.len.hip / 0.9, seed: i * 3 + 1, acts: M[id].acts, rest: LOOK[id].rest, skin: new Skin(this.e, M[id], t.slice(i * 4, i * 4 + 4), LOOK[id], this.house, U.uSunDir) }; });
    this.things = new Things(this.e, this.house); this.blanket = new Blanket(this.e, this.house); this.life = new Life(L, (x, y) => this.gz(...this.out(x, y)) - this.m.z); this.list = L; for (const g of L) g.skin.u.uAt.value.copy(this.house); this.e.dirty = true;
  }).catch((x) => { console.warn('people', x); this.p = null; this.retry = performance.now() + 2e4; })); }
  /** date: the moment the map shows; wx: its weather. Between two settings of the clock the seconds run on by themselves */
  setTime(date, wx, dark) { const s = ((date.getTime() / 1000 + 14400) % 86400 + 86400) % 86400, now = performance.now() / 1000; this.wx = { out: (wx?.rain || 0) > 0.05 || (wx?.snow || 0) > 0.05 || (wx?.temp ?? 8) < 2 || dark, dark, air: wx }; const run = this.sec == null ? s : this.sec + now - this.set; this.sec = Math.abs(run - s) < 90 && !(this.date && Math.abs(date - this.date) > 9e4) ? run : s; this.set = now; this.date = +date; }
  update(w, t) {
    const e = w.eye, D = Math.hypot(e[0] - this.m.x, e[1] - this.m.y, e[2] - this.m.z); this.near = D; if (D < FAR * 0.85 && (this.p || this.e.quiet) && !(performance.now() < this.retry)) this.load(); if (!this.list) return; const on = D < FAR; if (on !== this.on) { this.on = on; for (const g of this.list) g.skin.show(on); this.things.show(on); if (!on) this.blanket.show(false); } if (!on) return;
    const now = performance.now() / 1000, dt = Math.min(Math.max(now - (this.then ?? now), 0), 0.25), c = this.fixed; this.then = now; SAMPLES.value = this.e.q?.msaa ?? 4; const P = c ? this.life.step(c.dt ?? 0, c.t ?? 0, c.sec, !!c.in, !!c.dark, c.air) : this.life.step(dt, now, (this.sec + now - this.set) % 86400, this.wx.out, this.wx.dark, this.wx.air);
    const heads = []; P.forEach((p, i) => { const g = this.list[i]; g.rig.pose(p).write(g.skin.B); { const m = g.skin.move; m.set(p.face); { const B = g.rig.bent, k = (a, m) => Math.min(Math.max(a / m, 0), 1.15), late = (a) => smooth(0.15, 1, a); g.skin.u.uBend.value.set(k(B[0], 1.33), k(B[1], 1.33), late(k(B[2], 1.47)), late(k(B[3], 1.47))); for (let s = 0; s < 2; s++) { const c = g.rig.crook[s]; g.skin.u.uElbow.value[s].set(c[0], c[1], c[2]); g.skin.u.uCrook.value[s].set(c[3], c[4], c[5], smooth(0.35, 0.9, c[6])); } } g.skin.u.uLook.value.set(0.40 - 0.62 * m[MOVE.blink], p.eye[1]); g.skin.u.uGaze.value.set(...turn(euler(p.eye[1], 0, p.eye[0]), [0, 1, 0])); } const at0 = g.rig.P[at.head], [hx, hy] = this.out(at0[0], at0[1]), d = Math.max(Math.hypot(e[0] - hx, e[1] - hy, e[2] - this.m.z - at0[2]) - 0.1, 0.1); g.skin.detail(d * U.uPx.value); const abed = g.rig.P[at.head][2] < LOFT_AT + 1.15 && p.hip[2] > LOFT_AT + 0.4 && p.hip[1] > 5.3; if (abed) heads.push([add(g.rig.P[at.head], turn(g.rig.Q[at.head], [0, 0.012, 0.095])), g.skin.long ? 0.092 : 0.099]); g.skin.long?.move(g.rig, c ? c.dt ?? 0 : dt, c ? c.t ?? 0 : now, null, abed ? (this.sheet ??= (x, y) => this.blanket.over(x, y)) : null, d > 60); g.skin.u.uIn.value = p.hip[1] > 0.12 ? 1 : 0; const k = this.life.both[i].under; g.skin.u.uBed.value = k > 0 ? hem(k) - 0.05 : 0; }); this.things.lay(this.life.items); this.blanket.pillow(c ? c.dt ?? 0 : dt, heads); this.blanket.lay(this.life.both.map((o) => ({ rig: o.g.rig, k: o.under })).filter((o) => o.k > 0)); HOME.value.set(...this.life.home); void t;
  }
}
