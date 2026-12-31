// A block drawn as a scheme: walls and floors like glass, the lift shafts inside, and the lift of one entrance on its way between the floors.
// The real block steps aside meanwhile (`uXray` in facadeGL.js). Floors and entrances are those of the map; where the shaft stands behind an entrance is assumed.
import * as THREE from 'three';
import { material, geometry, U } from '../gfx/common.js';
import { hash, hex, clamp, lerp } from '../util.js';

const lin = (c) => hex(c).map((v) => v * v * (v * (v * 0.305306011 + 0.682171111) + 0.012522878));
/** How a lift goes: floors a second, how often it stops on the way (of trips), whether it goes at all */
export const GAIT = [{ v: 1.15, jam: 0 }, { v: 0.62, jam: 0 }, { v: 0.62, jam: 0.6 }, { v: 0, jam: 0 }];
const SIZE = 1.6, CAR = 2.7, OPEN = 2.1; /* wider than life, so that it can be seen from afar; the height is true */

/** The shaft behind an entrance: in the middle of a tower, else a few metres inside the wall. Also the way out, to look from there */
export function shaft(b, g) {
  const R = b.rings[0]; let best = 1e9, n = [0, 1]; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 1) continue; const k = clamp(((g[0] - p[0]) * dx + (g[1] - p[1]) * dy) / (L * L), 0, 1), D = Math.hypot(p[0] + dx * k - g[0], p[1] + dy * k - g[1]); if (D < best) { best = D; n = [dy / L, -dx / L]; } }
  if (within(R, g[0] + n[0] * 2.5, g[1] + n[1] * 2.5)) n = [-n[0], -n[1]]; const tower = (b.info.stairs || 1) === 1 && b.floors > 10 && within(R, b.cx, b.cy), t = Math.min(4.6, (b.deep || 12) * 0.38); return { x: tower ? b.cx : g[0] - n[0] * t, y: tower ? b.cy : g[1] - n[1] * t, n };
}
const within = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };

/** The way of a lift, a step at a time: where it is (in floors, 0 the lowest), how far its door is open, and whether it is stuck */
export class Trip {
  constructor(floors, state = 0, seed = 1) { this.top = floors - 1; this.g = GAIT[state]; this.state = state; this.seed = seed; this.i = 0; this.at = this.g.v ? 0 : Math.min(3.45, this.top - 0.55); this.door = this.g.v ? 1 : 0; this.wait = 0.7; this.stuck = !this.g.v; this.from = this.to = 0; this.k = 1; }
  go() { let f; do f = this.from ? (hash(this.seed + this.i * 7) < 0.55 ? 0 : 1 + Math.floor(hash(this.seed + this.i * 13 + 5) * this.top)) : 1 + Math.floor(hash(this.seed + ++this.i * 11) * this.top); while (f === this.from && ++this.i); this.i++; this.to = Math.min(f, this.top); this.k = 0; this.len = Math.max((Math.abs(this.to - this.from) + 0.9) / this.g.v, 0.8); this.jam = hash(this.seed + this.i * 17) < this.g.jam ? 0.35 + hash(this.i * 3 + this.seed) * 0.3 : 2; }
  step(dt) {
    if (!this.g.v) return this; if (this.wait > 0) { this.wait -= dt; if (this.stuck) { if (this.wait <= 0) this.stuck = false; } else this.door = clamp(this.door + (this.wait > 0.75 ? dt : -dt) * 1.5, 0, 1); if (this.wait <= 0 && this.k >= 1) { this.door = 0; this.go(); } return this; }
    this.k = Math.min(this.k + dt / this.len, 1); if (this.k > this.jam) { this.jam = 2; this.stuck = true; this.wait = 2.2; } const e = this.k * this.k * (3 - 2 * this.k); this.at = lerp(this.from, this.to, e); if (this.k >= 1) { this.at = this.from = this.to; this.wait = 2.6; } return this;
  }
}

