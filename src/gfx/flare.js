// Lens flare as a real lens makes it. Nothing here is placed by hand: the glass below is followed surface by surface, and every pair of surfaces that can throw the
// sun's light back and forth gives one ghost with a place, a size, a colour and a brightness of its own (first-order optics, as in Lee and Eisemann 2013).
// Added to the light of the picture before exposure, so it is strong and weak when it is in a photograph: a low clear sun over dim ground, never a grey day.
import * as THREE from 'three';
import { QUAD, U, pass, plain, tier } from './common.js';
import { cloudAt } from '../world/eye.js';
import { clamp, smooth } from '../util.js';

/** A wide-angle lens of 22 mm for 76 degrees (Nakamura, in Smith, Modern Lens Design): radius, way to the next surface, glass behind the surface, its Abbe number (that of common glass of this index), clear width; millimetres. Radius 0 is the stop */
export const LENS = [[35.98738, 1.21638, 1.54, 59.7, 23.716], [11.69718, 9.9957, 1, 0, 17.996], [13.08714, 5.12622, 1.772, 49.6, 12.364], [-22.63294, 1.76924, 1.617, 36.6, 9.812], [71.05802, 0.8184, 1, 0, 9.152], [0, 2.27766, 1, 0, 8.756], [-9.58584, 2.43254, 1.617, 36.6, 8.184], [-11.28864, 0.11506, 1, 0, 9.152], [-166.7765, 3.09606, 1.713, 53.8, 10.648], [-7.5911, 1.32682, 1.805, 25.4, 11.44], [-16.7662, 3.98068, 1, 0, 12.276], [-7.70286, 1.21638, 1.617, 36.6, 13.42], [-11.97328, 0, 1, 0, 17.996]];
/** The wave that each surface's coating is made for, in nm: makers vary it, and a ghost has the colours that two coatings let through to each other */
const COAT = [480, 640, 450, 0, 500, 0, 540, 590, 470, 0, 500, 600, 480];
/** Aperture of a clear day, by the old rule "sunny 16": a small stop gives small bright ghosts and a star; blades of the stop; share of light that the glass before the sensor throws back; waves of red, green and blue */
export const STOP = 16, BLADES = 7, SENSOR = 0.018, WAVES = [612, 549, 465];

const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]], go = (d) => [1, d, 0, 1], bend = (a, b, r) => [1, 0, r ? (a - b) / (b * r) : 0, a / b];
/** Index of a glass for a wave: Cauchy's formula through the index and the Abbe number */
const glass = (n, V, w) => (V ? n + ((n - 1) / V) * (1 / (w * w) - 1 / (587.6 * 587.6)) / (1 / (486.1 * 486.1) - 1 / (656.3 * 656.3)) : n);
/** Share of light that a surface with one coat of magnesium fluoride, a quarter of `made` thick, throws back */
export function coated(a, b, w, made) { const c = 1.38, p = (Math.PI * made) / w, x = (a - c) / (a + c), y = (c - b) / (c + b), q = 2 * x * y * Math.cos(p); return (x * x + y * y + q) / (1 + x * x * y * y + q); }

