// Everything that moves on top of the still drawing. Each overlay tests itself against the drawing's depth.
import * as THREE from 'three';
import { hex, hash, clamp, smooth } from './util.js';
import { polygon } from './model/ground.js';

const HEAD = /* glsl */ `precision highp float; precision highp int; uniform mat4 uVP; uniform sampler2D uDepth; uniform vec2 uRes; uniform float uPx, uNight, uT; uniform vec3 uView, uKey, uSky, uSunDir;
float behind(float e){ return gl_FragCoord.z - e/2600. - texture(uDepth, gl_FragCoord.xy/uRes).r; } // > 0 when a building stands in front
float tone(float v){ return pow(1.-exp(-v*1.5), .4545); } vec3 tone(vec3 c){ return pow(1.-exp(-c*1.5), vec3(.4545)); }
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`;
const VHEAD = HEAD.replace(/float behind[^\n]*\n/, '\n');
export function material(engine, vs, fs, u = {}, o = {}) { const e = engine.u; return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VHEAD + vs, fragmentShader: HEAD + fs, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { uVP: e.uVP, uDepth: engine.pu.uDepth, uRes: engine.res ??= { value: new THREE.Vector2() }, uPx: e.uPx, uNight: e.uNight, uT: engine.pu.uTime, uView: e.uView, uKey: e.uKey, uSky: e.uSky, uSunDir: e.uSunDir, ...u }, ...o }); }
export class Layer { constructor(engine) { this.e = engine; this.scene = new THREE.Scene(); this.visible = true; } add(g, m, C = THREE.Mesh) { const q = new C(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; this.scene.add(q); return q; } draw(r, cam) { r.render(this.scene, cam); } }
const F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);

/** Lakes: waterlines drawn parallel to the shore, as on survey maps, over water that answers wind, rain and light */
export class Lakes extends Layer {
  constructor(engine, lakes, datum) {
    super(engine); this.u = { uWind: { value: new THREE.Vector2(1, 0) }, uRain: { value: 0 }, uIce: { value: 0 }, uPaper: engine.pu.uPaper, uRender: engine.u.uRender };
    for (const l of lakes) {
      const xs = l.ring.map((p) => p[0]), ys = l.ring.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, n = 128, d = new Uint8Array(n * n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + (i / (n - 1)) * w, y = y0 + (j / (n - 1)) * h; let m = 1e9; for (let k = 0; k < l.ring.length; k++) { const a = l.ring[k], b = l.ring[(k + 1) % l.ring.length], ux = b[0] - a[0], uy = b[1] - a[1], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1)); m = Math.min(m, Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t)); } d[j * n + i] = Math.min(m * 1.6, 255); }
      const tx = new THREE.DataTexture(d, n, n, THREE.RedFormat); tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.needsUpdate = true; const g = polygon(l.ring);
      this.add(g, material(engine, `in vec2 position; out vec2 vP; uniform float uZ; void main(){ vP = position; gl_Position = uVP*vec4(position, uZ, 1.); }`, `in vec2 vP; out vec4 o; uniform sampler2D uD; uniform vec4 uB; uniform vec2 uWind; uniform float uRain, uIce, uRender; uniform vec3 uPaper;
void main(){ if (behind(1.5) > 0.) discard; float d = texture(uD, (vP-uB.xy)/uB.zw).r*255./1.6, sp = length(uWind), a = 0.; vec2 w = uWind/max(sp,.1); vec2 q = vP-w*uT*(1.+sp*.5);
  for (int i = 1; i < 6; i++) { float r = 3.2*pow(float(i), 1.55)+sin(uT*.35+float(i)*1.7+vP.x*.02)*.6; a += (1.-smoothstep(.35,1.15,abs(d-r)/uPx))*(.5-.075*float(i)); }
  float n = vn(q*vec2(.11,.11)+vn(q*.04)*3.), m = vn(q*.31-uT*.12), rip = smoothstep(.56,.74,n*.62+m*.38)*smoothstep(.2,4.,sp)*(1.-uIce);
  vec3 deep = mix(vec3(.55,.72,.80), vec3(.075,.16,.27), uNight), sky = mix(vec3(.80,.89,.94), vec3(.14,.25,.40), uNight), c = mix(sky, deep, smoothstep(2.,70.,d)*.75+.1); c = mix(c, sky*1.06, rip*.55);
  float dr = h2(floor(vP/1.7)+floor(uT*7.)); a += step(1.-uRain*.09, dr)*.4; c = mix(c, vec3(.93,.95,.97)*(1.-.7*uNight), uIce); c *= mix(.72, 1., clamp(tone(dot(uKey+uSky, vec3(.36))), 0., 1.))+.12*uNight; vec3 ink = mix(vec3(.18,.36,.48), vec3(.55,.75,.92), uNight); c = mix(mix(uPaper, vec3(1.), .5*(1.-uNight)), c, uRender); o = vec4(mix(c, ink, clamp(a,0.,.75)), 1.); }`, { ...this.u, uD: { value: tx }, uB: { value: new THREE.Vector4(x0, y0, w, h) }, uZ: { value: l.level - datum + 0.15 } }));
    }
  }
}

