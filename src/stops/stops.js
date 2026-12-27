// Bus stops. The nearest few are full models with their own printed sheet and a board that shows real arrivals;
// the rest are light copies in one draw call each.
import * as THREE from 'three';
import { material, plain, HEAD, MIRROR, geometry, once, tier } from '../gfx/common.js';
import { M, kitMaterial, kitDepth } from '../world/kit.js';
import { festive } from '../world/festive.js';
import { placeStops } from '../model/stops.js';
import { hash } from '../util.js';
import { form, distant, S, G, LED } from './form.js';
import { drawStop, drawBoard, drawPosters, boardRows, bound, town } from './sheet.js';
import { warm } from '../porches/ahead.js';

const VS = /* glsl */ `in vec3 position; in vec4 aN, aCol; in vec2 aUv; uniform vec4 uStop, uFlag; out vec3 vP, vN, vL; out vec2 vUv; flat out vec4 vC;
void main(){ bool f = aN.w > .5; vec4 at = f ? uFlag : uStop; float c = cos(at.w), s = sin(at.w); vec3 p = position, n = aN.xyz; vL = f ? p+vec3(0.,9.,0.) : p; vP = at.xyz+vec3(p.x*c-p.y*s, p.x*s+p.y*c, p.z); vN = vec3(n.x*c-n.y*s, n.x*s+n.y*c, n.z); vUv = aUv; vC = vec4(aCol.rgb/255., aCol.a); gl_Position = uVP*vec4(vP,1.); }`;
const FS = /* glsl */ `in vec3 vP, vN, vL; in vec2 vUv; flat in vec4 vC; out vec4 o; uniform sampler2D uSheet, uLed, uPost; uniform float uAd, uOn; ${MIRROR}
/** Light of the shelter's two lamp strips on a point inside it */
vec3 strips(vec3 l, vec3 n){ vec3 s = vec3(0.); for (int i = 0; i < 2; i++) { vec3 d = vec3(clamp(l.x, i == 0 ? -1.65 : .45, i == 0 ? -.45 : 1.65), .02, 2.46)-l; float q = dot(d,d); s += vec3(1.,.93,.80)*max(dot(n,d/sqrt(q))*.85+.15,0.)/(q+.25); } return s*.2; }
void main(){
  int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam); if (dot(n,v) > 0.) n = -n; vec3 alb = srgb(vC.rgb), em = vec3(0.); float rough = .6, metal = 0., on = smoothstep(.2,.5,uNight), sun = sunShadow(vP,n), px = length(vP-uCam)*uPx;
  bool in_ = vL.y < 3.; float roof = in_ ? smoothstep(2.62,2.4,vL.z)*smoothstep(2.6,2.2,abs(vL.x)) : 0., deep = roof*smoothstep(-1.25,.55,vL.y), ao = groundAO(vP.xy)*mix(1.,.5,deep); ao = mix(ao, ao*.72, roof*max(-n.z,0.)); ao *= mix(.6,1.,smoothstep(-.02,.4,vL.z-.1+n.z));
  if (m == ${S.steel}) { rough = .42; metal = .15; alb *= .9+.2*noise(vP.xy*.7+vP.z).r; }
  else if (m == ${S.trim}) { rough = .36; metal = .75; }
  else if (m == ${S.wood}) { float g = noise(vec2(vL.x*.35, vL.y*3.1+vL.z*2.3)).r, f = noise(vec2(vL.x*2.2, vL.y*24.+vL.z*17.)).g; alb *= mix(.62,1.22,g)*mix(1.,.72+.5*f,smoothstep(.02,.004,px)); rough = .5; }
  else if (m == ${S.pad}) { vec4 a = noise(vP.xy*.31), b = noise(vP.xy*2.1); alb *= .72+.34*a.r+.14*b.g; vec2 j = abs(fract(vL.xy*vec2(1./1.25,1.)+vec2(.5,.02))-.5); float w = max(px*1.2,.006); alb *= 1.-.45*n.z*max(smoothstep(w*1.6,w*.4,j.x*1.25),smoothstep(w*1.6,w*.4,j.y)); alb *= 1.-.25*uWet; rough = .85-.45*uWet; }
  else if (m == ${S.strip}) { em = vec3(1.,.95,.86)*on*2.2; alb = vec3(.8); }
  else if (m == ${S.sheet}) { alb = srgb(texture(uSheet,vUv).rgb); rough = .5; }
  else if (m == ${S.flag}) { alb = srgb(texture(uSheet,vUv).rgb)*.92; rough = .35; em = alb*lampLight(vP,vec3(0.,0.,1.))*.5; }
  else if (m == ${S.bolt}) { rough = .3; metal = .9; }
  else if (m == ${S.black}) { rough = .55; }
  else if (m == ${S.poster}) { vec2 q = vec2((vUv.x+uAd)*.5, vUv.y); alb = srgb(texture(uPost,q).rgb); vec2 e = abs(vUv-.5)*2.; em = alb*on*(.46-.14*max(e.x*e.x,e.y*e.y)); alb *= .8; rough = .5; }
  else if (m == ${S.led}) { vec2 N = vec2(${LED[0]}.,${LED[1]}.), q = vec2(vUv.x,1.-vUv.y); float w = fwidth(vUv.x)*N.x, near = textureLod(uLed,(floor(q*N)+.5)/N,0.).r, far = texture(uLed,q).r, dotty = smoothstep(.46,.46-max(w,.12),length(fract(q*N)-.5)); float t = mix(smoothstep(.25,.7,near)*dotty, far*.62, smoothstep(.35,.8,w)); alb = vec3(.012)+vec3(.02)*dotty*smoothstep(.6,.2,w); em = vec3(1.,.50,.06)*t*uOn*mix(1.9,.62,on)*(1.+.9*uSunCol.g*sun); rough = .4; }
  if (m != ${S.sheet} && m != ${S.poster} && m != ${S.led} && m != ${S.strip} && deep < .3) alb = snowy(alb,n.z,vP.xy,rough);
  vec3 c = shade(alb,n,vP,rough,metal,ao,sun)+em; if (in_ && on > 0. && vL.z < 2.55) c += alb*(1.-metal*.6)*strips(vL,n)*on*1.15;
  o = vec4(fog(c,vP),soft_); }`;