/** The way of a ray through the lens to the sensor, with two reflections, first at j, then at i; none without them. Gives the matrix at the sensor, at the stop, and the clear half width with the height of the ray at every surface it meets */
function trace(w, back, i, j) {
  const S = LENS, n = S.map((s) => glass(s[2], s[3], w)), at = (k) => (k ? n[k - 1] : 1), met = []; let m = [1, 0, 0, 1], stop = null;
  const meet = (k) => met.push([m[0], m[1], S[k][4] / 2]), on = (k) => { if (S[k][0]) meet(k); else stop = m; m = mul(go(k === S.length - 1 ? back : S[k][1]), mul(bend(at(k), n[k], S[k][0]), m)); };
  if (j == null) { for (let k = 0; k < S.length; k++) on(k); return { m, stop, met }; }
  for (let k = 0; k < j; k++) on(k); if (j < S.length) { meet(j); m = mul([1, 0, 2 / S[j][0], 1], m); } // the sensor is a flat mirror
  for (let k = j - 1; k > i; k--) { m = mul(go(k === S.length - 1 ? back : S[k][1]), m); if (S[k][0]) meet(k); m = mul(bend(n[k], at(k), -S[k][0]), m); } m = mul(go(S[i][1]), m); meet(i); m = mul([1, 0, -2 / S[i][0], 1], m); m = mul(go(S[i][1]), m);
  for (let k = i + 1; k < S.length; k++) on(k); return { m, stop, met };
}
/** Focal length and the way from the last surface to the sensor */
export const FOCUS = (() => { const { m } = trace(587.6, 0), f = -1 / m[2]; return { f, back: m[0] * f }; })();

/**
 * Every ghost of the lens, the brightest first. c: its place, as a share of the way from the middle of the picture to the sun (below 0: on the other side); r: its half width, 1 is 45 degrees; both for red, green and blue.
 * l: its light as a share of a white sheet that faces the sun. rims: what cuts it off as the sun goes aside: [shift of the rim per tangent of the angle, its half width], in half widths of the stop
 */
export function ghosts() {
  const S = LENS, { f, back } = FOCUS, mid = S.findIndex((s) => !s[0]), R = f / STOP / 2, out = [];
  for (let j = 1; j <= S.length; j++) for (let i = 0; i < j; i++) {
    if (i === mid || j === mid || i < mid !== j < mid) continue; const g = { i, j, c: [], r: [], l: [], rims: [] };
    WAVES.forEach((w, q) => { const { m, stop, met } = trace(w, back, i, j), n = (k) => glass(S[k][2], S[k][3], w), a = (k) => (k ? n(k - 1) : 1), [A, B] = m, [P, Q] = stop, throws = (k) => (k === S.length ? SENSOR : COAT[k] ? coated(a(k), n(k), w, COAT[k]) : ((a(k) - n(k)) / (a(k) + n(k))) ** 2);
      g.c.push((B - (A * Q) / P) / f); g.r.push(((A / P) * R) / f); g.l.push((4 * STOP * STOP * throws(i) * throws(j)) / (A * A)); if (q === 1) for (const [C, D, h] of met) { const k = C / P; if (Math.abs(k) > 1e-3) g.rims.push([-(D - k * Q) / k / R, h / Math.abs(k) / R]); } }); out.push(g);
  }
  return out.filter((g) => Math.abs(g.r[1]) > 0.015 && Math.abs(g.c[1]) < 4).sort((a, b) => b.l[1] - a.l[1]); // without the sensor's own image of the sun and what only a sun in the very middle brings in
}

/** How much clearer the sun is from so many metres above the ground: haze lies low, half of the air does not. Gives red, green and blue, 1 on the ground. alt: the sun's height in degrees, turb: haze, as in sky.js */
export function thinner(high, alt, turb, out = [1, 1, 1]) { const a = Math.max(alt, 0.1), m = 1 / (Math.sin((a * Math.PI) / 180) + 0.15 * (a + 3.9) ** -1.25), air = 1 - Math.exp(-high / 8000), haze = 4.4e-6 * 1200 * turb * (1 - Math.exp(-high / 1200)); for (let i = 0; i < 3; i++) out[i] = Math.exp(m * ((i ? (i > 1 ? 33.1e-6 : 13.5e-6) : 5.8e-6) * 8000 * air + haze)); return out; }
/** Stray light by the angle between the sun and the middle of the picture, in degrees; edge: where the picture ends on that side. Nearly even inside, most of it gone soon outside, none some 40 degrees beyond, as measured on cameras (DXOMARK 2021) */
export const stray = (a, edge) => (a >= 89 ? 0 : Math.cos((a * Math.PI) / 180) * (a <= edge ? 1 : Math.exp((edge - a) / 13) * (1 - smooth(edge + 18, edge + 40, a))));
/** The same for the ghosts: they need only light that falls straight on the front glass, so they stay longer, each until a rim cuts it off */
export const lasts = (a, edge) => (a >= 89 ? 0 : Math.cos((a * Math.PI) / 180) * (1 - smooth(edge + 12, edge + 42, a)));
/** Claude's choice and not optics: from roof height down it fades, so that one looks at streets and houses through a clean glass. 0 at 25 m, 1 from 700 m */
export const aloft = (high) => smooth(Math.log(25), Math.log(700), Math.log(Math.max(high, 1)));