/** Pools of light under street lamps after dark */
export class Lamps extends Layer {
  constructor(engine, pos) { super(engine); const n = pos.length / 4, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 4)); void n; const o = { blending: THREE.AdditiveBlending };
    this.add(g, material(engine, `in vec4 position; out float vK; void main(){ vK = position.w; gl_Position = uVP*vec4(position.xyz-vec3(0.,0.,position.w*7.), 1.); gl_PointSize = clamp(26./uPx, 5., 240.); }`, `in float vK; out vec4 o; void main(){ vec2 q = gl_PointCoord*2.-1.; q.y *= 1.45; float d = length(q); if (d > 1. || behind(5.) > 0.) discard; o = vec4(vec3(1.,.70,.36), pow(1.-d,2.)*.36*vK*uNight); }`, {}, o), THREE.Points);
    this.add(g, material(engine, `in vec4 position; void main(){ gl_Position = uVP*vec4(position.xyz, 1.); gl_PointSize = clamp(1.6/uPx, 1.6, 12.); }`, `out vec4 o; void main(){ float d = length(gl_PointCoord*2.-1.); if (d > 1. || behind(1.) > 0.) discard; o = vec4(1.,.86,.6, (1.-d)*uNight); }`, {}, o), THREE.Points); }
  draw(r, cam) { if (this.e.u.uNight.value > 0.02 && this.e.u.uRender.value > 0.1) super.draw(r, cam); }
}