const VS = `in vec3 position; in vec4 aU, aC; in float aM; out vec3 vP; out vec4 vU, vC; flat out float vM; uniform vec4 uLift; uniform vec2 uDoor; void main(){ vP = position; vU = aU; vC = aC; vM = aM; int m = int(aM+.5); if (m == 1 || m == 5) vP.z += uLift.z; else if (m == 2) vP.z += uLift.w-uLift.z; else if (m == 3) vP.z = mix(uLift.z+${CAR.toFixed(1)}, vP.z, aU.x); if (m == 5) vP.xy += aU.xy*uDoor.x; gl_Position = uVP*vec4(vP,1.); }`;
// 0 wall of the block (along, up, length, floor height), 4 a floor; 1 car, 5 its door, 2 counterweight, 3 rope, 6 frame of the shaft
const FS = `in vec3 vP; in vec4 vU, vC; flat in float vM; out vec4 o; uniform vec4 uLift; uniform vec2 uDoor; uniform vec3 uCarC; uniform float uK;
float line(float x, float w){ float p = max(fwidth(x),.001); return (1.-smoothstep(w,w+p*1.4,x))*min(1.,w*2.2/p+.25); }
void main(){ int m = int(vM+.5); float g = flat_(), a = vC.a, near = exp(-distance(vP, vec3(uLift.xy, uLift.z+1.4))*.13); vec3 c = vC.rgb;
  if (m == 0) { float f = abs(fract(vU.y/vU.w+.5)-.5)*vU.w, n = max(1.,floor(vU.z/3.3+.5)), s = vU.z/n, w = abs(fract(vU.x/s+.5)-.5)*s; float e = max(line(f,.07), line(w,.03)*.35); e = max(e, line(min(vU.x,vU.z-vU.x),.12)); vec3 v = normalize(vP-uCam); a = mix(a, .8, e); c = mix(c, vec3(.75,.9,1.), e*.8)+uCarC*near*.5; a += near*.22; }
  else if (m == 4) { c += uCarC*near*1.1; a += near*.4; } else if (m == 1 || m == 5) { c = uCarC*vC.rgb; } o = vec4(fog(c*g*(m == 1 || m == 5 ? 1.75 : 1.25),vP), clamp(a,0.,1.)*uK); }`;