const GLASS = /* glsl */ `in vec3 vP, vN, vL; in vec2 vUv; flat in vec4 vC; out vec4 o; ${MIRROR}
void main(){
  int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam); if (dot(n,v) > 0.) n = -n; float on = smoothstep(.2,.5,uNight), nv = max(-dot(v,n),0.), f = .055+.945*pow(1.-nv,5.), sun = sunShadow(vP,n), px = length(vP-uCam)*uPx; vec3 h = normalize(uSunDir-v), c = mirror(reflect(v,n),vP)*f*(1.-.45*on)+uSunCol*sun*pow(max(dot(n,h),0.),900.)*5.; float a = f;
  if (m == ${G.pane}) { // rows of dots so that nobody walks into it, dust that gathers below, a tint at a slant
    float d = 0.; vec2 q = vec2(abs(vL.x) > 2.05 ? vL.y : vL.x, vL.z); for (int i = 0; i < 2; i++) { float y = q.y-(i == 0 ? 1.02 : 1.52); vec2 g = vec2(fract(q.x/.075)-.5, y/.075); d = max(d, smoothstep(.34,.34-max(px/.075,.06),length(g))); } float w = noise(q*.9+vP.xy*.1).r, dust = .045+.10*smoothstep(1.,.25,vL.z)*w+.05*noise(q*vec2(4.,.7)).g*w;
    vec3 L = irradiance(n)*.5+uSunCol*sun*abs(dot(n,uSunDir))*.45+vec3(1.,.93,.8)*on*.16; float k = clamp(d*.82+dust*(1.-.3*on),0.,1.); c += vec3(.86,.88,.86)*L*k*(1.-a); a = 1.-(1.-a)*(1.-k); a = max(a, .07+.10*(1.-nv)); }
  vec3 s = fog(c/max(a,1e-3),vP); o = vec4(s*a,a); }`;
const DEEP = 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }';

const NEAR = [70, 100, 125, 150], SLOTS = [3, 5, 6, 8], ASK = 45000, REACH = 75; // m from the eye at which a stop becomes a full model; how many at once; ms between questions about one stop; m within which its board is read
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), texture = (c, a = 4) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = a; return t; };

