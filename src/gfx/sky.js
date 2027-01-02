// Sky for any moment and weather: a small physically based atmosphere rendered to a lookup texture, its light as spherical
// harmonics for the shading, and the visible dome with clouds, sun, moon and stars.
import * as THREE from 'three';
import { U, HEAD, QUAD, pass, plain } from './common.js';
import { clamp, lerp, smooth } from '../util.js';
import { expose, inShade } from '../world/eye.js';

const ATMOS = /* glsl */ `
uniform vec3 uS; uniform float uCloudK, uTurb, uNightK, uMoonK;
const float RE = 6360e3, RA = 6440e3; const vec3 BR = vec3(5.8e-6,13.5e-6,33.1e-6), BO = vec3(.65e-6,1.88e-6,.085e-6);
float hit(vec3 o, vec3 d, float r){ float b = dot(o,d), c = dot(o,o)-r*r, q = b*b-c; return q < 0. ? -1. : -b+sqrt(q); }
vec3 dens(float h){ return vec3(exp(-h/8000.), exp(-h/1200.)*uTurb, max(0.,1.-abs(h-25000.)/15000.)); }
vec3 tau(vec3 d){ return BR*d.x+vec3(4.4e-6)*d.y+BO*d.z; }
vec3 atmos(vec3 d){
  vec3 o = vec3(0,0,RE+520.); float gz = d.z; d = normalize(vec3(d.xy, max(d.z,.004))); float T = hit(o,d,RA), dt = T/18.; vec3 od = vec3(0), R = vec3(0), M = vec3(0), MS = vec3(0);
  float mu = dot(d,uS), pr = .0596831*(1.+mu*mu), g = .77, pm = .119366*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
  for (int i = 0; i < 18; i++){ float f = (float(i)+.5)/18.; float t = T*f*f, w = 2.*T*f/18.; vec3 p = o+d*t; float h = length(p)-RE; vec3 q = dens(h)*w; od += q;
    vec3 n = p/length(p); float cs = dot(n,uS); float sh = smoothstep(-.02,.02, cs+sqrt(max(0.,1.-pow(RE/length(p),2.))));
    vec3 ol = vec3(0); float TL = hit(p,uS,RA)/6.; for (int j = 0; j < 6; j++) ol += dens(max(length(p+uS*TL*(float(j)+.5))-RE,0.))*TL;
    vec3 tr = exp(-tau(od+ol))*sh; R += tr*q.x; M += tr*q.y; MS += exp(-tau(od*.75))*(q.x*BR+q.y*4.e-6)*smoothstep(-.18,.35,cs); }
  vec3 c = 27.*(R*BR*pr+M*4.e-6*pm)+MS*vec3(.50,.51,.52)*1.75;
  c = mix(c, vec3(dot(c,vec3(.3,.5,.2)))*vec3(.98,1.,1.03)*(1.05-.25*gz), uCloudK);
  vec3 night = mix(vec3(.0060,.0055,.0066), vec3(.0008,.0013,.0030), smoothstep(-.02,.42,gz))*(1.+uMoonK*2.2)*mix(1.,1.7,uCloudK); return c+night*uNightK; }`;

/** Direct light at a moment: where it comes from, its colour from the air mass, and the share that gets through, from measured direct radiation where the forecast has it */
export function daylight(L, w, bearing) {
  const R = Math.PI / 180, dir = (o) => { const a = (o.az - bearing) * R, e = o.alt * R; return [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)]; }, s = dir(L.sun), m = dir(L.moon), cover = clamp((w?.cloud ?? 25) / 100), over = smooth(0.62, 1, cover), alt = L.sun.alt, night = 1 - smooth(-10, -1.5, alt), turb = 1.1 + 2.2 * clamp(((w?.pm25 ?? 14) - 8) / 60) + 2 * (w?.fog ?? 0), moonUp = smooth(-2, 12, L.moon.alt) * L.moon.lit;
  const all = w?.direct != null ? w.direct + w.diffuse : 0, beam = alt <= -0.8 ? 0 : clamp(lerp(1 - cover ** 1.7 * 0.96, all > 0 ? (w.direct / all) * 1.18 : 0, smooth(10, 50, all))), am = 1 / (Math.sin(Math.max(alt, 0.1) * R) + 0.15 * (Math.max(alt, 0.1) + 3.9) ** -1.25), tr = [5.8, 13.5, 33.1].map((b, i) => Math.exp(-(b * 1e-6 * 8000 + 4.4e-6 * 1200 * turb + [0.65, 1.88, 0.085][i] * 1e-6 * 15000) * am)), up = smooth(-0.9, 1.2, alt);
  const sun = tr.map((v) => v * 5.4 * beam * up); let key = s, col = sun; if (alt < -3 && L.moon.alt > 4) { key = m; const k = 0.03 * L.moon.lit * smooth(4, 20, L.moon.alt) * (1 - cover * 0.9) * smooth(-3, -9, alt); col = [k * 0.62, k * 0.78, k * 1.1]; }
  if (key[2] < 0.035) { key = [key[0], key[1], 0.035]; const l = Math.hypot(...key); key = key.map((v) => v / l); } return { s, m, sun, key, col, cover, over, night, moonUp, turb, alt, beam };
}

