// The directions of the compass round the map: a thin ring on the land about the district and, outside of it, large pale letters that lie on the ground.
// The ring goes round the map as closely as it can, so that a letter comes into the picture early; each letter stands where its true direction leaves the
// map. The letters turn on their spot so that they can be read from every side, and are drawn longer the flatter one looks at them, as writing on a road is.
// The direction one looks in is the clearest. From close by there is no compass: it comes with the view of the whole, the ring first, from the north on.
import * as THREE from 'three';
import { material, geometry, tier } from '../gfx/common.js';
import { finish } from '../porches/ahead.js';
import { Letters } from './names.js';
import { clamp, smooth } from '../util.js';

/** Half the length and width of the ring in metres, how square it is (2 is an ellipse), and the air between it and a letter */
const A = 1235, B = 1985, SQUARE = 3, GAP = 78, RAD = Math.PI / 180;
/** From how far away the compass is shown, and how close one can come until it goes; how long it takes to come and to go, in milliseconds */
export const NEAR = [760, 620], COME = 1900, GO = 420;
/** Every direction: degrees from north, its letter and its word in both languages. Those between the four have no word and are smaller */
export const SIDES = [[0, 'Ჩ', 'ᲩᲠᲓᲘᲚᲝᲔᲗᲘ', 'N', 'NORTH'], [45, 'ᲩᲐ', '', 'NE', ''], [90, 'Ა', 'ᲐᲦᲛᲝᲡᲐᲕᲚᲔᲗᲘ', 'E', 'EAST'], [135, 'ᲡᲐ', '', 'SE', ''], [180, 'Ს', 'ᲡᲐᲛᲮᲠᲔᲗᲘ', 'S', 'SOUTH'], [225, 'ᲡᲓ', '', 'SW', ''], [270, 'Დ', 'ᲓᲐᲡᲐᲕᲚᲔᲗᲘ', 'W', 'WEST'], [315, 'ᲩᲓ', '', 'NW', '']];
/** Size of the words against the letters, air between their letters, and how far under the letter they stand, in letter sizes */
const WORD = 0.23, AIR = 0.2, UNDER = -0.4, HALF = 0.5;
/** The land under the letters: corner, metres between its points, points across and along */
const LAND = { x: -2700, y: -3300, d: 27, nx: 212, ny: 260 };

/** Where the ring lies in a direction, in degrees from north. m: the board's meta. Gives x, y and the direction from the middle */
export function rim(m, az) { const a = (az - m.bearing) * RAD, s = Math.sin(a), c = Math.cos(a), r = ((Math.abs(s) / A) ** SQUARE + (Math.abs(c) / B) ** SQUARE) ** (-1 / SQUARE); return [(m.x0 + m.x1) / 2 + s * r, (m.y0 + m.y1) / 2 + c * r, s, c]; }

/** Straight outwards from the ring in a direction */
export function outward(m, az) { const a = rim(m, az - 0.2), b = rim(m, az + 0.2), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; }

/** iA: middle, half width and foot of a letter and its size, all in letter sizes; iC: which direction, letter or word. uM: place, size, how clear; uL: upwards on the ground, how much longer */
const LETTER_VS = /* glsl */ `in vec2 position; in vec4 iA, iB; in vec2 iC; out vec2 vT; out float vA, vW; out vec3 vP; uniform vec4 uM[8], uL[8], uBox, uLand; uniform sampler2D uHigh;
void main(){ int n = int(iC.x); vec4 M = uM[n], L = uL[n]; vec2 b = iC.y > .5 ? uBox.zw : uBox.xy; float x = (iA.x+(position.x-.5)*2.*iA.y)*M.z, y = (iA.z+(b.x+position.y*b.y)*iA.w)*M.z*L.z; vec2 p = M.xy+vec2(L.y,-L.x)*x+L.xy*y;
  vec3 q = vec3(p, textureLod(uHigh,(p-uLand.xy)/uLand.zw,0.).r); q.z += 14.+length(uCam-q)*.0016; vT = iB.xy+position*iB.zw; vA = M.w; vW = iC.y; vP = q; gl_Position = vA < .004 ? vec4(2.,2.,2.,1.) : uVP*vec4(q,1.); }`;
