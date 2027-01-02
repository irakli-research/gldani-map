// Shops behind real glass. All panes are one mesh that is always there; from afar it shows the made-up rooms that other windows show. The rooms themselves are built
// a little at a time when somebody comes near, the panes clear once they stand, and they are let go again farther off. What stands where: place.js.
import * as THREE from 'three';
import { HEAD, U, geometry, material, once, plain, tier } from '../gfx/common.js';
import { again, job, typed, warm, work } from '../porches/ahead.js';
import { clamp, smooth } from '../util.js';
import { Crew } from './crew.js';
import { SHEET } from './goods.js';
import { Room } from './kit.js';
import { behind, own } from './chains.js';
import { DEPTH, FS, HOLE_FS, HOLE_VS, LATE, MOST, PANE_FS, PANE_VS, VS } from './look.js';
import { SHOPS } from './place.js';
import { MAKE } from './rooms.js';
import { WORDS } from './market.js';
import { fill } from './stock.js';
import { Musician } from './musician.js';

/** Metres from the house: up to which its rooms are on show, are begun, are kept; people behind the glass can be made out up to SEEN */
const SHOW = tier.lean ? 60 : 120, BEGIN = SHOW + 35, KEEP = SHOW + 90, SEEN = tier.lean ? 45 : 95, CLEAR = { side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, depthWrite: false };
/** The rooms of a shop as a job: solids, their light, the arrays for the graphics card */
export function* build(shop) { const out = []; for (const [i, r] of shop.rooms.entries()) { const k = new Room(r, shop.panes.filter((p) => p[7] === i), shop.zero); yield* MAKE[r.make](k); yield; yield* k.bake(); const T = {}; for (const [n, A, L] of [['position', Float32Array, k.p], ['aN', Int8Array, k.n], ['aCol', Uint8Array, k.c], ['aUv', Float32Array, k.u], ['ix', k.v > 65535 ? Uint32Array : Uint16Array, k.i]]) T[n] = yield* typed(A, L); out.push({ T, L: k.L, g: k.g, v: k.v }); yield; } return out; }
/** Corners of the panes of a shop on the board. list: { p, n, u, s, i } */
export function glaze(list, shop, no, { x, y, z, a }, ground) {
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c]; for (const [x0, y0, x1, y1, z0, z1, n] of shop.panes) { const [ax, ay] = at(x0, y0), [bx, by] = at(x1, y1), l = Math.hypot(bx - ax, by - ay), N = [((by - ay) / l) * 127, (-(bx - ax) / l) * 127, 0, 0], Z0 = z + z0 - shop.zero, Z1 = z + z1 - shop.zero, foot = Math.max(Z0 - ground(ax + N[0] / 60, ay + N[1] / 60), 0.1), i = list.p.length / 3; for (const [px, py, pz, u, v] of [[ax, ay, Z0, 0, 0], [bx, by, Z0, l, 0], [bx, by, Z1, l, z1 - z0], [ax, ay, Z1, 0, z1 - z0]]) { list.p.push(px, py, pz); list.n.push(...N); list.u.push(u, v); list.s.push(no, l / n, z1 - z0, foot); } list.i.push(i, i + 1, i + 2, i, i + 2, i + 3); } return list;
}
/** The frame of a window with four wings, and the edge of the wall round it: solid pieces of the same mesh. aS: a kind of its own and the colour */
export function casement(list, { hole: [x0, z0, x1, z1] }, { x, y, z, a }) {
  const c = Math.cos(a), s = Math.sin(a), WALL = [0.60, 0.56, 0.49], FRAME = [0.80, 0.79, 0.76], face = (P, n, col, ao = 1) => { const i = list.p.length / 3; for (const [u, v, h] of P) { list.p.push(x + u * c - v * s, y + u * s + v * c, z + h); list.n.push((n[0] * c - n[1] * s) * 127, (n[0] * s + n[1] * c) * 127, n[2] * 127, 0); list.u.push(ao, 0); list.s.push(MOST + 1, ...col); } list.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const Y = 0.05, G = 0.084, ring = ([a0, b0, a1, b1], y0, y1, col, ao) => { face([[a0, y0, b0], [a1, y0, b0], [a1, y1, b0], [a0, y1, b0]], [0, 0, 1], col, ao); face([[a0, y0, b1], [a1, y0, b1], [a1, y1, b1], [a0, y1, b1]], [0, 0, -1], col, ao * 0.7); face([[a0, y0, b0], [a0, y1, b0], [a0, y1, b1], [a0, y0, b1]], [1, 0, 0], col, ao); face([[a1, y0, b0], [a1, y1, b0], [a1, y1, b1], [a1, y0, b1]], [-1, 0, 0], col, ao); };
  ring([x0, z0, x1, z1], 0, Y, WALL, 0.8); const w = (x1 - x0) / 4, f = 0.05; for (let i = 0; i < 4; i++) ring([x0 + i * w + f * (i ? 0.6 : 1), z0 + f, x0 + (i + 1) * w - f * (i < 3 ? 0.6 : 1), z1 - f], Y, G, FRAME, 0.7);
  const front = (a0, b0, a1, b1) => face([[a0, Y, b0], [a1, Y, b0], [a1, Y, b1], [a0, Y, b1]], [0, -1, 0], FRAME); front(x0, z0, x1, z0 + f); front(x0, z1 - f, x1, z1); front(x0, z0 + f, x0 + f, z1 - f); front(x1 - f, z0 + f, x1, z1 - f); for (let i = 1; i < 4; i++) front(x0 + i * w - f * 0.6, z0 + f, x0 + i * w + f * 0.6, z1 - f);
  const S = 0.05; face([[x0 - 0.04, -S, z0 + 0.006], [x1 + 0.04, -S, z0 + 0.006], [x1 + 0.04, Y, z0 + 0.012], [x0 - 0.04, Y, z0 + 0.012]], [0, 0, 1], [0.62, 0.63, 0.64]); face([[x0 - 0.04, -S, z0 - 0.024], [x1 + 0.04, -S, z0 - 0.024], [x1 + 0.04, -S, z0 + 0.006], [x0 - 0.04, -S, z0 + 0.006]], [0, -1, 0], [0.62, 0.63, 0.64]); return list;
}
const mesh = (l, sphere) => geometry({ position: [new Float32Array(l.p), 3], aN: [new Int8Array(l.n), 4, true], aUv: [new Float32Array(l.u), 2], aS: [new Float32Array(l.s), 4] }, new Uint16Array(l.i), sphere);

export class Inside {
  constructor(w) {
    this.w = w; const e = (this.e = w.e); this.hour = 12; this.season = 'cold'; this.shops = []; const G = { p: [], n: [], u: [], s: [], i: [] }, v4 = () => [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()];
    for (const b of w.model.list) for (const shop of SHOPS) if ((shop.osm ? b.osm === shop.osm && b.room : b.model?.form === shop.form) && this.shops.length < MOST) { const m = shop.osm ? b.room : b.model, no = this.shops.length, xs = shop.panes.flatMap((p) => [p[0], p[2]]), ys = shop.panes.flatMap((p) => [p[1], p[3]]), box = [Math.min(...xs), Math.min(...ys), Math.min(...shop.panes.map((p) => p[4])), Math.max(...xs), Math.max(...ys), Math.max(...shop.panes.map((p) => p[5]))]; glaze(G, shop, no, m, w.d.ground); if (shop.hole) casement(G, shop, m); this.shops.push({ no, b, shop, m, box, D: 1e9, job: null, rooms: null, clear: 0 }); }
    if (!tier.lean) for (const { f, shop } of [...(w.shops?.list || []).map((f) => ({ f, shop: behind(f, f.m) })), ...w.model.list.map(own)].filter((q) => q?.shop)) { const [x0, y0, x1, y1, z0, z1] = shop.panes.reduce((q, p) => q.map((v, i) => (i < 2 || i === 4 ? Math.min(v, p[i]) : Math.max(v, p[i])))); this.shops.push({ no: -1, id: this.shops.length, b: f.b, f, shop, m: { x: f.x, y: f.y, z: f.z, a: f.a }, box: [x0, y0, z0, x1, y1, z1], D: 1e9, job: null, rooms: null, clear: 0 }); }
    this.u = { uClear: { value: new Array(MOST).fill(0) }, uShopLit: { value: new Array(MOST).fill(0) }, uLamp: { value: 0.3 } }; const play = new THREE.Vector4(); this.ru = { uLamp: this.u.uLamp, uPlay: { value: play }, uSheet: { value: null }, uSheetK: { value: 1 }, uRoomA: { value: v4() }, uRoomB: { value: v4() }, uRoomC: { value: v4() } }; if (!this.shops.length) return;
    const S = { stencilWrite: true, stencilRef: 1, colorWrite: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 }; this.mark = plain(HEAD + HOLE_VS(false), HEAD + HOLE_FS, U, { ...S, stencilZPass: THREE.ReplaceStencilOp }); this.hole = plain(HEAD + HOLE_VS(true), HEAD + HOLE_FS, U, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, depthFunc: THREE.AlwaysDepth });
    this.glass = material(PANE_VS, PANE_FS, this.u, CLEAR); if (G.p.length) { let x = 0, y = 0, z = 0; const n = G.p.length / 3; for (let i = 0; i < n; i++) { x += G.p[i * 3] / n; y += G.p[i * 3 + 1] / n; z += G.p[i * 3 + 2] / n; } let R = 0; for (let i = 0; i < n; i++) R = Math.max(R, Math.hypot(G.p[i * 3] - x, G.p[i * 3 + 1] - y, G.p[i * 3 + 2] - z)); this.panes = e.add(mesh(G, [x, y, z, R + 1]), this.glass, { order: 12, street: true }); }
    if (this.shops.some((q) => q.f)) { warm(e, this.mark); warm(e, this.hole); this.ware = { ...this.ru, uSheet: { value: null }, uSheetK: { value: 1 } }; }
    const o = { side: THREE.DoubleSide }; this.mat = material(VS, FS, this.ru, o); if (this.ware) this.goodsMat = material(VS, FS, this.ware, { ...o, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }); /* a hall is drawn only where its panes left their mark: its ceiling lies as high as some roofs, and higher than others */ this.dep = plain(HEAD + VS, DEPTH, e.depthUniforms(), o); warm(e, this.mat, this.dep); this.crew = new Crew(w, this.ru); this.man = this.shops.some((q) => q.shop.make === 'studio') ? new Musician(w, this.ru, play) : null;
  }
  setTime(date, wx) { this.hour = (date.getTime() / 36e5 + 4) % 24; const f = wx?.feels ?? wx?.temp ?? 8 + 18 * U.uSummer.value; if (!this.e?.film || !this.season) this.season = f < 13 ? 'cold' : f > 16 ? 'warm' : this.season; }
  *full(shop) { yield* this.stock(); return yield* build(shop); }
  /** The goods of the supermarkets, painted a row at a time while their first hall is built */
  *stock() {
    if (this.goods) return this.goods; const H = 2048, c = Object.assign(document.createElement('canvas'), { width: 2048, height: H }), g = c.getContext('2d'); for (const o of fill(WORDS).at.values()) { g.save(); g.translate(o.x, o.y); g.beginPath(); g.rect(0, 0, o.w, o.h); g.clip(); o.draw(g, o.w, o.h); g.restore(); yield; }
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 6; once(t); this.goods = this.goods || t; this.ware.uSheet.value = this.goods; return t;
  }
  /** Pictures and words of the rooms, drawn once the first room asks */
  paint() { if (this.ru.uSheet.value) return; let H = 64; while (H < SHEET.foot) H *= 2; const t = new THREE.CanvasTexture(SHEET.paint((w) => Object.assign(document.createElement('canvas'), { width: w, height: H }))); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; once(t); this.ru.uSheet.value = t; this.ru.uSheetK.value = 2048 / H; }
  stand(q) {
    if (!q.f) this.paint(); const { x, y, z, a } = q.m, zero = q.shop.zero; q.rooms = q.job.value.map(({ T, L, g }, i) => {
      const r = q.shop.rooms[i], c = Math.cos(a), s = Math.sin(a), mx = (r.x0 + r.x1) / 2, my = (r.y0 + r.y1) / 2, at = [x + mx * c - my * s, y + mx * s + my * c, z + (r.z0 + r.z1) / 2 - zero, Math.hypot(r.x1 - r.x0, r.y1 - r.y0, r.z1 - r.z0) / 2 + 1], E = new Float32Array([r.z0 - zero, r.z1 - zero, 1, r.hall ? (r.x1 - r.x0) / Math.max(Math.floor((r.x1 - r.x0) / 1.9), 1) : 0]);
      const geo = geometry({ position: [T.position, 3], aN: [T.aN, 4, true], aCol: [T.aCol, 4], aUv: [T.aUv, 2], aLit: [L, 4, true], iA: [new Float32Array([x, y, z, a]), 4, false, true], iB: [new Float32Array([r.x0, r.y0, r.x1, r.y1]), 4, false, true], iE: [E, 4, false, true] }, T.ix, at, 1), solid = this.e.add(geo, q.f ? this.goodsMat : this.mat, { depth: q.f ? null : this.dep /* the closed wall before a hall keeps the sun out already */, maps: [true, false, false], order: q.f ? LATE + 2 : 3 }); if (q.f) this.e.holes.add(solid);
      let panes = null; if (g.i.length) { const P = [], N = []; for (let j = 0; j < g.p.length; j += 3) { P.push(x + g.p[j] * c - g.p[j + 1] * s, y + g.p[j] * s + g.p[j + 1] * c, z + g.p[j + 2]); const k = (j / 3) * 4; N.push(g.n[k] * c - g.n[k + 1] * s, g.n[k] * s + g.n[k + 1] * c, g.n[k + 2], 0); } panes = this.e.add(mesh({ p: P, n: N, u: g.u, s: Array.from({ length: P.length / 3 }, () => [MOST, 1, 1, 0]).flat(), i: g.i }, at), this.glass, { order: 11 }); }
      return { r, solid, panes, E, lit: 1 };
    }); q.job = null; if (!q.f) return; const G = glaze({ p: [], n: [], u: [], s: [], i: [] }, q.shop, 100, q.m, this.w.d.ground), g = mesh(G, [q.m.x, q.m.y, q.m.z + 1.5, q.f.w / 2 + 3]), o = { cull: true }; q.glass = [this.e.add(g, this.mark, { ...o, order: LATE }), this.e.add(g, this.hole, { ...o, order: LATE + 1 }), this.e.add(g, this.glass, { ...o, order: 12 })]; for (const m of q.glass) this.e.holes.add(m);
  }
  drop(q) { if (q.glass) { for (const m of q.glass) { this.e.remove(m); this.e.holes.delete(m); } q.glass[0].geometry.dispose(); q.glass = null; } for (const { solid, panes } of q.rooms || []) for (const m of [solid, panes]) if (m) { this.e.remove(m); this.e.holes.delete(m); m.geometry.dispose(); } q.rooms = null; q.job = null; q.clear = 0; }
  update(w, t) {
    if (!this.shops.length) return; const { e, hour: h, u } = this, dt = clamp((t - (this.t ?? t)) / 1000, 0, 0.25), [ex, ey, ez] = w.eye, near = e.q.near, y = w.city.u.uYear.value; this.t = t; u.uLamp.value = (0.25 + 0.40 * U.uNight.value) / (e.sky.open || 1); const on = [], dark = Math.round(16 * smooth(0.08, 0.35, U.uNight.value)) / 16; let any = false, home = null;
    for (const q of this.shops) {
      const { m, box: B, shop } = q, c = Math.cos(m.a), s = Math.sin(m.a), dx = ex - m.x, dy = ey - m.y, lx = dx * c + dy * s, ly = dy * c - dx * s, lz = ez - m.z + shop.zero, out = (v, a, b) => Math.max(a - v, 0, v - b), D = (q.D = Math.hypot(out(lx, B[0], B[3]), out(ly, B[1], B[4]), out(lz, B[2], B[5]))), stands = y > 9000 || y >= (q.b.yr || 0) + 0.9; any ||= stands && !q.f; const off = this.off || !stands || (q.f && !q.f.own && w.shops.off);
      if (off || D > KEEP * near) { if (q.rooms || q.job) this.drop(q); } else if (!q.rooms && D < BEGIN * near) { q.job ??= job(q.f ? this.full(shop) : build(shop)); if (work(q.job, e, t, D < SHOW * near)) { this.stand(q); q.fresh = !q.f; } else if (D < SHOW * near) again(e); }
      const show = !!q.rooms && D < SHOW * near, want = show ? 1 : 0; if (q.clear !== want) { q.clear = t === this.first || this.still ? want : clamp(q.clear + (want ? 1 : -1) * Math.max(dt, 0.016) * 1.7); again(e); } const vis = q.clear > 0; if (q.no >= 0) u.uClear.value[q.no] = q.clear; else if (q.glass) { const k = 100 + q.clear, A = q.glass[0].geometry.attributes.aS; if (Math.abs(A.array[0] - k) > 1e-4) { for (let i = 0; i < A.array.length; i += 4) A.array[i] = k; A.needsUpdate = true; } for (const m of q.glass) e.show(m, vis); }
      if (q.rooms) for (const [i, R] of q.rooms.entries()) { const [a, b] = R.r.lit, lit = q.f && !q.f.own ? (w.shops.open(q.f) ? 1 : 0.10) : shop.home ? -(0.001 + dark) : h >= a && h < b ? 1 : 0.10; if (lit !== R.lit || R.E[2] !== lit) { R.lit = R.E[2] = lit; R.solid.geometry.attributes.iE.needsUpdate = true; } e.show(R.solid, vis); if (R.panes) e.show(R.panes, vis && D < 60 * near); if (vis && shop.home) home = q; else if (vis) on.push({ D, key: (q.id ?? q.no) * 10 + i, room: R.r, place: m, zero: shop.zero, hours: shop.hours, lit }); }
      const [a, b] = shop.rooms[0].lit; if (q.no >= 0) u.uShopLit.value[q.no] = shop.home ? -(0.001 + dark) : h >= a && h < b ? 1 : 0.10; if (vis && q.fresh) { q.fresh = false; const k = e.sh.c; if (k?.[0]) k[0].key = ''; else e.sh.invalidate(); e.dirty = true; }
    }
    if (this.panes) e.show(this.panes, any); on.sort((a, b) => a.D - b.D); on.length = Math.min(on.length, 3); const { uRoomA: A, uRoomB: B, uRoomC: C } = this.ru; for (let i = 0; i < 3; i++) { const o = on[i]; if (!o) { C.value[i].set(1e6, 1e6, 0, 0); continue; } const { room: r, place: m, zero } = o; A.value[i].set(m.x, m.y, Math.cos(m.a), Math.sin(m.a)); B.value[i].set(r.x0, r.y0, r.x1, r.y1); C.value[i].set(m.z + r.z0 - zero, m.z + r.z1 - zero, o.lit, 0); }
    if (on.length && on[0].D < SEEN * near && w.crowd.on) this.crew.update(on, h, this.season, dt); else this.crew.hide(); if (home && home.D < SEEN * near) this.man?.update(home, home.D, dark, t); else this.man?.hide();
  }
  get near() { return Math.min(this.crew?.near ?? 1e9, this.man?.near ?? 1e9); }
}