export class LiftView {
  constructor(e) { this.e = e; this.u = { uLift: { value: new THREE.Vector4() }, uDoor: { value: new THREE.Vector2() }, uCarC: { value: new THREE.Vector3(1, 1, 1) }, uK: { value: 0 } }; this.m = []; this.of = null; }
  get live() { return !!this.of; }
  /** The floor the lift is on, counted from one */
  get floor() { return this.of ? Math.round(this.trip.at) + 1 : 0; }
  /** b: the block, gate: number of the entrance, state: how the lift goes (GAIT), color of the car; nothing puts the block back */
  set(b, gate, state = 0, color = '#36c27a') {
    const key = b ? `${b.id}/${gate}` : null; if (key && key === this.of) { if (this.trip.state !== state) this.trip = new Trip(b.floors, state, b.id + gate); this.u.uCarC.value.set(...lin(color)); return; }
    if (!b && !this.of) return; for (const m of this.m) { this.e.scene.remove(m); m.geometry.dispose(); } this.m = []; this.of = key; U.uXray.value = b ? b.id : -1; this.e.sh.invalidate(); this.e.dirty = true; if (!b) return;
    const all = (b.info.gates || []).filter((g) => !g[3]), G = all.find((g) => g[2] === gate) || all[0] || [b.cx, b.cy, 1], S = shaft(b, G), base = b.zg + (b.plinth || 0), fh = (b.zt - base) / b.floors, top = b.zt + 1.6; Object.assign(this, { base, fh }); this.trip = new Trip(b.floors, state, b.id + gate); this.u.uCarC.value.set(...lin(color)); this.u.uLift.value.set(S.x, S.y, base, top - CAR - 1); this.u.uK.value = 0;
    this.glass(b, base, fh); this.works(S, base, top, G); const T = all.filter((g) => g !== G).map((g) => shaft(b, g)); if (T.length) this.frames(T, base, top, 0.22, 23, true); this.tick(0, true);
  }
  put(P, order, deep) { const { p, u, c, m, i } = P; this.m.push(this.e.add(geometry({ position: [new Float32Array(p), 3], aU: [new Float32Array(u), 4], aC: [new Float32Array(c), 4], aM: [new Float32Array(m), 1] }, new (p.length > 196605 ? Uint32Array : Uint16Array)(i)), (this.mats ??= {})[deep] ??= material(VS, FS, this.u, { transparent: true, depthWrite: false, depthTest: deep, side: THREE.DoubleSide }), { order, cull: false })); }
  glass(b, base, fh) {
    const P = pile(), W = [...lin('#86b7e6'), 0.13], F = [...lin('#a9cdf0'), 0.07]; for (const R of b.rings) R.forEach((a, i) => { const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]), H = b.zt - base, z0 = b.zg - base; P.quad([[...a.slice(0, 2), b.zg], [q[0], q[1], b.zg], [q[0], q[1], b.zt], [a[0], a[1], b.zt]], [[0, z0, L, fh], [L, z0, L, fh], [L, H, L, fh], [0, H, L, fh]], W, 0); });
    const V = b.rings.map((R) => R.map((p) => new THREE.Vector2(p[0], p[1]))), tri = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)), all = b.rings.flat(); for (let f = 0; f <= b.floors; f++) { const k = P.p.length / 3; for (const p of all) P.dot([p[0], p[1], base + f * fh], [0, 0, 0, 0], f === b.floors ? [...F.slice(0, 3), 0.2] : F, 4); for (const t of tri) P.i.push(...t.map((j) => j + k)); } this.put(P, 22, true);
  }
  /** Uprights and rings of a shaft */
  frames(L, base, top, a, order, bare) {
    const P = pile(), C = [...lin('#dcecff'), a], w = 1.25 * SIZE, r = 0.07 * SIZE; for (const S of L) { const [nx, ny] = S.n, at = (u, v) => [S.x + -ny * u + nx * v, S.y + nx * u + ny * v]; for (const [u, v] of [[-w, -w], [w, -w], [w, w], [-w, w]]) P.box(at, u - r, v - r, base - 1, u + r, v + r, top, C, 6); for (let z = bare ? top - 1.6 : base; z < top + 0.1; z += this.fh) for (const [u0, v0, u1, v1] of [[-w, -w, w, -w], [w, -w, w, w], [-w, w, w, w], [-w, -w, -w, w]]) P.box(at, Math.min(u0, u1) - r, Math.min(v0, v1) - r, z - r, Math.max(u0, u1) + r, Math.max(v0, v1) + r, z + r, C, 6); } this.put(P, order, false);
  }
  /** The lift itself: car with two leaves of a door, ropes, counterweight, engine room */
  works(S, base, top, G) {
    this.frames([S], base, top, 0.85, 24); const P = pile(), [nx, ny] = S.n, k = SIZE, at = (u, v) => [S.x + -ny * u + nx * v, S.y + nx * u + ny * v], g = (v, a = 1) => [v, v, v, a], w = 0.95 * k; P.box(at, -0.35 * k, -1.12 * k, base + 0.6, 0.35 * k, -1.0 * k, base + 2.6, [...lin('#9fb0bd'), 1], 2);
    for (const u of [-0.12, 0.12]) P.box(at, u - 0.03, -0.04, top - 0.4, u + 0.03, 0.04, top - 0.4, [...lin('#f2f6fa'), 0.9], 3, true); P.box(at, -0.7 * k, -0.45 * k, top - 0.5, 0.7 * k, 0.45 * k, top + 0.5, [...lin('#c9d6e0'), 0.95], 6);
    P.box(at, -w, -w, 0.12, w, w, CAR, g(1), 1); /* the light inside, then the leaves before it */ P.wall(at, -OPEN / 4 * k, OPEN / 4 * k, w + 0.03, 0.25, 2.4, [2.2, 2.0, 1.55, 1], 1, [0, 0]); for (const s of [-1, 1]) P.wall(at, s < 0 ? -OPEN / 4 * k : 0.02, s < 0 ? -0.02 : OPEN / 4 * k, w + 0.06, 0.25, 2.4, g(0.55), 5, [-ny * s * 0.5 * k, nx * s * 0.5 * k]); this.put(P, 25, false);
    /* the way in, on the ground */ const Q = pile(), A = [G[0] + nx * 3, G[1] + ny * 3], c = [...lin('#ffffff'), 0.5], x = [-ny * 0.12, nx * 0.12]; Q.quad([[A[0] - x[0], A[1] - x[1], base + 0.1], [A[0] + x[0], A[1] + x[1], base + 0.1], [S.x + x[0], S.y + x[1], base + 0.1], [S.x - x[0], S.y - x[1], base + 0.1]], null, c, 6); this.put(Q, 23, false);
  }
  /** dt in milliseconds; still: the lift stands where it is */
  tick(dt, still) {
    if (!this.of) return; const { u, trip } = this; if (still) { u.uK.value = 1; if (trip.g.v && trip.k >= 1 && !trip.from) { trip.at = trip.from = Math.min(4, trip.top); trip.door = 0.6; } } else { u.uK.value = Math.min(u.uK.value + dt / 420, 1); trip.step(Math.min(dt, 80) / 1000); }
    u.uLift.value.z = this.base + trip.at * this.fh; u.uDoor.value.set(trip.door, 0); this.e.dirty = true;
  }
}
/** Corners and faces gathered for one draw */
function pile() {
  const P = { p: [], u: [], c: [], m: [], i: [] }; P.dot = (p, u, c, m) => { P.p.push(...p); P.u.push(...u); P.c.push(...c); P.m.push(m); };
  P.quad = (q, u, c, m) => { const k = P.p.length / 3; q.forEach((p, i) => P.dot(p, u?.[i] || [0, 0, 0, 0], c, m)); P.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  P.box = (at, u0, v0, z0, u1, v1, z1, c, m, rope) => { const q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => at(u, v)), sh = (k) => [c[0] * k, c[1] * k, c[2] * k, c[3]]; q.forEach((a, i) => { const b = q[(i + 1) % 4]; P.quad([[...a, z0], [...b, z0], [...b, z1], [...a, z1]], rope ? [[0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0]] : null, sh([0.62, 0.8, 1, 0.8][i]), m); }); if (!rope) for (const z of [z0, z1]) P.quad(q.map((a) => [...a, z]), null, sh(z === z1 ? 1.15 : 0.5), m); };
  P.wall = (at, u0, u1, v, z0, z1, c, m, slide) => P.quad([[...at(u0, v), z0], [...at(u1, v), z0], [...at(u1, v), z1], [...at(u0, v), z1]], Array(4).fill([...slide, 0, 0]), c, m); return P;
}