/** What a real lens on a real day adds to the sums above. glass: how dirty and how old it is, 1 would be one clean coated lens (a zoom has twice the surfaces, and there is always dust). glow, veil: light scattered round the sun and over the whole picture.
 *  spike, star: the rays, how strong and how far (1 is 45 degrees). most: what one ghost may add at most, where 1 is white, since the town behind it must stay readable. shut: how far the camera closes while the sun itself is in the picture, as every camera does; that takes back what the stray light washes out */
export const LOOK = { glass: 5, glow: 0.18, veil: 0.0001, spike: 0.035, star: 0.3, most: 0.2, shut: 0.42 };
const N = tier.lean ? 8 : 15;
const VS = /* glsl */ `precision highp float; precision highp int; in vec2 position; uniform vec3 uC[${N}], uR[${N}], uL[${N}], uK[${N}]; uniform vec2 uS, uP, uO; uniform vec4 uSee; uniform vec3 uSun; uniform highp sampler2D uCol; out vec2 vQ; flat out vec3 vC, vR, vL, vK; flat out float vE, vStar;
/** How much of the sun the picture shows: clouds, blocks and crowns in front of it are in the picture already. Outside the picture the height map has answered */
float seen(){ vec2 u = (uS*uP+uO)*.5+.5, e = min(u,1.-u); float k = smoothstep(0.,.012,min(e.x,e.y)), s = 0.; if (k > 0.) { for (int i = 0; i < 9; i++) { float a = float(i)*.785398; s += min(textureLod(uCol,u+(i == 8 ? vec2(0.) : vec2(cos(a),sin(a))*.0032*uP*.5),0.).g*uSee.y,1.); } s /= 9.; } return mix(uSee.x,s,k); }
void main(){ int i = gl_InstanceID; vStar = i < ${N} ? 0. : 1.; float s = seen(); vec2 c = uS; float r = uSee.w; vC = vR = vK = vec3(1.); vL = uSun*s; vE = 0.;
  if (i < ${N}) { vC = uC[i]; vR = uR[i]; vK = uK[i]; vL *= uL[i]*vK.z; c *= vC.y; r = max(max(abs(vR.x),abs(vR.y)),abs(vR.z))*1.12+length(uS)*max(abs(vC.x-vC.y),abs(vC.z-vC.y)); vE = .00465*abs(vC.y)/abs(vR.y); }
  vQ = c+position*r; gl_Position = max(vL.r,max(vL.g,vL.b)) < uSee.z ? vec4(2.,2.,2.,1.) : vec4(vQ*uP+uO,0.,1.); }`;