/** How much of the sky throws shadows of single clouds: as much as is covered, but none under a closed sky and with the sun at the horizon. It fades there, as a limit would be a jump while the day plays */
export const broken = (cover, alt) => cover * smooth(1, 3, alt) * (1 - smooth(0.9, 0.96, cover));
/** Under broken clouds the measured beam is an average: how much brighter the sun is in the gaps, 0 where the clouds throw no shadows of their own */
export const gaps = (cover, beam, alt) => { const c = broken(cover, alt); return c > 0.1 ? Math.max(1, Math.min(1 / Math.max(beam, 0.05), 1 / (1 - 0.86 * c * smooth(0.1, 0.32, c)))) : 0; };

/** Share of the sun's beam that haze and clouds spread over the whole sky: on a clear summer day the sun then gives a level place some four times the light of the sky, as measured daylight does (about 90 against 20 thousand lux); smog and broken clouds bring the two closer */
export const hazy = (turb, cover) => clamp(0.02 + 0.035 * turb + 0.16 * cover, 0, 0.45);
/** While the day plays: the light of the sky is known this far ahead (ms of the map's time) and approached evenly. Metres a second that the shadows of clouds cross the ground, by the wind; at the true 1500 times the wind they would cross the whole town between two pictures */
const LEAD = 18e4, CAST = 900 * 0.00041, drift = (wind) => clamp(60 + 25 * wind, 60, 170) * 0.00041;
/** How far the shadow of a cloud lies from the cloud, as the shader has it (cloudShade in common.js) */
const cast = (key, i) => (key[i] / Math.max(key[2], 0.12)) * CAST;
export class Sky {
  constructor(renderer) {
    this.r = renderer; const opt = { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true };
    this.rt = new THREE.WebGLRenderTarget(256, 128, opt); this.small = new THREE.WebGLRenderTarget(32, 32, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); U.uSkyTex.value = this.rt.texture;
    this.u = { uS: { value: new THREE.Vector3(0, 0, 1) }, uCloudK: { value: 0 }, uTurb: { value: 1 }, uNightK: { value: 0 }, uMoonK: { value: 0 } };
    this.mLut = plain(QUAD, `precision highp float; in vec2 vUv; out vec4 o; const float PI = 3.14159265; ${ATMOS} void main(){ float t = vUv.y*2.-1.; t = sign(t)*t*t*PI*.5; float a = (vUv.x-.5)*2.*PI; o = vec4(atmos(vec3(cos(a)*cos(t), sin(a)*cos(t), sin(t))),1.); }`, this.u, { depthTest: false, depthWrite: false });
    // equal-area grid of directions for the harmonics
    this.mSmall = plain(QUAD, `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uSkyTex; const float PI = 3.14159265; void main(){ float z = vUv.y*2.-1., a = (vUv.x-.5)*2.*PI; float t = asin(z)/(PI*.5); o = textureLod(uSkyTex, vec2(vUv.x, .5+.5*sign(t)*sqrt(abs(t))), 1.); }`, (this.su = { uSkyTex: { value: this.rt.texture } }), { depthTest: false, depthWrite: false }); this.opt = opt; this.buf = new Float32Array(32 * 32 * 4); this.base = new Float32Array(27); /* the harmonics of the sky alone, three numbers each */ this.run = null; /* what the time-lapse needs to know, while it runs */
    this.du = { uCover: { value: 0.3 }, uSunDisc: { value: new THREE.Vector3() }, uMoon: { value: new THREE.Vector4(0, 0, -1, 0) }, uInv: { value: new THREE.Matrix4() }, uS2: this.u.uS, uSunUp: { value: 1 }, uAmb: { value: new THREE.Vector3() }, uRoll: { value: new THREE.Vector2() } };
    this.dome = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthWrite: false, depthFunc: THREE.LessEqualDepth, uniforms: { ...U, ...this.du }, vertexShader: `precision highp float; in vec2 position; out vec2 vP; void main(){ vP = position; gl_Position = vec4(position, 1., 1.); }`, fragmentShader: `${HEAD} uniform sampler2D uSkyTex, uNoise; uniform vec3 uSunDir, uSunCol; in vec2 vP; out vec4 o; uniform mat4 uInv; uniform float uCover, uSunUp; uniform vec2 uRoll; uniform vec3 uSunDisc, uS2, uAmb; uniform vec4 uMoon;
vec2 skyUV(vec3 d){ float t = asin(clamp(d.z,-1.,1.))/(PI*.5); return vec2(atan(d.y,d.x)/(2.*PI)+.5, .5+.5*sign(t)*sqrt(abs(t))); }
float fb(vec2 p){ return texture(uNoise,p).r*.55+texture(uNoise,p*2.7+.31).r*.27+texture(uNoise,p*7.3+.7).g*.13+texture(uNoise,p*19.+.2).g*.05; }
void main(){ vec4 q = uInv*vec4(vP,1.,1.); vec3 d = normalize(q.xyz/q.w-uCam); vec3 c = textureLod(uSkyTex, skyUV(vec3(d.xy,max(d.z,-.02))), 0.).rgb;
  float mu = dot(d,uS2); c += uSunDisc*(smoothstep(.99996,.999985,mu)*160.+pow(max(mu,0.),1800.)*3.+pow(max(mu,0.),90.)*.10)*(1.-smoothstep(.55,.95,uCover))*step(-.01,d.z);
  float st = 0.; if (uNight > .05 && d.z > .02) { vec3 g = d*240.; vec3 i = floor(g); float h = hash2(i.xy+i.z*37.); vec3 f = fract(g)-.5-(vec3(hash1(h*91.),hash1(h*57.),hash1(h*23.))-.5)*.6; st = step(.9955,h)*smoothstep(.12,.0,length(f))*(.3+1.4*hash1(h*311.)); }
  vec3 md = uMoon.xyz; float mm = dot(d,md); if (uMoon.w > 0.) { float disc = smoothstep(.99989,.99992,mm); vec3 t = normalize(cross(md,vec3(0,0,1))), w = cross(t,md); vec2 m = vec2(dot(d,t),dot(d,w))/.0149; float tex = .75+.35*texture(uNoise,m*.18+.4).r; float nz = sqrt(max(0.,1.-dot(m,m))); vec3 mn = m.x*t+m.y*w-nz*md; float ph = smoothstep(-.06,.12,dot(mn,uS2)); c += disc*vec3(.95,.93,.86)*tex*(.012+ph)*.09*uNight+vec3(.5,.6,.8)*pow(max(mm,0.),700.)*.006*uMoon.w*uNight; st *= 1.-disc; }
  float cl = 0.; if (d.z > .012) { vec2 p = d.xy/(d.z+.09)*.052+uRoll+.13; float n = fb(p), k = mix(.80,.24,uCover), a = smoothstep(k,k+.24,n); a = mix(a, 1., smoothstep(.86,1.,uCover)); float n2 = fb(p+uSunDir.xy*.012), lit = clamp((n-n2)*3.2+.62,0.,1.); cl = a*smoothstep(.012,.12,d.z);
    vec3 cc = uAmb*(.95+.25*n)+uSunCol*(.10+.30*lit)*(1.-.55*uCover)*(.6+.9*pow(max(mu,0.),6.)); cc = mix(cc, uAmb*(1.12-.45*n), smoothstep(.55,1.,uCover)); c = mix(c, cc, cl*.93); }
  c += st*(1.-cl)*vec3(.9,.95,1.1)*.035*uNight; o = vec4(max(c,0.),1.); }` })); const g = this.dome.geometry; g.boundingSphere = new THREE.Sphere(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2)); this.dome.frustumCulled = false; this.dome.renderOrder = 900;
  }
  /** L: result of astronomy (sun, moon with alt and az in degrees); w: weather or null; bearing of the board */
  update(L, w, bearing) {
    this.want = [L, w, bearing]; if (this.reading) return this; const q = daylight(L, w, bearing), go = () => { if (this.run) return this; /* the day plays by now */ this.harmonics(); return this.finish(q, L, w); }; this.paint(q, this.rt); pass(this.r, this.mSmall, this.small); const now = this.want;
    if (!this.L) { this.r.readRenderTargetPixels(this.small, 0, 0, 32, 32, this.buf); this.r.setRenderTarget(null); return go(); } // later changes read back without making the picture wait
    this.r.setRenderTarget(null); this.reading = true; this.r.readRenderTargetPixelsAsync(this.small, 0, 0, 32, 32, this.buf).then(go, go).then(() => { this.reading = false; this.changed?.(); if (this.want !== now) this.update(...this.want); }); return this;
  }
  /** The sky of a moment into its table */
  paint(q, to) { const { u } = this; u.uS.value.set(...q.s); u.uCloudK.value = q.over * 0.92; u.uTurb.value = q.turb; u.uNightK.value = 1; u.uMoonK.value = q.moonUp * (1 - q.over * 0.7); this.mLut.uniformsNeedUpdate = true; /* two skies may follow each other */ pass(this.r, this.mLut, to); }
  /** One picture of a day that plays: everything belongs to this very moment, and nothing waits for the card. Only the light from all sides has to be read back; that is done for a moment a little ahead, and the light goes there in even steps. film: { ahead(ms): the same L and w for a later moment, dt: ms since the last picture } */
  glide(L, w, bearing, film) {
    const q = daylight(L, w, bearing), c = U.uCloudS.value, R = (this.run ??= { ms: L.ms, to: null, next: null, asked: false, lead: LEAD, buf: new Float32Array(32 * 32 * 4), rt: new THREE.WebGLRenderTarget(256, 128, this.opt), x: c.y + cast(q.key, 0), y: c.z + cast(q.key, 1) }), by = L.ms - R.ms; R.ms = L.ms;
    if (by < 0 || by > 36e5) { R.to = R.next = null; } if (R.to && R.to.ms <= L.ms - by) { R.to = R.next; R.next = null; }
    if (!R.asked && !R.next) this.look(R, film.ahead((R.to ? Math.max(R.to.ms, L.ms) : L.ms) + R.lead), bearing);
    if (R.to) { const k = clamp(by / Math.max(R.to.ms - L.ms + by, 1)), b = this.base, a = R.to.base; for (let i = 0; i < 27; i++) b[i] += (a[i] - b[i]) * k; }
    const go = (drift(w?.wind ?? 2) * film.dt) / 1000, ang = w?.windAng ?? 0.7; R.x -= Math.cos(ang) * go; R.y -= Math.sin(ang) * go; this.paint(q, this.rt); this.r.setRenderTarget(null); return this.finish(q, L, w);
  }
  /** The light from all sides at a later moment, read back without making the picture wait */
  look(R, [L, w], bearing) {
    const from = R.ms; R.asked = true; this.paint(daylight(L, w, bearing), R.rt); this.su.uSkyTex.value = R.rt.texture; pass(this.r, this.mSmall, this.small); this.su.uSkyTex.value = this.rt.texture; this.r.setRenderTarget(null); const done = () => { const late = R.ms - from; R.asked = false; R.lead = clamp(late * 1.6, Math.max(LEAD, R.lead * 0.8), Math.min(R.lead * 1.5, 9e5)); /* as far ahead as the card takes to answer, but one slow answer does not count for much */ const key = { ms: Math.max(L.ms, R.ms + R.lead / 3), base: this.harmonics(R.buf, new Float32Array(27)) }; if (R.to) R.next = key; else R.to = key; };
    this.r.readRenderTargetPixelsAsync(this.small, 0, 0, 32, 32, R.buf).then(done, () => { R.asked = false; });
  }
  /** The day has stopped: the sky stays as it is */
  halt() { this.run?.rt.dispose(); this.run = null; }
  /** The clouds of the dome move on, along the wind: as slowly as real ones, or while the day plays in a few seconds across the view */
  blow(dt) { const w = U.uWind.value, l = Math.hypot(w.x, w.y), k = ((this.run ? (0.014 + 0.004 * Math.min(l, 6)) / Math.max(l, 0.05) : 1e-5) * clamp(dt, 0, 100)) / 1000, v = this.du.uRoll.value; v.x -= w.x * k; v.y -= w.y * k; }
  finish({ m, sun, key, col, cover, night, moonUp, alt, beam, turb }, L, w) {
    this.spread(); this.haze = hazy(turb, cover); col = this.veil(col, key);
    const gap = gaps(cover, beam, alt), wind = (w?.wind ?? 2) * 0.00041 * 2, ang = w?.windAng ?? 0.7, sec = ((L.ms ?? 0) / 1000) % 1e5, R = this.run; if (R) U.uCloudS.value.set(gap ? broken(cover, alt) : 0, R.x - cast(key, 0), R.y - cast(key, 1)); else U.uCloudS.value.set(gap ? broken(cover, alt) : 0, -Math.cos(ang) * wind * sec, -Math.sin(ang) * wind * sec); if (gap) col = col.map((v) => v * gap);
    U.uSunDir.value.set(...key); U.uSunCol.value.set(...col); U.uNight.value = night; U.uGrey.value = smooth(0.55, 1, cover); this.du.uCover.value = cover; this.du.uSunDisc.value.set(...sun.map((v) => v * (alt > -1.5 ? 1 : 0))); this.du.uMoon.value.set(...m, moonUp); this.du.uAmb.value.copy(this.up).multiplyScalar(0.33);
    const g = this.up.clone().multiplyScalar(0.85).add(new THREE.Vector3(...col).multiplyScalar(Math.max(key[2], 0))); U.uGroundCol.value.set(g.x * 0.2, g.y * 0.19, g.z * 0.165).multiplyScalar(1 + 1.2 * U.uSnow.value);
    const vis = clamp(w?.vis ?? 26000, 250, 36000); U.uFog.value.set(1.15 / vis, 0, 0, 40);
    const lum = 0.32 * (0.3 * g.x + 0.59 * g.y + 0.11 * g.z); this.open = expose(lum) * (1 - 0.18 * U.uSnow.value); this.shade = inShade(this.up.toArray(), this.open); this.exposure ??= this.open; this.L = L; this.night = night; return this;
  }
  /** Haze takes part of the sun's beam and gives it back from the whole sky, more from the sun's side. Returns what is left of the beam */
  veil(col, key) {
    const c = U.uSH.value, l = 0.3 * col[0] + 0.59 * col[1] + 0.11 * col[2], V = this.haze, k = V * (key[2] * 0.9 + 0.13), add = (q, w) => { q.x += (col[0] * 0.55 + l * 0.45) * k * w; q.y += (col[1] * 0.55 + l * 0.45) * k * w; q.z += (col[2] * 0.55 + l * 0.5) * k * w; }, one = 1 / 0.282095, dir = 1 / 0.488603;
    add(c[0], 0.5 * one); add(c[1], 0.3 * key[1] * dir); add(c[2], (0.36 + 0.3 * key[2]) * dir); add(c[3], 0.3 * key[0] * dir); add(this.up, 0.86 + 0.3 * key[2]); return col.map((v) => v * (1 - V));
  }
  /** What was read back as nine harmonics */
  harmonics(b = this.buf, o = this.base) {
    const n = 32; o.fill(0); const A = [3.141593, 2.094395, 2.094395, 2.094395, 0.785398, 0.785398, 0.785398, 0.785398, 0.785398], w = (4 * Math.PI) / (n * n);
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const z = ((j + 0.5) / n) * 2 - 1, a = ((i + 0.5) / n - 0.5) * 2 * Math.PI, r = Math.sqrt(1 - z * z), x = r * Math.cos(a), y = r * Math.sin(a), f = z < 0 ? 0 : 1; const Y = [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)]; for (let q = 0; q < 9; q++) { const t = (Y[q] * w * f * A[q]) / Math.PI; o[q * 3] += b[k] * t; o[q * 3 + 1] += b[k + 1] * t; o[q * 3 + 2] += b[k + 2] * t; } } return o;
  }
  /** They go to the shaders, before the haze adds its part */
  spread() {
    const c = U.uSH.value, b = this.base; for (let i = 0; i < 9; i++) c[i].set(b[i * 3], b[i * 3 + 1], b[i * 3 + 2]); (this.up ??= new THREE.Vector3()).set(0, 0, 0); [[0, 0.282095], [2, 0.488603], [6, 0.315392 * 2]].forEach(([i, k]) => this.up.addScaledVector(c[i], k));
  }
}
