// Shops behind real glass. All panes are one mesh that is always there; from afar it shows the made-up rooms that other windows show. The rooms themselves are built
// a little at a time when somebody comes near, the panes clear once they stand, and they are let go again farther off. What stands where: place.js.
import * as THREE from 'three';
import { HEAD, U, geometry, material, once, plain, tier } from '../gfx/common.js';
import { again, job, typed, warm, work } from '../porches/ahead.js';
import { clamp } from '../util.js';
import { Crew } from './crew.js';
import { SHEET } from './goods.js';
import { Room } from './kit.js';
import { DEPTH, FS, MOST, PANE_FS, PANE_VS, VS } from './look.js';
import { SHOPS } from './place.js';
import { MAKE } from './rooms.js';

/** Metres from the house: up to which its rooms are on show, are begun, are kept; people behind the glass can be made out up to SEEN */
const SHOW = tier.lean ? 60 : 120, BEGIN = SHOW + 35, KEEP = SHOW + 90, SEEN = tier.lean ? 45 : 95, CLEAR = { side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, depthWrite: false };
/** The rooms of a shop as a job: solids, their light, the arrays for the graphics card */
export function* build(shop) { const out = []; for (const [i, r] of shop.rooms.entries()) { const k = new Room(r, shop.panes.filter((p) => p[7] === i), shop.zero); yield* MAKE[r.make](k); yield; yield* k.bake(); const T = {}; for (const [n, A, L] of [['position', Float32Array, k.p], ['aN', Int8Array, k.n], ['aCol', Uint8Array, k.c], ['aUv', Float32Array, k.u], ['ix', k.v > 65535 ? Uint32Array : Uint16Array, k.i]]) T[n] = yield* typed(A, L); out.push({ T, L: k.L, g: k.g, v: k.v }); yield; } return out; }
/** Corners of the panes of a shop on the board. list: { p, n, u, s, i } */
export function glaze(list, shop, no, { x, y, z, a }, ground) {
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c]; for (const [x0, y0, x1, y1, z0, z1, n] of shop.panes) { const [ax, ay] = at(x0, y0), [bx, by] = at(x1, y1), l = Math.hypot(bx - ax, by - ay), N = [((by - ay) / l) * 127, (-(bx - ax) / l) * 127, 0, 0], Z0 = z + z0 - shop.zero, Z1 = z + z1 - shop.zero, foot = Math.max(Z0 - ground(ax + N[0] / 60, ay + N[1] / 60), 0.1), i = list.p.length / 3; for (const [px, py, pz, u, v] of [[ax, ay, Z0, 0, 0], [bx, by, Z0, l, 0], [bx, by, Z1, l, z1 - z0], [ax, ay, Z1, 0, z1 - z0]]) { list.p.push(px, py, pz); list.n.push(...N); list.u.push(u, v); list.s.push(no, l / n, z1 - z0, foot); } list.i.push(i, i + 1, i + 2, i, i + 2, i + 3); } return list;
}
const mesh = (l, sphere) => geometry({ position: [new Float32Array(l.p), 3], aN: [new Int8Array(l.n), 4, true], aUv: [new Float32Array(l.u), 2], aS: [new Float32Array(l.s), 4] }, new Uint16Array(l.i), sphere);