const FS = /* glsl */ `precision highp float; in vec2 vQ; flat in vec3 vC, vR, vL, vK; flat in float vE, vStar; uniform vec2 uS; uniform vec3 uMost; out vec4 o; const float B = ${((2 * Math.PI) / BLADES).toFixed(6)};
float wedge(vec2 p){ float a = atan(p.y,p.x)+.35; return cos(floor(.5+a/B)*B-a)*length(p); }
/** The stop, thrown on the sensor: its blades, rounded; the sun is no point, so the rim is soft. Cut by the rim of the glass that is narrowest for this light */
float ghost(float c, float r, vec2 dir){ vec2 p = (vQ-c*uS)/r; float d = mix(length(p), wedge(p), .75), e = max(vE,fwidth(d))+.012, q = min(d,1.); return (1.-smoothstep(1.-e,1.+e,d))*(.62+.38*q*q+.55*pow(q,14.))*(1.-smoothstep(vK.y-.3,vK.y+.02,length(p-dir*vK.x))); }
void main(){ if (vStar < .5) { vec2 dir = uS/max(length(uS),1e-5); vec3 c = vL*vec3(ghost(vC.x,vR.x,dir), ghost(vC.y,vR.y,dir), ghost(vC.z,vR.z,dir)); o = vec4(c/(1.+max(c.r,max(c.g,c.b))*uMost.x),0.); return; }
  // the star: light bent at the straight edges of the blades, two rays for each where their number is odd. Long waves bend farther, so a ray ends red
  vec2 p = vQ-uS; float l = length(p), a = atan(p.y,p.x)+.35, k = a/B*2., n = floor(k+.5), off = abs(k-n)*B*.5*l, h = fract(sin((mod(n,${2 * BLADES}.)+1.)*12.9898)*43758.5453); vec3 w = vec3(1.,.9,.76), t = l/w; float end = uMost.z*(.5+.5*h);
  vec3 c = vL*uMost.y*(.55+.45*h)/(t*t+1e-4)*exp(-off*off/(3e-6+l*l*2.4e-4))*(1.+.35*cos(t*210.+h*6.))*(1.-smoothstep(end*.25,end,l)); o = vec4(c,0.); }`;
/** Light that dust and the glass itself scatter: round the sun it falls with the square of the angle, and a little lies over the whole picture */
const WIDE = /* glsl */ `precision highp float; in vec2 vUv; flat in vec3 vL; uniform vec2 uP, uO; uniform vec3 uTo; uniform vec2 uHaze; out vec4 o; void main(){ vec3 d = normalize(vec3((vUv*2.-1.-uO)/uP,1.)); float s = length(cross(d,uTo)), a = atan(s,dot(d,uTo))*57.2958; o = vec4(vL*(uHaze.x/(a*a+6.)*(1.-smoothstep(20.,60.,a))+uHaze.y),0.); }`;
const WV = `${VS.slice(0, VS.indexOf('void main'))} out vec2 vUv; void main(){ vUv = position*.5+.5; vL = uSun*seen(); vQ = vec2(0.); vC = vR = vK = vec3(0.); vE = vStar = 0.; gl_Position = vec4(position,0.,1.); }`;