export class Stops {
  /** info: what is known about each stop (transport.json); `ask(id)` gives arrivals; `live`: the time on show is now */
  constructor(e, d, info = {}) {
    this.e = e; this.d = d; this.list = placeStops(d); this.slots = []; this.routes = new Map(); this.ask = null; this.live = false; this.known = new Map(); this.level = Math.min(e.level | 0, 3); this.festive = null; const g = d.ground, sh = [], fl = [];
    this.list.forEach((s, i) => { const o = info[d.stops[i][0]] || {}, yaw = s.side < 0 ? s.a + Math.PI : s.a, on = o.shelter ?? s.sh, x = s.x + Math.cos(s.a) * 2.95, y = s.y + Math.sin(s.a) * 2.95; Object.assign(s, { yaw, z: g(s.x, s.y), kind: { sh: on, led: o.board !== 'timetable' && (on || o.board === 'realtime'), bench: !!o.bench && !on }, flag: [x, y, g(x, y), s.a + Math.PI / 2], ad: hash(i * 7) < 0.5 ? 0 : 1 }); s.far = [on ? sh.push([s.x, s.y, s.z, yaw, hash(i * 7) * 9]) - 1 : -1, fl.push([...s.flag, 0]) - 1]; });
    const kits = distant(M), all = [145, 185, 40, 3200]; this.far = [sh, fl].map((rows, j) => { const A = new Float32Array(rows.flatMap((r) => r.slice(0, 4))), B = new Float32Array(rows.flatMap((r) => [1, 1, 1, r[4]])); return e.add(kits[j].geo(all, A, B), kitMaterial(), { depth: kitDepth(e), maps: [true, true, false], order: 2 }); });
    this.post = canvas(tier.fine ? 1024 : 512, tier.fine ? 850 : 425); this.uPost = { value: texture(this.post) }; this.ready = !document.fonts?.load; document.fonts?.load(`600 20px "Noto Sans Georgian"`, 'ა1').finally(() => (this.ready = true));
    { const u = { uStop: { value: new THREE.Vector4() }, uFlag: { value: new THREE.Vector4() }, uSheet: { value: null }, uLed: { value: null }, uPost: this.uPost, uAd: { value: 0 }, uOn: { value: 1 } }, o = { side: THREE.DoubleSide }; // the three shaders of a full model, which slot() makes only when a stop is near
      this.warm = [warm(e, material(VS, FS, u, o), plain(HEAD + VS, DEEP, { ...e.depthUniforms(), uStop: u.uStop, uFlag: u.uFlag }, o)), warm(e, material(VS, GLASS, u, { ...o, transparent: true, premultipliedAlpha: true, depthWrite: false }))]; }
  }
  setRoutes(list) { for (const r of list) this.routes.set(r.ref, r); (globalThis.requestIdleCallback || setTimeout)(() => town(this.d)); }
  /** The season's poster hangs as long as the Christmas lights do */
  setDate(date) { const on = festive(date); if (on === this.festive) return; this.festive = on; this.redo = true; }
  /** What a stop says about itself */
  facts(i) { const s = this.d.stops[i], p = this.list[i]; return { name: s[1], no: (s[0] || '').split(':')[1] || '', x: p.x, y: p.y, routes: s[5].map((q) => this.routes.get(q)).filter(Boolean).map((r) => ({ ref: r.ref, mini: r.mini, dirs: r.dirs, to: bound(r, p) })) }; }
  slot() {
    const c = canvas(this.level ? 1024 : 512, this.level ? 1024 : 512), l = canvas(...LED), u = { uStop: { value: new THREE.Vector4() }, uFlag: { value: new THREE.Vector4() }, uSheet: { value: texture(c, this.level > 1 ? 8 : 4) }, uLed: { value: texture(l) }, uPost: this.uPost, uAd: { value: 0 }, uOn: { value: 1 } }, o = { side: THREE.DoubleSide }, first = this.mesh({ sh: true, led: true });
    const s = { i: -1, c, l, u, solid: this.e.add(first.k, material(VS, FS, u, o), { depth: plain(HEAD + VS, DEEP, { ...this.e.depthUniforms(), uStop: u.uStop, uFlag: u.uFlag }, o), maps: [true, true, false], order: 2 }), glass: this.e.add(first.g, material(VS, GLASS, u, { ...o, transparent: true, premultipliedAlpha: true, depthWrite: false }), { order: 13 }) }; this.show(s, false); this.slots.push(s); return s;
  }
  mesh(kind) { const f = form(kind); f.geo ??= Object.fromEntries(['k', 'g'].filter((q) => f[q]).map((q) => { const m = f[q]; return [q, geometry({ position: [new Float32Array(m.p), 3], aN: [new Int8Array(m.n), 4, true], aCol: [new Uint8Array(m.c), 4], aUv: [new Float32Array(m.u), 2] }, new Uint16Array(m.i), [0, 0, 1.4, 4.6])]; })); return f.geo; }
  show(s, on) { this.e.show(s.solid, on); this.e.show(s.glass, on && !!s.kind?.sh); }
  /** Swaps a stop between its light copy and a full model */
  hide(i, on) { const p = this.list[i]; this.far.forEach((m, k) => { const j = p.far[k], a = m.geometry.attributes.iA; if (j < 0) return; a.array[j * 4 + 2] = on ? -9000 : k ? p.flag[2] : p.z; a.needsUpdate = true; }); }
  take(s, i) {
    if (s.i >= 0) this.hide(s.i, false); s.i = i; if (i < 0) return this.show(s, false); const p = this.list[i], o = this.facts(i); s.kind = p.kind; s.o = o; s.u.uStop.value.set(p.x, p.y, p.z, p.yaw); s.u.uFlag.value.set(...p.flag); s.u.uAd.value = p.ad; const f = this.mesh(p.kind); for (const [m, q] of [[s.solid, f.k], [s.glass, f.g]]) if (q) { m.geometry = q; if (m.userData.shadow) m.userData.shadow.geometry = q; m.matrixWorld.makeTranslation(p.x, p.y, p.z); m.userData.shadow?.matrixWorld.copy(m.matrixWorld); }
    drawStop(s.c, o, this.d); s.u.uSheet.value.needsUpdate = true; s.shown = null; this.write(s); this.hide(i, true); this.show(s, true); if (this.e.sh?.c) this.e.sh.c[0].key = '';
  }
  /** Fills the board: minutes only where they are known now, otherwise the routes that call here */
  write(s) {
    if (!s.kind.led) return; const rows = boardRows(s.o.routes, this.known.get(this.d.stops[s.i][0]), Date.now(), this.live);
    const key = JSON.stringify(rows); if (key === s.shown) return; s.shown = key; drawBoard(s.l, rows); s.u.uLed.value.needsUpdate = true;
  }
  update(w, t) {
    const eye = w.eye, e = this.e, near = NEAR[this.level]; if (this.redo && this.slots.length) { this.redo = false; drawPosters(this.post, this.festive); this.uPost.value.needsUpdate = true; }
    const on = eye[2] < 700 && Math.hypot(eye[0] - 145, eye[1] - 185) < 4200; for (const m of this.far) e.show(m, on && !this.off); if (!this.ready || this.off || !this.routes.size) return;
    const D = (p) => Math.hypot(p.x - eye[0], p.y - eye[1], p.z + 1.5 - eye[2]), want = []; for (let i = 0; i < this.list.length; i++) { const q = D(this.list[i]); if (q < near) want.push([q, i]); } want.sort((a, b) => a[0] - b[0]); want.length = Math.min(want.length, SLOTS[this.level]); const ids = new Set(want.map((q) => q[1]));
    for (const s of this.slots) if (s.i >= 0 && !ids.has(s.i) && D(this.list[s.i]) > near * 1.1) this.take(s, -1);
    const have = new Set(this.slots.map((s) => s.i)), next = want.find((q) => !have.has(q[1])); if (next) { const s = this.slots.find((q) => q.i < 0) || (this.slots.length < SLOTS[this.level] ? this.slot() : this.slots.reduce((a, b) => (D(this.list[a.i]) > D(this.list[b.i]) ? a : b))); this.take(s, next[1]); } // one a frame
    if (t - (this.at || 0) < 1000) return; this.at = t; let best = null; for (const s of this.slots) if (s.i >= 0) { this.write(s); const q = D(this.list[s.i]); if (s.kind.led && q < REACH && (!best || q < best[0])) best = [q, s]; } if (best) this.read(best[1]);
  }
  /** Asks for the arrivals at the nearest board, now and then */
  async read(s) { const id = this.d.stops[s.i][0], a = this.known.get(id), now = Date.now(); if (!this.ask || !this.live || !id || document.hidden || this.busy || (a && now - a.asked < ASK)) return; this.known.set(id, { ...a, asked: now }); this.busy = true; try { const r = await this.ask(id); this.known.set(id, r?.arrivals ? { asked: now, t: r.t || now, list: r.arrivals } : { asked: now }); } catch { this.known.set(id, { ...a, asked: now }); } finally { this.busy = false; } }
  /** Arrivals that the app has read for itself */
  heard(id, r) { if (r?.arrivals) this.known.set(id, { asked: Date.now(), t: r.t || Date.now(), list: r.arrivals }); }
}