/** Constant-width lines lying on the ground: bus routes, section line, paths */
export function groundRibbon(lines, ground, lift = 0.8) { // [{pts:[[x,y]..], id}]
  const p = [], d = [], s = [], ix = [];
  for (const { pts, id = 0 } of lines) { const q = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 14)); for (let k = 1; k <= n; k++) q.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
    let len = 0, last = 0; q.forEach((b, i) => { const a = q[Math.max(i - 1, 0)], c = q[Math.min(i + 1, q.length - 1)]; if (i) len += Math.hypot(b[0] - a[0], b[1] - a[1]); const dir = (u, v) => { const x = v[0] - u[0], y = v[1] - u[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, u = i ? dir(a, b) : dir(b, c), v = i < q.length - 1 ? dir(b, c) : u, k = 1 / Math.max(1 + u[0] * v[0] + u[1] * v[1], 0.5), m = [-(u[1] + v[1]) * k, (u[0] + v[0]) * k], z = ground(b[0], b[1]) + lift, j = p.length / 3; p.push(b[0], b[1], z, b[0], b[1], z); d.push(...m, -m[0], -m[1]); s.push(len, 1, id, len, -1, id); if (i) ix.push(last, last + 1, j, last + 1, j + 1, j); last = j; }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', F(p, 3)); g.setAttribute('aDir', F(d, 2)); g.setAttribute('aS', F(s, 3)); g.setIndex(ix); return g;
}
export const ribbonMaterial = (engine, u = {}) => material(engine, `in vec3 position, aS; in vec2 aDir; uniform float uW, uOff; out vec3 vS; void main(){ vS = aS; gl_Position = uVP*vec4(position+vec3(aDir*(uW*uPx+uOff*aS.y), 0.), 1.); }`, `in vec3 vS; uniform vec3 uC; uniform float uA, uFlow, uDash; out vec4 o; void main(){ float a = uA*(1.-smoothstep(.62,1.,abs(vS.y))), s = vS.x/uPx; if (behind(3.) > 0.) a *= .22; if (uDash > 0. && mod(s, uDash*1.6) > uDash) discard; vec3 c = mix(uC, uC*1.25+.12, uNight); if (uFlow > 0.) { float k = mod(s-uT*26.+abs(vS.y)*7., 34.); c = mix(c, vec3(1.), .75*smoothstep(0.,1.5,k)*smoothstep(7.,5.,k)); } o = vec4(c, a); }`, { uW: { value: 2 }, uOff: { value: 0 }, uC: { value: new THREE.Vector3(0, 0.5, 0.4) }, uA: { value: 0.8 }, uFlow: { value: 0 }, uDash: { value: 0 }, ...u });

/** Buses and minibuses as small models. They are enlarged at small scales so they stay readable, and true to size close up. */
export class Vehicles extends Layer {
  constructor(engine, max = 220) {
    super(engine); this.max = max; const p = [], n = [], ix = [], face = (a, b, c, d, m) => { const i = p.length / 3; p.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) n.push(...m); ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }, h = 0.5, z0 = 0.1;
    face([-h, -h, 1], [h, -h, 1], [h, h, 1], [-h, h, 1], [0, 0, 1]); face([-h, -h, z0], [h, -h, z0], [h, -h, 1], [-h, -h, 1], [0, -1, 0]); face([h, h, z0], [-h, h, z0], [-h, h, 1], [h, h, 1], [0, 1, 0]); face([h, -h, z0], [h, h, z0], [h, h, 1], [h, -h, 1], [1, 0, 0]); face([-h, h, z0], [-h, -h, z0], [-h, -h, 1], [-h, h, 1], [-1, 0, 0]);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', F(p, 3)); g.setAttribute('aN', F(n, 3)); g.setIndex(ix); this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); for (const k of [this.a, this.b]) k.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.a); g.setAttribute('aQ', this.b); g.instanceCount = 0; this.g = g;
    const vs = `in vec3 position, aN; in vec4 aP, aQ; uniform float uShadow; out vec3 vN, vL; flat out vec3 vC; flat out float vM, vSel; void main(){ float mini = aQ.x, k = max(1., (mini > .5 ? 15. : 21.)*uPx/(mini > .5 ? 6.6 : 12.)); vec3 s = mini > .5 ? vec3(6.6,2.15,2.75) : vec3(12.,2.55,3.1); vec2 d = vec2(cos(aP.w), sin(aP.w)); vec3 l = position*s*k*(1.+.25*aQ.z); if (uShadow > .5) { l.xy *= 1.06; l.z *= .0; } vec3 w = vec3(d*l.x+vec2(-d.y,d.x)*l.y, l.z+.25); if (uShadow > .5) w.xy -= uSunDir.xy/max(uSunDir.z,.35)*position.z*s.z*k; vN = vec3(d*aN.x+vec2(-d.y,d.x)*aN.y, aN.z); vL = position; vM = mini; vSel = aQ.z; vC = mini > .5 ? vec3(.16,.36,.86) : vec3(0.,.62,.48); gl_Position = uVP*vec4(aP.xyz+w, 1.); }`;
    this.shadow = this.add(g, material(engine, vs, `in vec3 vN, vL; flat in vec3 vC; flat in float vM, vSel; out vec4 o; void main(){ if (behind(2.) > 0.) discard; o = vec4(.05,.07,.12,.42*(1.-uNight)*clamp(uKey.g*uSunDir.z*1.6, 0.05, 1.)); }`, { uShadow: { value: 1 } }, { depthTest: true, depthWrite: true }));
    this.add(g, material(engine, vs, `in vec3 vN, vL; flat in vec3 vC; flat in float vM, vSel; out vec4 o; void main(){ float hid = step(0., behind(6.)); vec3 c = vC; float ax = abs(vN.z) > .5 ? 0. : 1., side = abs(vL.y) > .499 ? 1. : 0.; float win = ax*step(.45,vL.z)*step(vL.z,.86)*(side > .5 ? step(.06, fract((vL.x+.5)*(vM > .5 ? 4. : 7.))) : 1.); vec3 body = mix(vec3(.96), c, vL.z < .4 || ax < .5 ? .92 : .85); c = mix(body, vec3(.16,.2,.26), win*.88); c = mix(c, vec3(1.,.86,.55), win*uNight*.9); float lit = .62+.38*max(dot(vN, normalize(uSunDir+vec3(0.,0.,.5))),0.); c *= mix(lit, .9, uNight*.6); if (vN.x*0.+vL.x > .499 && ax > .5 && vL.z < .35) c = mix(c, vec3(1.,.97,.85), uNight); vec2 e = abs(vL.xy); float ed = ax < .5 ? smoothstep(.44,.5,max(e.x,e.y)) : 0.; c = mix(c, c*.55, ed*.5); o = vec4(c, mix(1.,.3,hid)); }`, { uShadow: { value: 0 } }, { depthTest: true, depthWrite: true }));
  }
  /** list: [{x, y, z, a, mini, sel}] */
  update(list) { const n = Math.min(list.length, this.max); for (let i = 0; i < n; i++) { const v = list[i]; this.a.setXYZW(i, v.x, v.y, v.z, v.a); this.b.setXYZW(i, v.mini ? 1 : 0, 0, v.sel ? 1 : 0, 0); } this.a.needsUpdate = this.b.needsUpdate = true; this.g.instanceCount = n; }
}

/** Bus stops: a kerb, a pole with its sign and, where one is mapped, a glass shelter. Enlarged at small scales like the vehicles. */
const POLE = 3.2;
export class Stops extends Layer {
  constructor(engine, places, ground) {
    super(engine); this.list = places.map((q) => ({ ...q, z: ground(q.x, q.y) })); const p = [], n = [], m = [], ix = [];
    const box = (x0, x1, y0, y1, z0, z1, kind) => { for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1]]) { const lo = [x0, y0, z0], hi = [x1, y1, z1], u = (ax + 1) % 3, v = (ax + 2) % 3, i = p.length / 3; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const c = []; c[ax] = s > 0 ? hi[ax] : lo[ax]; c[u] = a ? hi[u] : lo[u]; c[v] = b ? hi[v] : lo[v]; p.push(...c); const q = [0, 0, 0]; q[ax] = s; n.push(...q); m.push(kind); } ix.push(i, i + 1, i + 2, i, i + 2, i + 3); } }; // x along the kerb, y away from the road
    box(-4.2, 4.2, -0.5, 2.3, 0, 0.18, 0); box(3.1, 3.3, 0, 0.2, 0, POLE, 1); // kerb, pole
    box(-2.4, 2.4, 0.3, 2.1, 2.35, 2.55, 2); box(-2.3, 2.3, 1.85, 1.95, 0.3, 2.35, 3); box(-2.35, -2.25, 0.6, 1.95, 0.3, 2.35, 3); box(2.25, 2.35, 0.6, 1.95, 0.3, 2.35, 3); box(-1.7, 1.7, 1.2, 1.7, 0.5, 0.62, 2); // shelter: roof, glass, bench
    const g = new THREE.InstancedBufferGeometry(), N = this.list.length; g.setAttribute('position', F(p, 3)); g.setAttribute('aN', F(n, 3)); g.setAttribute('aK', F(m, 1)); g.setIndex(ix); this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); g.setAttribute('aP', this.a); g.setAttribute('aQ', this.b); g.instanceCount = 0; this.g = g;
    this.add(g, material(engine, `in vec3 position, aN; in float aK; in vec4 aP, aQ; out vec3 vN; flat out float vK, vS; void main(){ float k = max(1., 1.6*uPx); vec2 d = vec2(cos(aP.w), sin(aP.w)), o = vec2(-d.y, d.x)*aQ.x; vec3 l = position*k; if (aK > 1.5 && aQ.y < .5) l = vec3(0.); vN = vec3(d*aN.x+o*aN.y, aN.z); vK = aK; vS = aQ.z; gl_Position = uVP*vec4(aP.xyz+vec3(d*l.x+o*l.y, l.z+.2), 1.); }`, `in vec3 vN; flat in float vK, vS; out vec4 o; void main(){ vec3 mark = vS > 1.5 ? vec3(.83,.13,.16) : vec3(.95,.66,.10), c = vK < .5 ? vec3(.80,.82,.83) : vK < 2.5 ? vec3(.13,.19,.26) : vec3(.55,.74,.82); if (vS > .5 && vK < 2.5) c = mark; c *= mix(.66+.34*max(dot(vN, normalize(uSunDir+vec3(0.,0.,.5))),0.), .72, uNight*.7); float a = vK > 2.5 ? .55 : 1.; o = vec4(c, behind(6.) > 0. ? a*.3 : a); }`, {}, { depthTest: true, depthWrite: true }));
  }
  get k() { return Math.max(1, 1.6 * this.e.u.uPx.value); }
  /** Top of the pole, where the sign hangs */
  top(i) { const q = this.list[i], k = this.k, u = 3.2 * k, v = 0.1 * k * q.side; return [q.x + Math.cos(q.a) * u - Math.sin(q.a) * v, q.y + Math.sin(q.a) * u + Math.cos(q.a) * v, q.z + POLE * k]; }
  /** ids: stops to draw; busy: Map of stops where a vehicle stands now; sel: the selected one */
  update(ids, busy, sel) { const key = `${ids.length}:${ids[0]}:${ids.at(-1)}:${[...busy.keys()]}:${sel}`; if (key === this.key) return; this.key = key; ids.forEach((i, j) => { const q = this.list[i]; this.a.setXYZW(j, q.x, q.y, q.z, q.a); this.b.setXYZW(j, q.side, q.sh ? 1 : 0, sel === i ? 2 : busy.has(i) ? 1 : 0, 0); }); this.a.needsUpdate = this.b.needsUpdate = true; this.g.instanceCount = ids.length; }
}