const LETTER_FS = /* glsl */ `in vec2 vT; in float vA, vW; in vec3 vP; out vec4 o; uniform sampler2D uBig, uSmall; uniform float uK; void main(){ float d = vW > .5 ? texture(uSmall,vT).r : texture(uBig,vT).r, w = clamp(fwidth(d)*.62,.004,.4), f = smoothstep(.5-w,.5+w,d), h = smoothstep(0.,.5,d); h *= h*mix(.24,.5,max(uSnow,vW)); float a = (f+h*(1.-f))*mix(1.,.62,uNight); if (a*vA*uK < .006) discard;
  vec3 c = mix(vec3(.010,.014,.018), vec3(1.), f/max(f+h*(1.-f),1e-3))*flat_()*mix(1.7,1.3,uNight); o = vec4(mix(c,fog(c,vP),.4), a*vA*uK); }`;
/** aN: outwards on the ground; aS: side of the line, how far round from the north (0 to 1), what it is: 0 the ring, 1 and 2 small and large marks, 3 the north. The line is as wide as it looks from everywhere */
const RING_VS = /* glsl */ `in vec2 position, aN; in vec3 aS; out float vH; out vec2 vS; out vec3 vP; uniform vec4 uLand; uniform sampler2D uHigh; float high(vec2 p){ return textureLod(uHigh,(p-uLand.xy)/uLand.zw,0.).r; }
void main(){ vec3 q = vec3(position, high(position)); float d = length(uCam-q), W = clamp(d*.008,2.,60.)*step(aS.z,2.5); q.xy += aN*aS.x*W; q.z = high(q.xy)+10.+d*.0016; vH = aS.x*W; vS = aS.yz; vP = q; gl_Position = uVP*vec4(q,1.); }`;
const RING_FS = /* glsl */ `in float vH; in vec2 vS; in vec3 vP; out vec4 o; uniform vec4 uGo; uniform vec3 uTone; uniform float uK; void main(){ float px = max(fwidth(vH),1e-3), n = step(2.5,vS.y), f = max(1.-smoothstep(px*.4,px*1.25,abs(vH)), n), come = smoothstep(0.,.035,uGo.x*1.04-vS.x), tip = (1.-smoothstep(0.,.10,uGo.x*1.04-vS.x))*step(uGo.x,.999);
  float a = f*come*uGo.y*uK*mix(1.,.55,uNight)*(vS.y > 2.5 ? .95 : (vS.y > 1.5 ? .9 : vS.y > .5 ? .55 : .7)+tip*.3); if (a < .006) discard; vec3 c = mix(vec3(1.),uTone,n)*flat_()*mix(1.7,1.3,uNight)*(1.+tip); o = vec4(mix(c,fog(c,vP),.4), min(a,1.)); }`;

