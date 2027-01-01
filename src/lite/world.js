// What the marks, cards, panels and layers ask of the world, answered by the light scene. The full map has src/world/world.js in this place.
// Distances are counted as if the eye stood where the wide lens of the full map would need it, so every size and threshold of the marks fits both maps.
import { clamp, hex } from '../util.js';
import { picture, texture } from './gl.js';
import { FAR, WIDE } from './scene.js';
import { Marks } from '../ui/marks.js';

/** Lines on the ground with the one call the layers know: set(lines, { color, width, px, side, flow, alpha }) */
export class Strip {
  constructor(scene, name, o = {}) { Object.assign(this, { scene, name, o }); }
  set(lines, o = {}) { const q = { ...o, ...this.o }; this.scene.strip(this.name, lines, { ...q, flow: false, dash: q.flow === 2 ? 16 : 0 }); } // flow 2 marks what is only planned
}
const ring = (x, y, r, n = 48) => [Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r])];

export class LiteWorld {
  constructor(scene, D) {
    const d = (this.d = scene.d), none = () => {}, off = { on: false, at: () => null, tip: none, voice: { on: false } }; this.scene = scene; this.view = scene.view; this.model = scene.model; this.blocks = D.blocks; this.e = Object.create(scene.e, { cam: { value: { fov: WIDE, matrixWorld: scene.e.cam.matrixWorld } }, dirty: { get: () => scene.dirty, set: (v) => (scene.dirty = v) } }); this.at = [0, 0, 1];
    this.props = { stops: d.stops.map((s) => ({ x: s[3], y: s[4], z: d.ground(s[3], s[4]) })), halts: { heard: none } }; this.fleet = { drawn: [] }; this.cats = this.dogs = off; this.st = { v_xy: { length: D.trees * 2 } };
    const g = scene.gu, line = new Strip(scene, 'cut', { color: '#d9573f', width: 2.5, px: 3 }), m = d.meta; this.ground = { gu: { ...g, uCut: { value: { set: (a, b, pos, on) => line.set(on ? [a ? [[pos, m.y0], [pos, m.y1]] : [[m.x0, pos], [m.x1, pos]]].map((l) => this.inside(l)) : null) } } }, setTint: none };
    this.fields = { max: 0, hrs: null, top: (x, y) => scene.top(x, y) }; this.city = { u: { uCut: { value: { set: none } } }, years: none, paint: (f, dim) => scene.paint(f && ((b) => { const c = f(b); return c ? [...c.slice(0, 3), 0.9] : dim ? [0.93, 0.92, 0.9, 0.5] : null; })), year: (y) => scene.rise(y == null ? null : (b) => clamp((y - b.yr) * 1.6)) };
  }
  /** The part of a line across the board that lies inside its frame */
  inside([a, b]) { const n = 200, P = Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]).filter((p) => this.d.inside(...p)); return P.length > 1 ? [P[0], P.at(-1)] : [a, b]; }
  get eye() { const v = this.view, E = this.scene.eye, o = this.at; o[0] = v.x + (E[0] - v.x) / FAR; o[1] = v.y + (E[1] - v.y) / FAR; o[2] = v.z + (E[2] - v.z) / FAR; return o; }
  gz(x, y) { return this.d.ground(x, y); }
  sees(x, y, z, skip, eye) { return this.scene.sees(x, y, z, skip, eye); }
  open(...a) { return this.scene.open(...a); }
  pick(x, y) { return this.scene.pick(x, y); }
  place() { return this.scene.place(); }
}

/** Textures and lines for the maps over the ground (src/ui/maps.js) */
export const kit = (scene) => { const { gl } = scene; let n = 0; return { picture: (cv, was) => { scene.dirty = true; return picture(gl, cv, was); }, grid: (a, cols, rows) => { scene.dirty = true; return texture(gl, cols, rows, 'r8', { data: a }); }, ribbon: () => new Strip(scene, `map${n++}`) }; };