export class Inside {
  constructor(w) {
    this.w = w; const e = (this.e = w.e); this.hour = 12; this.season = 'cold'; this.shops = []; const G = { p: [], n: [], u: [], s: [], i: [] }, v4 = () => [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()];
    for (const b of w.model.list) for (const shop of SHOPS) if (b.model?.form === shop.form && this.shops.length < MOST) { const m = b.model, no = this.shops.length, xs = shop.panes.flatMap((p) => [p[0], p[2]]), ys = shop.panes.flatMap((p) => [p[1], p[3]]), box = [Math.min(...xs), Math.min(...ys), Math.min(...shop.panes.map((p) => p[4])), Math.max(...xs), Math.max(...ys), Math.max(...shop.panes.map((p) => p[5]))]; glaze(G, shop, no, m, w.d.ground); this.shops.push({ no, b, shop, m, box, D: 1e9, job: null, rooms: null, clear: 0 }); }
    this.u = { uClear: { value: new Array(MOST).fill(0) }, uShopLit: { value: new Array(MOST).fill(0) }, uLamp: { value: 0.3 } }; this.ru = { uLamp: this.u.uLamp, uSheet: { value: null }, uSheetK: { value: 1 }, uRoomA: { value: v4() }, uRoomB: { value: v4() }, uRoomC: { value: v4() } }; if (!this.shops.length) return;
    let x = 0, y = 0, z = 0; const n = G.p.length / 3; for (let i = 0; i < n; i++) { x += G.p[i * 3] / n; y += G.p[i * 3 + 1] / n; z += G.p[i * 3 + 2] / n; } let R = 0; for (let i = 0; i < n; i++) R = Math.max(R, Math.hypot(G.p[i * 3] - x, G.p[i * 3 + 1] - y, G.p[i * 3 + 2] - z)); this.glass = material(PANE_VS, PANE_FS, this.u, CLEAR); this.panes = e.add(mesh(G, [x, y, z, R + 1]), this.glass, { order: 12, street: true });
    const o = { side: THREE.DoubleSide }; this.mat = material(VS, FS, this.ru, o); this.dep = plain(HEAD + VS, DEPTH, e.depthUniforms(), o); warm(e, this.mat, this.dep); this.crew = new Crew(w, this.ru);
  }
  setTime(date, wx) { this.hour = (date.getTime() / 36e5 + 4) % 24; const f = wx?.feels ?? wx?.temp ?? 8 + 18 * U.uSummer.value; this.season = f < 13 ? 'cold' : f > 16 ? 'warm' : this.season; }
  /** Pictures and words of the rooms, drawn once the first room asks */
  paint() { if (this.ru.uSheet.value) return; let H = 64; while (H < SHEET.foot) H *= 2; const t = new THREE.CanvasTexture(SHEET.paint((w) => Object.assign(document.createElement('canvas'), { width: w, height: H }))); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; once(t); this.ru.uSheet.value = t; this.ru.uSheetK.value = 2048 / H; }
  stand(q) {
    this.paint(); const { x, y, z, a } = q.m, zero = q.shop.zero; q.rooms = q.job.value.map(({ T, L, g }, i) => {
      const r = q.shop.rooms[i], c = Math.cos(a), s = Math.sin(a), mx = (r.x0 + r.x1) / 2, my = (r.y0 + r.y1) / 2, at = [x + mx * c - my * s, y + mx * s + my * c, z + (r.z0 + r.z1) / 2 - zero, Math.hypot(r.x1 - r.x0, r.y1 - r.y0, r.z1 - r.z0) / 2 + 1], E = new Float32Array([r.z0 - zero, r.z1 - zero, 1, 0]);
      const geo = geometry({ position: [T.position, 3], aN: [T.aN, 4, true], aCol: [T.aCol, 4], aUv: [T.aUv, 2], aLit: [L, 4, true], iA: [new Float32Array([x, y, z, a]), 4, false, true], iB: [new Float32Array([r.x0, r.y0, r.x1, r.y1]), 4, false, true], iE: [E, 4, false, true] }, T.ix, at, 1), solid = this.e.add(geo, this.mat, { depth: this.dep, maps: [true, false, false], order: 3 });
      let panes = null; if (g.i.length) { const P = [], N = []; for (let j = 0; j < g.p.length; j += 3) { P.push(x + g.p[j] * c - g.p[j + 1] * s, y + g.p[j] * s + g.p[j + 1] * c, z + g.p[j + 2]); const k = (j / 3) * 4; N.push(g.n[k] * c - g.n[k + 1] * s, g.n[k] * s + g.n[k + 1] * c, g.n[k + 2], 0); } panes = this.e.add(mesh({ p: P, n: N, u: g.u, s: Array.from({ length: P.length / 3 }, () => [MOST, 1, 1, 0]).flat(), i: g.i }, at), this.glass, { order: 11 }); }
      return { r, solid, panes, E, lit: 1 };
    }); q.job = null;
  }
  drop(q) { for (const { solid, panes } of q.rooms || []) for (const m of [solid, panes]) if (m) { this.e.remove(m); m.geometry.dispose(); } q.rooms = null; q.job = null; q.clear = 0; }
  update(w, t) {
    if (!this.shops.length) return; const { e, hour: h, u } = this, dt = clamp((t - (this.t ?? t)) / 1000, 0, 0.25), [ex, ey, ez] = w.eye, near = e.q.near, y = w.city.u.uYear.value; this.t = t; u.uLamp.value = (0.25 + 0.40 * U.uNight.value) / (e.sky.open || 1); const on = []; let any = false;
    for (const q of this.shops) {
      const { m, box: B, shop } = q, c = Math.cos(m.a), s = Math.sin(m.a), dx = ex - m.x, dy = ey - m.y, lx = dx * c + dy * s, ly = dy * c - dx * s, lz = ez - m.z + shop.zero, out = (v, a, b) => Math.max(a - v, 0, v - b), D = (q.D = Math.hypot(out(lx, B[0], B[3]), out(ly, B[1], B[4]), out(lz, B[2], B[5]))), stands = y > 9000 || y >= (q.b.yr || 0) + 0.9; any ||= stands; const off = this.off || !stands;
      if (off || D > KEEP * near) { if (q.rooms || q.job) this.drop(q); } else if (!q.rooms && D < BEGIN * near) { q.job ??= job(build(shop)); if (work(q.job, e, t, D < SHOW * near)) { this.stand(q); q.fresh = true; } else if (D < SHOW * near) again(e); }
      const show = !!q.rooms && D < SHOW * near, want = show ? 1 : 0; if (q.clear !== want) { q.clear = t === this.first || this.still ? want : clamp(q.clear + (want ? 1 : -1) * Math.max(dt, 0.016) * 1.7); again(e); } u.uClear.value[q.no] = q.clear; const vis = q.clear > 0;
      if (q.rooms) for (const [i, R] of q.rooms.entries()) { const [a, b] = R.r.lit, lit = h >= a && h < b ? 1 : 0.10; if (lit !== R.lit || R.E[2] !== lit) { R.lit = R.E[2] = lit; R.solid.geometry.attributes.iE.needsUpdate = true; } e.show(R.solid, vis); if (R.panes) e.show(R.panes, vis && D < 60 * near); if (vis) on.push({ D, key: q.no * 10 + i, room: R.r, place: m, zero: shop.zero, hours: shop.hours, lit }); }
      const [a, b] = shop.rooms[0].lit; u.uShopLit.value[q.no] = h >= a && h < b ? 1 : 0.10; if (vis && q.fresh) { q.fresh = false; const k = e.sh.c; if (k?.[0]) k[0].key = ''; else e.sh.invalidate(); e.dirty = true; }
    }
    e.show(this.panes, any); on.sort((a, b) => a.D - b.D); on.length = Math.min(on.length, 3); const { uRoomA: A, uRoomB: B, uRoomC: C } = this.ru; for (let i = 0; i < 3; i++) { const o = on[i]; if (!o) { C.value[i].set(1e6, 1e6, 0, 0); continue; } const { room: r, place: m, zero } = o; A.value[i].set(m.x, m.y, Math.cos(m.a), Math.sin(m.a)); B.value[i].set(r.x0, r.y0, r.x1, r.y1); C.value[i].set(m.z + r.z0 - zero, m.z + r.z1 - zero, o.lit, 0); }
    if (on.length && on[0].D < SEEN * near && w.crowd.on) this.crew.update(on, h, this.season, dt); else this.crew.hide();
  }
  get near() { return this.crew?.near ?? 1e9; }
}