/** Highlight for the building under the cursor or selected */
export class Pick extends Layer {
  constructor(engine, b) { super(engine); this.b = b; this.set(null); this.u = { uA: { value: 0.5 } }; const g = new THREE.BufferGeometry(); for (const k of ['position', 'aN']) g.setAttribute(k, b.mesh.attributes[k]); this.g = g; this.m = this.add(g, material(engine, `in vec3 position, aN; out vec3 vN; void main(){ vN = aN; gl_Position = uVP*vec4(position, 1.); }`, `in vec3 vN; uniform float uA; out vec4 o; void main(){ if (behind(1.2) > 0.) discard; vec3 c = mix(vec3(.93,.22,.17), vec3(1.,.55,.35), uNight); o = vec4(c*(.8+.2*vN.z), uA); }`, this.u)); this.m.visible = false; }
  set(id, a = 0.55) { if (id === this.id) return; this.id = id; if (!this.g) return; this.m.visible = id != null; this.u.uA.value = a; if (id != null) { const s = this.b.ranges[id], e = this.b.ranges[id + 1]; this.g.setIndex(new THREE.BufferAttribute(this.b.mesh.index.array.slice(s, e), 1)); } }
}

/** Rain, snow and wind. Fall speed and drift use the real wind, projected into the drawing. */
export class Weather extends Layer {
  constructor(engine, n = 2600) {
    super(engine); const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = hash(i + 11); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', F([-1, 0, 1, 0, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); this.g = g; this.n = n;
    this.u = { uV: { value: new THREE.Vector2() }, uSnow: { value: 0 }, uAmt: { value: 0 }, uAsp: { value: new THREE.Vector2() } };
    this.p = this.add(g, material(engine, `in vec2 position; in vec4 aS; uniform vec2 uV, uAsp; uniform float uSnow; out vec2 vQ; out float vK; void main(){ float k = .6+aS.z*.8; vec2 v = uV*k, p = fract(aS.xy+v*uT)*1.3-.15; vec2 d = normalize(v*uAsp+1e-5); if (uSnow > .5) { p.x += sin(uT*(.6+aS.w)+aS.z*40.)*.008; p = p*2.-1.; p += position.xy*vec2(1.,1.)*vec2(1.7+2.6*aS.z)/uAsp*2.-vec2(0.,1.)/uAsp; vQ = vec2(position.x, position.y*2.-1.); } else { p = p*2.-1.; float L = 16.+26.*aS.z; p += (d*position.y*L+vec2(-d.y,d.x)*position.x*.55)/uAsp*2.; vQ = vec2(0., position.y); } vK = aS.w; gl_Position = vec4(p, 0., 1.); }`, `in vec2 vQ; in float vK; uniform float uSnow, uAmt; out vec4 o; void main(){ if (uSnow > .5) { float d = length(vQ); if (d > 1.) discard; o = vec4(mix(vec3(.62,.70,.80), vec3(.95), uNight*.8+.2), (1.-d*d)*(.55+.4*vK)); } else o = vec4(mix(vec3(.27,.40,.52), vec3(.70,.82,.95), uNight), vQ.y*(1.-vQ.y)*4.*(.32+.38*vK)); }`, this.u));
    const w = new Float32Array(420 * 4); for (let i = 0; i < w.length; i++) w[i] = hash(i + 501); const gw = new THREE.InstancedBufferGeometry(); gw.setAttribute('position', F(Array.from({ length: 26 }, (_, i) => [Math.floor(i / 2) / 12, i % 2 ? 1 : -1]).flat(), 2)); gw.setIndex(Array.from({ length: 12 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat()); gw.setAttribute('aS', new THREE.InstancedBufferAttribute(w, 4)); this.wu = { uW: { value: new THREE.Vector2(1, 0) }, uB: { value: new THREE.Vector4(-1000, -1760, 2290, 3890) } };
    this.wind = this.add(gw, material(engine, `in vec2 position; in vec4 aS; uniform vec2 uW; uniform vec4 uB; out vec2 vQ; out float vK; void main(){ float sp = length(uW); vec2 d = uW/max(sp,.1), n = vec2(-d.y,d.x); float life = fract(aS.z+uT*(.05+.012*sp)); vec2 b = uB.xy+fract(aS.xy+floor(aS.z+uT*(.05+.012*sp))*vec2(.37,.61))*uB.zw; float L = 60.+34.*sp, s = (life*1.6-.6+position.x*.6)*L*2.2; vec2 c = b+d*s+n*(sin(s*.012+aS.w*6.28)*16.); vec2 q = c+n*position.y*uPx*.75; vQ = position; vK = smoothstep(0.,.15,life)*smoothstep(1.,.75,life); bool in_ = q.x>-1000.&&q.x<1290.&&q.y>-1760.&&q.y<2130.; vK *= in_ ? 1. : 0.; gl_Position = uVP*vec4(q, 118.+22.*aS.w, 1.); }`, `in vec2 vQ; in float vK; out vec4 o; void main(){ o = vec4(mix(vec3(.16,.28,.40), vec3(.75,.88,1.), uNight), vK*vQ.x*.75); }`, this.wu)); this.wind.visible = false;
  }
  set(w, showWind) { this.w = w; this.wind.visible = !!showWind && w?.wind > 0.3; const amt = clamp((w?.rain ?? 0) / 6, 0, 1), sn = clamp((w?.snow ?? 0) / 1.6, 0, 1); this.u.uSnow.value = sn > amt * 0.5 && sn > 0 ? 1 : 0; const k = this.u.uSnow.value ? 0.18 + 0.82 * sn : amt > 0 ? 0.12 + 0.88 * Math.sqrt(amt) : 0; this.u.uAmt.value = k; this.g.instanceCount = Math.round(this.n * k); this.p.visible = k > 0; }
  draw(r, cam) { if (!this.p.visible && !this.wind.visible) return; const e = this.e, A = e.A, w = this.w, a = ((w.windDir + 180 - e.data.meta.bearing) * Math.PI) / 180, v = [Math.sin(a) * w.wind, Math.cos(a) * w.wind, this.u.uSnow.value ? -1.3 : -7.5], q = [v[0] * A.r[0] + v[1] * A.r[1], v[0] * A.u[0] + v[1] * A.u[1] + v[2] * A.u[2]], f = this.u.uSnow.value ? 34 : 95; this.u.uV.value.set((q[0] * f) / e.W, (q[1] * f) / e.H); this.u.uAsp.value.set(e.W, e.H); this.wu.uW.value.set(v[0], v[1]); super.draw(r, cam); }
}
export { hex, smooth };