export class Flare {
  constructor() {
    this.look = LOOK; this.want = true; this.on = false; this.g = ghosts().slice(0, N); const v = (q) => this.g.map((g) => new THREE.Vector3(...g[q])), V = (x) => ({ value: x }); this.k = this.g.map(() => new THREE.Vector3()); this.gain = [1, 1, 1];
    this.u = { uC: V(v('c')), uR: V(v('r')), uL: V(v('l')), uK: V(this.k), uS: V(new THREE.Vector2()), uP: V(new THREE.Vector2()), uO: V(new THREE.Vector2()), uSee: V(new THREE.Vector4()), uSun: V(new THREE.Vector3()), uCol: V(null), uMost: V(new THREE.Vector3()), uTo: V(new THREE.Vector3()), uHaze: V(new THREE.Vector2()) };
    const o = { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), 2)); g.instanceCount = N + 1; g.boundingSphere = new THREE.Sphere();
    this.mesh = new THREE.Mesh(g, plain(VS, FS, this.u, o)); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); this.cam = new THREE.Camera(); this.wide = plain(WV, WIDE, this.u, o);
  }
  /** Share of the sun that hills and blocks leave free, for a sun outside the picture: a look along the height map, soft at its edge */
  clear(w, eye, s) { const L = Math.hypot(s.x, s.y); if (L < 1e-3) return 1; let k = 1; for (let r = 5; r < 9000 && k > 0; r *= 1.22) { const z = eye[2] + (s.z / L) * r; if (z > 900) break; const x = eye[0] + (s.x / L) * r, y = eye[1] + (s.y / L) * r, top = r < 700 ? (w.fields?.top(x, y) ?? w.gz(x, y)) : w.gz(x, y); k = Math.min(k, clamp((z - top) / (r * 0.012 + 0.4) + 0.5)); } return k; }
  /** Once for every picture, with the camera in its place: is there any flare, and how strong is each part of it. Writes numbers only */
  update(w) {
    const { u, gain } = this, { cam, sky } = w.e, s = sky.u.uS.value, m = cam.matrixWorld.elements, P = cam.projectionMatrix.elements, c = U.uSunCol.value, alt = sky.L?.sun.alt ?? -90; this.on = false; this.shut = 1; if (!this.want || alt < -0.8 || c.y < 1e-3) return;
    const z = -(s.x * m[8] + s.y * m[9] + s.z * m[10]); if (z < 0.05) return; const x = (s.x * m[0] + s.y * m[1] + s.z * m[2]) / z, y = (s.x * m[4] + s.y * m[5] + s.z * m[6]) / z, l = Math.hypot(x, y), a = (Math.atan(l) * 180) / Math.PI, edge = l > 1e-4 ? (Math.atan(Math.min(l / Math.max(Math.abs(x) * P[0], 1e-6), l / Math.max(Math.abs(y) * P[5], 1e-6))) * 180) / Math.PI : 90;
    const high = w.eye[2] - w.gz(w.eye[0], w.eye[1]), k = stray(a, edge) * aloft(high), K = lasts(a, edge) * aloft(high); if (k < 0.004) return; const free = this.clear(w, w.eye, s) * cloudAt(w.eye[0], w.eye[1]), px = x * P[0] - P[8], py = y * P[5] - P[9]; if (free < 0.01 && Math.max(Math.abs(px), Math.abs(py)) > 1) return;
    thinner(Math.max(high, 0), alt, sky.u.uTurb.value, gain); u.uS.value.set(x, y); u.uP.value.set(P[0], P[5]); u.uO.value.set(-P[8], -P[9]); u.uTo.value.set(x * z, y * z, z); u.uCol.value = w.e.post.col.texture; u.uSee.value.set(free, 1 / Math.max(sky.du.uSunDisc.value.y * 80, 1e-3), 0, LOOK.star); u.uSun.value.set(c.x * gain[0], c.y * gain[1], c.z * gain[2]).multiplyScalar(k); u.uHaze.value.set(LOOK.glow, LOOK.veil);
    for (let i = 0; i < N; i++) { let d = 0, h = 9, far = 9; for (const q of this.g[i].rims) { const e = q[0] * l; if (q[1] - Math.abs(e) < far) { far = q[1] - Math.abs(e); d = e; h = q[1]; } } this.k[i].set(d, h, LOOK.glass * (K / k) * smooth(-1, 0.3, far)); } this.shut = 1 - LOOK.shut * free * aloft(high) * (1 - smooth(edge - 7, edge + 1, a)) * smooth(0.05, 0.6, c.y); this.on = true;
  }
  /** What is soft and wide goes into an eighth of the picture's size, where it costs next to nothing; `k` turns light into what the target holds */
  spread(r, target, k) { const { u } = this; u.uSun.value.multiplyScalar(k); pass(r, this.wide, target); u.uSun.value.multiplyScalar(1 / k); }
  /** Ghosts and star: one call, and only the pixels that they cover, at half the picture's size */
  draw(r, target, k, share) { const { u } = this; u.uSun.value.multiplyScalar(k); u.uSee.value.z = 0.0006 / share; u.uMost.value.set(share / LOOK.most, LOOK.spike, LOOK.star); r.setRenderTarget(target); r.render(this.scene, this.cam); u.uSun.value.multiplyScalar(1 / k); }
}
