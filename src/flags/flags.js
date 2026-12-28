// The flags on screen. The cloth moves by itself (cloth.js) in the wind of the hour (wind.js); its points go to the graphics card as one small picture, in which every flag has its rows.
import * as THREE from 'three';
import { HEAD, geometry, material, plain, reach } from '../gfx/common.js';
import { gust } from '../world/breeze.js';
import { Cloth, NX, NY, PX, PY } from './cloth.js';
import { Wind, airTime } from './wind.js';
import { H, PLACES, W } from './place.js';
import { DEPTH, FS, VS } from './look.js';

/** The sheet that is drawn for one flag, finer than its cloth */
const SX = NX * 3, SY = NY * 2;
/** How near two poles stand for a flag to touch the other pole */
const TOUCH = W + 0.3;
/** Seconds a cloth has moved before it is first seen */
const SETTLE = 1.5;

export class Flags {
  /** gz(x, y): height of the ground */
  constructor(e, gz) {
    this.e = e; this.wind = new Wind(); this.off = false; this.near = 1e9; this.far = reach(500, 1200); this.count = PLACES.reduce((n, p) => n + p.of.length, 0); this.data = new Float32Array(PX * PY * this.count * 4); this.tex = new THREE.DataTexture(this.data, PX, PY * this.count, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter;
    const u = { uCloth: { value: this.tex }, uSoak: (this.soak = { value: 0 }) }, o = { side: THREE.DoubleSide }, mat = material(VS, FS, u, o), depth = plain(HEAD + VS, DEPTH, e.depthUniforms(u), o); let row = 0;
    this.places = PLACES.map(({ id, of }) => {
      const P = [], K = [], I = [], from = row, list = of.map(({ at: [x, y], r, top, kind }, f) => { const b = P.length / 3; for (let j = 0; j <= SY; j++) for (let i = 0; i <= SX; i++) { P.push(i / SX, j / SY, row); K.push(kind); if (i && j) { const q = b + j * (SX + 1) + i; I.push(q, q - 1, q - SX - 2, q, q - SX - 2, q - SX - 1); } }
        const poles = of.filter((q, i) => i !== f && Math.hypot(q.at[0] - x, q.at[1] - y) < TOUCH).flatMap((q) => [q.at[0], q.at[1], q.r + 0.012]), c = new Cloth({ x, y, z: gz(x, y) + top, r, w: W, h: H, poles, seed: row + 1 }); c.row = row++; return c; });
      const m = list.reduce((a, c) => [a[0] + c.x / list.length, a[1] + c.y / list.length, a[2] + (c.z - H / 2) / list.length], [0, 0, 0]), R = Math.max(...list.map((c) => Math.hypot(c.x - m[0], c.y - m[1]))) + W + H;
      const mesh = e.add(geometry({ position: [new Float32Array(P), 3], aKind: [new Float32Array(K), 1] }, new Uint16Array(I), [...m, R]), mat, { depth, maps: [true, true, false], live: true, order: 2, street: true }); return { id, list, m, R, mesh, from, t: null };
    });
  }
  setTime(date, wx) { this.wind.set(wx); }
  /** Is any of it in the picture? A ball round the middle m with the radius R */
  seen({ m, R }) { const a = this.e.vp.elements, [x, y, z] = m, w = a[3] * x + a[7] * y + a[11] * z + a[15]; if (w < -R) return false; const k = R * 4 + Math.max(w, 0) * 1.05; return Math.abs(a[0] * x + a[4] * y + a[8] * z + a[12]) < k && Math.abs(a[1] * x + a[5] * y + a[9] * z + a[13]) < k; }
  /** Moves the flags of a place on by dt seconds at the moment t */
  blow(p, t, dt) { const { wind } = this, a0 = Math.atan2(wind.y, wind.x); for (let i = 0; i < p.list.length; i++) { const c = p.list[i], at = airTime(t, c.x, c.y), v = wind.speed(at) * (0.9 + 0.2 * gust(at * 2.7 + c.seed * 31)); c.move(dt, v, a0 + wind.swing(at + c.seed * 0.37), this.soak.value); } }
  /** Lets a place blow for some seconds at once, so that it is never seen to start */
  settle(p, t, s = SETTLE) { for (let q = s; q > 0; q -= 0.05) this.blow(p, t - q, 0.05); }
  put(p) { const d = this.data; for (let i = 0; i < p.list.length; i++) { const c = p.list[i], s = c.p; for (let k = 0, o = c.row * PX * PY * 4, n = c.n; k < n; k++, o += 4) { d[o] = s[k * 3]; d[o + 1] = s[k * 3 + 1]; d[o + 2] = s[k * 3 + 2]; } } this.tex.needsUpdate = true; }
  update(w, ms) {
    const t = ms / 1000, [x, y, z] = w.eye; this.wind.follow(Math.min(Math.max(t - (this.t ?? t), 0), 0.2)); this.t = t; this.soak.value = this.wind.soak; this.near = 1e9;
    for (let i = 0; i < this.places.length; i++) {
      const p = this.places[i], D = Math.hypot(p.m[0] - x, p.m[1] - y, p.m[2] - z), on = !this.off && D < this.far; if (p.on !== on) { p.on = on; this.e.show(p.mesh, on); } if (!on) continue; if (!this.seen(p)) continue; this.near = Math.min(this.near, D);
      if (p.t == null) this.settle(p, t); else if (t > p.t) this.blow(p, t, t - p.t); p.t = t; this.put(p);
    }
  }
}