export class Compass {
  constructor(w) {
    this.w = w; const { e, d } = w, none = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); none.needsUpdate = true; this.on = true; this.lang = 'ka'; this.still = false; this.live = false; this.a = 0; this.k = 0; this.t = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.put = new Float32Array(5); this.up = [0, 1];
    this.u = { uM: { value: new Float32Array(32) }, uL: { value: new Float32Array(32) }, uBox: { value: new THREE.Vector4() }, uLand: { value: new THREE.Vector4(LAND.x, LAND.y, LAND.d * LAND.nx, LAND.d * LAND.ny) }, uHigh: { value: none }, uBig: { value: none }, uSmall: { value: none }, uGo: { value: new THREE.Vector4(0, 0, 0, 1) }, uTone: { value: new THREE.Vector3(1, 0.32, 0.07) } }; this.at = SIDES.map((q) => [...rim(d.meta, q[0]), ...outward(d.meta, q[0])]); this.wide = SIDES.map(() => 0);
    const N = 7, P = [], I = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) P.push(i / N, j / N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * (N + 1) + i; I.push(o, o + 1, o + N + 2, o, o + N + 2, o + N + 1); } const n = (this.max = 2 * SIDES.reduce((a, q) => a + Math.max(q[1].length + q[2].length, q[3].length + q[4].length), 0)), o = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
    const g = (this.g = geometry({ position: [new Float32Array(P), 2], iA: [new Float32Array(n * 4), 4, false, true], iB: [new Float32Array(n * 4), 4, false, true], iC: [new Float32Array(n * 2), 2, false, true] }, new Uint16Array(I), null, 1)); g.instanceCount = 0;
    // each twice: once where it is seen, once much fainter where houses and trees stand before it
    const back = { ...o, depthFunc: THREE.GreaterDepth }, ring = this.ring(d.meta), add = (g, vs, fs, k, q, order) => e.add(g, material(vs, fs, { ...this.u, uK: { value: k } }, q), { order, cull: false }); this.m = [add(ring, RING_VS, RING_FS, 1, o, 18), add(ring, RING_VS, RING_FS, 0.3, back, 23), add(g, LETTER_VS, LETTER_FS, 1, o, 19), add(g, LETTER_VS, LETTER_FS, 0.45, back, 24)]; for (const m of this.m) e.show(m, false); this.make();
  }
  /** The ring with a mark at every fifth degree and a small arrow at the north */
  ring(m) {
    const P = [], N = [], S = [], I = [], put = (x, y, nx, ny, side, s, k) => { P.push(x, y); N.push(nx, ny); S.push(side, s, k); return P.length / 2 - 1; }, far = (az) => Math.abs(((az + 540) % 360) - 180) / 180, out = (az) => outward(m, az);
    for (let i = 0; i <= 720; i++) { const az = i / 2, [x, y] = rim(m, az), [nx, ny] = out(az), s = i === 720 ? 0 : far(az), o = put(x, y, nx, ny, -1, s, 0); put(x, y, nx, ny, 1, s, 0); if (i < 720) I.push(o, o + 1, o + 3, o, o + 3, o + 2); }
    for (let az = 0; az < 360; az += 5) { const [x, y] = rim(m, az), [nx, ny] = out(az), long = az % 45 === 0, l = long ? 52 : az % 15 === 0 ? 36 : 20, s = far(az), k = long ? 2 : 1, o = put(x, y, -ny, nx, -1, s, k); if (az === 0) { const w = 29; put(x + nx * 6 - ny * w, y + ny * 6 + nx * w, 0, 0, 0, 0, 3); put(x + nx * 6 + ny * w, y + ny * 6 - nx * w, 0, 0, 0, 0, 3); put(x + nx * 66, y + ny * 66, 0, 0, 0, 0, 3); I.push(o + 1, o + 2, o + 3); continue; } put(x, y, -ny, nx, 1, s, k); put(x + nx * l, y + ny * l, -ny, nx, -1, s, k); put(x + nx * l, y + ny * l, -ny, nx, 1, s, k); I.push(o, o + 1, o + 3, o, o + 3, o + 2); }
    return geometry({ position: [new Float32Array(P), 2], aN: [new Float32Array(N), 2], aS: [new Float32Array(S), 3] }, new Uint16Array(I));
  }
  /** What the compass needs: the land it lies on, smoothed, and its letters. Under a tenth of a second, under the cover of the start */
  make() {
    const { x, y, d, nx, ny } = LAND; let H = new Float32Array(nx * ny), F = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) H[j * nx + i] = this.w.gz(x + (i + 0.5) * d, y + (j + 0.5) * d); }
    // first the highest of three points each way, so that the letters do not dive into the hills, then five times the mean
    for (let n = 0; n < 6; n++) for (const step of [1, nx]) { for (let k = 0; k < H.length; k++) { const c = step === 1 ? k % nx : (k / nx) | 0, a = H[c ? k - step : k], b = H[c < (step === 1 ? nx : ny) - 1 ? k + step : k], m = H[k]; F[k] = n ? (a + m + b) / 3 : Math.max(a, m, b); } [H, F] = [F, H]; }
    const h = new Uint16Array(nx * ny); for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(H[i]); const t = new THREE.DataTexture(h, nx, ny, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 2; t.needsUpdate = true; this.u.uHigh.value = t;
    this.big = new Letters(SIDES.flatMap((q) => [q[1], q[3]]), tier.lean ? 96 : 150, 500); finish(this.big.ink()); this.small = new Letters(SIDES.flatMap((q) => [q[2], q[4]]), tier.lean ? 36 : 52, 600); finish(this.small.ink()); this.u.uBig.value = this.big.tex; this.u.uSmall.value = this.small.tex; this.u.uBox.value.set(...this.big.box, ...this.small.box);
  }
  /** The letters in the language of the map */
  write() {
    const ka = this.lang !== 'en', { iA, iB, iC } = this.g.attributes; let n = 0; const put = (uv, x, half, y, s, i, word) => { iA.array.set([x, half, y, s], n * 4); iB.array.set(uv, n * 4); iC.array.set([i, word], n * 2); n++; };
    SIDES.forEach((q, i) => { const a = this.big.line(q[ka ? 1 : 3]), text = q[ka ? 2 : 4], b = this.small.line(text), s = q[0] % 90 ? HALF : 1, W = (b.w + AIR * (b.out.length - 1)) * WORD; for (const [uv, x, h] of a.out) put(uv, x * s, h * s, 0, s, i, 0); b.out.forEach(([uv, x, h], k) => put(uv, (x + (k - (b.out.length - 1) / 2) * AIR) * WORD, h * WORD, UNDER, WORD, i, 1)); this.wide[i] = Math.max(a.w * s, text ? W : 0) / 2; });
    this.g.instanceCount = n; for (const a of [iA, iB, iC]) a.needsUpdate = true; this.wrote = this.lang; this.put[3] = NaN;
  }
  update(w, t) {
    const { e, view: v } = w, dt = clamp(t - this.t, 0, 100), want = this.on && !v.eye && v.dist > NEAR[+(this.a > 0)]; this.t = t; this.live = false; if (!want && !this.k) return;
    if (this.wrote !== this.lang) this.write();
    // it comes with the ring running round from the north on both sides, and goes all at once
    const calm = this.still || this.calm; if (want && !this.a && !calm && this.m.some((m) => !m.layers.isEnabled(0))) return; /* its shaders are still being built; the engine asks for a new picture when they are ready */ if (want) { this.a = calm ? 1 : Math.min(this.a + dt / COME, 1); this.k = calm ? 1 : Math.min(this.k + dt / 300, 1); } else { this.k = calm ? 0 : Math.max(this.k - dt / GO, 0); if (!this.k) this.a = 0; } this.live = want ? this.a < 1 || this.k < 1 : this.k > 0; const on = this.k > 0; for (const m of this.m) e.show(m, on); if (!on) return;
    const E = w.eye, c = e.cam.matrixWorld.elements, P = this.put, go = this.u.uGo.value, r = Math.hypot(c[0], c[1]) || 1, rx = c[0] / r, ry = c[1] / r, fx = -ry, fy = rx, run = this.a * (2 - this.a), px = (2 * Math.tan((e.cam.fov * Math.PI) / 360)) / e.H; go.set(run, this.k, fx, fy);
    if (!this.live && !this.was && P[0] === E[0] && P[1] === E[1] && P[2] === E[2] && P[3] === c[8] && P[4] === px) return; this.was = this.live; P[0] = E[0]; P[1] = E[1]; P[2] = E[2]; P[3] = c[8]; P[4] = px; const M = this.u.uM.value, L = this.u.uL.value, flat = Math.hypot(c[8], c[9]);
    for (let i = 0; i < SIDES.length; i++) {
      const [x, y, ax, ay, ox, oy] = this.at[i], main = SIDES[i][0] % 90 === 0, dx = x - E[0], dy = y - E[1], dz = this.w.gz(x, y) - E[2], far = Math.max(Math.hypot(dx, dy, dz), 1), Z = Math.max(-(dx * c[8] + dy * c[9] + dz * c[10]), far * 0.3), lean = ((dx * rx + dy * ry) / Z) * flat, q = Math.hypot(1, lean), ux = (fx + rx * lean) / q, uy = (fy + ry * lean) / q;
      // as large as it looks good on the screen, within what fits the land; its box, which has to stay outside of the ring whichever way it is turned
      const here = px * far, size = clamp(116 * here, 160, 420), long = clamp((-dz / far) ** -0.75 || 1, 1, 2.4), top = main ? 0.74 : 0.74 * HALF, foot = main ? UNDER - 0.05 : -0.04, hh = ((top - foot) / 2) * long, out = GAP + (Math.abs(ox * uy - oy * ux) * this.wide[i] + Math.abs(ox * ux + oy * uy) * hh) * size, mid = ((top + foot) / 2) * long * size, come = smooth(0, 0.2, run * 1.2 - Math.abs(((SIDES[i][0] + 540) % 360) - 180) / 180), look = smooth(-0.3, 1, ax * fx + ay * fy);
      M[i * 4] = x + ox * (out + 60 * (1 - come)) - ux * mid; M[i * 4 + 1] = y + oy * (out + 60 * (1 - come)) - uy * mid; M[i * 4 + 2] = size; M[i * 4 + 3] = this.k * come * (main ? 0.6 + 0.3 * look : 0.4 + 0.22 * look); L[i * 4] = ux; L[i * 4 + 1] = uy; L[i * 4 + 2] = long;
    }
  }
}
