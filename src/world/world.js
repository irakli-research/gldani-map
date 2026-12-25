// The 3D district: loads the data, builds every part and keeps them in step with the camera, the clock and the weather.
import * as THREE from 'three';
import { Engine } from '../gfx/engine.js';
import { U } from '../gfx/common.js';
import { Ground } from './ground.js';
import { buildContext } from './context.js';
import { buildBuildings } from './buildings.js';
import { City } from './city.js';
import { Trees } from './trees.js';
import { Fields } from './fields.js';
import { Props } from './props.js';
import { Fleet } from './fleet.js';
import { Water } from './water.js';
import { sunAt, moonAt } from '../sky.js';
import { clamp, smooth } from '../util.js';

const texture = async (url) => { const img = await createImageBitmap(await (await fetch(url)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
/** Day of the year to "how green is it": 0 bare winter, 1 full summer (Tbilisi) */
export const greenness = (d) => { const m = d.getUTCMonth() + (d.getUTCDate() - 1) / 30.5; return m < 6 ? smooth(2.6, 4.3, m) : 1 - smooth(9.4, 11.1, m); };

export class World {
  constructor(canvas, { d, st, ctx, blocks, transport }, opt = {}) { this.e = new Engine(canvas, opt); Object.assign(this, { d, st, ctx, blocks, transport }); this.view = { x: 145, y: 60, z: 40, dist: 2600, az: 200, el: 38 }; this.date = new Date(); this.wx = null; this.eye = [0, 0, 0]; }
  async build(step = () => {}) {
    const { d, st, ctx, e } = this, pause = () => new Promise((r) => setTimeout(r)); step(0.05); const [near, far, nearW, farW] = await Promise.all(['near-summer', 'far-summer', 'near-winter', 'far-winter'].map((n) => texture(`./data/ctx-${n}.webp`))); step(0.25); this.around = buildContext(e, d, ctx, { near, far, nearW, farW }); await pause(); step(0.35);
    this.ground = new Ground(e, d, st, ctx, { near }); await pause(); step(0.55); const D = d.streetDist || (() => 99); this.model = buildBuildings(d, this.blocks, D); await pause(); step(0.75); this.city = new City(e, this.model); await pause(); step(0.82); this.trees = new Trees(e, d, st); await pause(); step(0.88); this.fields = new Fields(e, d, this.model.list, st); this.props = new Props(e, d, st, this.model, this.transport); await pause(); step(0.94); this.water = new Water(e, d); this.parts = [this.trees, this.props, this.water]; await pause(); return this;
  }
  /** Everything that follows from the moment and the weather */
  setTime(date, wx) {
    this.date = date; this.wx = wx; const sun = sunAt(date), moon = moonAt(date), g = greenness(date); U.uSummer.value = g; if (window.__ctxU) window.__ctxU.uMix.value = g; const h = (date.getTime() / 36e5 + 4) % 24, ev = h < 5 ? 0.06 : h < 7 ? 0.06 + (h - 5) * 0.14 : h < 9 ? 0.34 : h < 16 ? 0.15 : h < 22.5 ? 0.3 + 0.32 * smooth(16, 19.5, h) : 0.62 - 0.54 * smooth(22.5, 25, h); U.uLit.value = ev;
    U.uWet.value = clamp((wx?.rain || 0) > 0.05 ? 1 : (wx?.wet || 0)); U.uSnow.value = clamp(wx?.snow || 0); this.water?.set(wx); this.e.light({ sun, moon }, wx || { cloud: 20 }, this.d.meta.bearing); if (Math.abs(g - (this.g ?? g)) > 0.03 || this.g == null) { this.g = g; this.ground?.refresh(); }
  }
  place() {
    const v = this.view, a = (v.az * Math.PI) / 180, el = (v.el * Math.PI) / 180, c = Math.cos(el) * v.dist, eye = [v.x + Math.sin(a) * c, v.y + Math.cos(a) * c, v.z + Math.sin(el) * v.dist]; const g = this.gz(eye[0], eye[1]) + 1.6; if (eye[2] < g) eye[2] = g; this.eye = eye; const near = clamp(Math.min(v.dist * 0.04, (eye[2] - g + 1.7) * 0.4), 0.15, 60); this.e.look(eye, [v.x, v.y, v.z], near); return this;
  }
  fleetFor(routes) { this.fleet = new Fleet(this.e, this.d, routes, this.transport); return this.fleet; }
  gz(x, y) { const m = this.d.meta; return x > m.x0 && x < m.x1 && y > m.y0 && y < m.y1 ? this.d.ground(x, y) : this.ctx.ground ? this.ctx.ground(x, y) : 40; }
  frame(t, force) {
    const { e, view: v } = this; e.resize(); this.place(); const dx = v.x - this.eye[0], dy = v.y - this.eye[1], L = Math.hypot(dx, dy) || 1, high = this.eye[2] - v.z; this.ground.update(this.eye, [dx / L, dy / L], L, high, force); this.city.update(this.eye, e.q.near); const f = Math.min(L, 40 + high * 1.6); e.focus = [this.eye[0] + (dx / L) * f, this.eye[1] + (dy / L) * f, v.z]; e.fr = clamp(high * 0.75 + 45, 60, 1100); for (const p of this.parts || []) p.update?.(this, t); e.render(t);
  }
}