/** The ring round a chosen spot, and the border of the area in focus */
export class Circle { constructor(scene) { this.line = new Strip(scene, 'ring'); } set(p, color = '#d9573f', r = 6) { this.on = !!p; this.line.set(p ? ring(p[0], p[1], Math.max(r, 4)) : null, { color, width: Math.min(Math.max(r * 0.14, 0.8), 4), px: 3 }); } }
export class Border { constructor(scene, rings) { this.line = new Strip(scene, 'zone', { color: '#d9573f', width: 6, px: 4, alpha: 0.9 }); this.r = rings; this.i = -1; } set(i) { if (i === this.i) return; this.i = i; this.line.set(i < 0 ? null : [[...this.r[i], this.r[i][0]]]); } }

const BODY = { bus: '#2f9b74', mini: '#4f86c0' }, GLASS = '#3d454b', WHITE = '#f7f6f2', PICK = '#d9573f';
/** Buses and minibuses: a box with a band of windows, moving as the live feed says and nowhere else */
export class LiteFleet {
  constructor(scene, info) { this.s = scene; this.info = info; this.drawn = []; this.v = []; }
  kind(v) { return v.mini ? 'transit' : this.info?.routes?.[v.ref]?.model || 'bmc12'; }
  update(list, sel) {
    const out = [], g = this.s.d.ground; for (const v of list) { const kind = this.kind(v), m = this.info?.models?.[kind] || {}, L = m.length || (v.mini ? 6 : 12), W = m.width || 2.5, p = v.path && v.s != null ? v.path.at(v.s - L / 2) : v, z = g(p.x, p.y); out.push({ v, id: v.id, x: p.x, y: p.y, z, a: p.a || 0, L, kind }); this.box(p.x, p.y, z + 0.35, p.a || 0, L, W, (m.height || 3) - 0.35, v.id === sel ? PICK : BODY[v.mini ? 'mini' : 'bus'], g); }
    if (out.length || this.drawn.length) this.s.solid('buses', this.v, { deep: true }); this.v.length = 0; this.drawn = out;
  }
  box(x, y, z, a, L, W, H, col, g) {
    const c = Math.cos(a), s = Math.sin(a), up = (g(x + (c * L) / 2, y + (s * L) / 2) - g(x - (c * L) / 2, y - (s * L) / 2)) / L, at = (u, v, h) => [x + c * u - s * v, y + s * u + c * v, z + up * u + h], K = [[col, 0, 0.42], [GLASS, 0.42, 0.82], [WHITE, 0.82, 1]], l = L / 2, w = W / 2, put = (P, n, k) => { for (const i of [0, 1, 2, 0, 2, 3]) this.v.push(...P[i], ...n, ...k, 1); };
    for (const [q, h0, h1] of K) { const k = hex(q); for (const [u0, v0, u1, v1, nu, nv] of [[-l, -w, l, -w, 0, -1], [l, -w, l, w, 1, 0], [l, w, -l, w, 0, 1], [-l, w, -l, -w, -1, 0]]) put([at(u0, v0, H * h0), at(u1, v1, H * h0), at(u1, v1, H * h1), at(u0, v0, H * h1)], [c * nu - s * nv, s * nu + c * nv, 0], k); } put([at(-l, -w, H), at(l, -w, H), at(l, w, H), at(-l, w, H)], [0, 0, 1], hex(WHITE));
  }
}

/** Marks on white card with a soft shadow. Frosted glass needs the picture behind it a second time, which a phone should not have to pay for */
const DARK = ['rgb(60 54 48 / .25)', 'rgb(60 54 48 / .9)'];
export class CardMarks extends Marks {
  pane(g, T, x, y, w, h, r, a) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; g.beginPath(); g.roundRect(x, y, w, h, r); g.save(); g.shadowColor = 'rgb(50 42 34 / .3)'; g.shadowBlur = 7 * this.k; g.shadowOffsetY = 2 * this.k; g.fillStyle = '#fffefc'; g.fill(); g.restore(); g.globalAlpha = a; g.strokeStyle = 'rgb(60 50 40 / .14)'; g.lineWidth = 1; g.stroke(); }
  pole(g, T, x0, y0, x, y, a, col) { if (y0 - y < 1 || a < 0.01) return; g.globalAlpha = a; g.strokeStyle = col[1] === '#fff' ? DARK[1] : col[1]; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke(); }
  thread(g, T, b, r, a, col, foot) { super.thread(g, T, b, r, a, col[1] === '#fff' ? DARK : col, foot); }
}
