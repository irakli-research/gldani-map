// The display at the window across the aisle: a pane of frosted glass that hangs in the air, with the bus's way on it. It is drawn over the finished picture, so the glass
// can show the street behind it blurred, as the marks of the map do (src/gfx/glass.js), and it lies behind the poles that stand before it.
import * as THREE from 'three';
import { plain, geometry, pass, QUAD } from '../gfx/common.js';
import { sheet, survey } from '../ui/minimap.js';
import { clamp, lerp, smooth } from '../util.js';
import { LAYOUT, LIVE, YELLOW, numbers, paint } from './draw.js';
import { frame, world } from './cab.js';

const VS = `precision highp float; in vec2 position; uniform mat4 uNearVP; uniform vec3 uO, uX, uY; uniform vec2 uSize; out vec2 vP; out float vZ; void main(){ vec2 p = position*(uSize*.5+60.); vP = p+uSize*.5; vec3 e = uO+uX*p.x+uY*p.y; gl_Position = uNearVP*vec4(e,1.); vZ = gl_Position.w; }`;
const FS = `precision highp float; in vec2 vP; in float vZ; out vec4 o; uniform sampler2D uTex, uMid, uA, uB, uLive, uMap; uniform highp sampler2D uDepth; uniform vec2 uPix, uSize, uNF, uLiveS; uniform float uNight, uRad, uMix, uSlide, uOn, uTime, uGhost, uBeat; uniform vec4 uRect, uLine, uTo[5], uFrom[5], uSeg, uBar, uAt; uniform mat2 uTurn;
float box(vec2 p, vec2 c, vec2 h, float r){ vec2 q = abs(p-c)-h+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
vec4 over(vec4 a, vec4 b){ return b+a*(1.-b.a); }
vec4 layer(sampler2D t, vec2 p, float dx){ if (dx != 0. && p.x > uLine.x+8. && p.x < uLine.x+uLine.z-8. && p.y > uLine.y+66. && p.y < uLine.y+uLine.w-54.) { p.x += dx; if (p.x < uLine.x+8. || p.x > uLine.x+uLine.z-8.) return texture(t,vec2(uLine.x+uLine.z*.5,uLine.y+58.)/uSize); } return texture(t,p/uSize); }
void main(){ vec2 h = uSize*.5; float px = max(length(vec2(dFdx(vP.x),dFdy(vP.x))),1e-3), d = box(vP,h,h,uRad), rim = clamp(.5-d/px,0.,1.); float sh = .34*exp(-max(box(vP,h+vec2(0.,8.),h,uRad),0.)*.075)*(1.-smoothstep(30.,58.,d));
  float z = uNF.x*uNF.y/(uNF.y-texture(uDepth,gl_FragCoord.xy*uPix).r*(uNF.y-uNF.x)), front = smoothstep(-.035,.0,z-vZ), seen = mix(uGhost,1.,front)*uOn; if (rim < .002) { o = vec4(0.,0.,0.,sh*seen*front); return; }
  // the glass: the street behind it, soft in the middle and bent at the rim
  vec2 q = (vP-h)/h; float e = clamp(1.+d/44.,0.,1.), lens = e*e*e; vec2 n = normalize(vec2(box(vP+vec2(1.,0.),h,h,uRad)-box(vP-vec2(1.,0.),h,h,uRad), box(vP+vec2(0.,1.),h,h,uRad)-box(vP-vec2(0.,1.),h,h,uRad))+1e-5); vec2 u = gl_FragCoord.xy*uPix+vec2(-n.x,n.y)*lens*.035; vec3 c = mix(texture(uTex,u).rgb,texture(uMid,u).rgb,.15+.75*lens); float l = dot(c,vec3(.2126,.7152,.0722)); c = max(mix(vec3(l),c,1.35),0.);
  c = mix(mix(c,vec3(.86,.89,.92),.20), c*1.1/(1.+.8*l)+vec3(.035,.042,.05), uNight); c += (.5-vP.y/uSize.y)*.07; c += lens*max(-n.y*.8-n.x*.5,0.)*.30-lens*max(n.y*.8+n.x*.5,0.)*.08+smoothstep(4.5,1.,-d)*(.20+.30*abs(n.y));
  vec4 s = vec4(0.);
  { vec2 p = vP-uRect.xy, m = uRect.zw*.5; float b = box(p,m,m,34.); if (b < 1.) { vec2 g = p-vec2(m.x,uRect.w*.66); float f = 1./(1.+g.y*.00062); g *= f; vec2 w = uTurn*vec2(g.x,-g.y)*uAt.z; vec3 k = texture(uMap,uAt.xy+vec2(w.x,-w.y)*uAt.w).rgb; k *= mix(.55,1.,smoothstep(uRect.w*.72,uRect.w*.28,-g.y)); float r = length(p-vec2(m.x,uRect.w*.66)); k = mix(k,vec3(1.,.78,.1),.30*exp(-r*.028)*(.75+.25*sin(uTime*2.4))); // the arrow is the bus
      vec2 a = p-vec2(m.x,uRect.w*.66); a.x = abs(a.x); float t = max(dot(a-vec2(0.,-34.),normalize(vec2(2.25,-1.))), dot(a-vec2(0.,16.),normalize(vec2(-.62,1.)))); k = mix(k,vec3(.05,.06,.07),clamp(.5-(t-7.)/px,0.,1.)*.85); k = mix(k,vec3(1.,.776,.102),clamp(.5-t/px,0.,1.));
      float al = clamp(.5-b/px,0.,1.)*.95; s = vec4(k*al,al); } }
  vec4 a = uMix < 1. ? layer(uA,vP,uSlide*uMix) : vec4(0.), b = layer(uB,vP,-uSlide*(1.-uMix)); s = over(s, a*(1.-uMix)+b*uMix);
  if (uSeg.w > 0.) { vec2 p = vP; if (abs(p.y-uSeg.z) < 6. && p.x > uSeg.x && p.x < uSeg.y) s = over(s,vec4(1.,.776,.102,1.)*uSeg.w); float r = length(p-vec2(uSeg.y,uSeg.z)), w = fract(uBeat); s = over(s, vec4(1.,.776,.102,1.)*uSeg.w*(1.-w)*.55*smoothstep(3.,0.,abs(r-34.-w*30.))); }
  if (uBar.z > 0.) { float y = abs(vP.y-uBar.y), x = clamp(vP.x,uBar.x,uBar.x+uBar.z); float r = length(vec2(vP.x-x,y)); s = over(s,vec4(1.)*.20*clamp(.5-(r-5.)/px,0.,1.)); x = clamp(vP.x,uBar.x,uBar.x+uBar.z*uBar.w); r = length(vec2(vP.x-x,y)); s = over(s,vec4(1.,.776,.102,1.)*clamp(.5-(r-5.)/px,0.,1.)); }
  for (int i = 0; i < 5; i++) { vec4 t = uTo[i]; vec2 p = (vP-t.xy)/t.zw; if (t.z > 0. && p.x > 0. && p.y > 0. && p.x < 1. && p.y < 1.) s = over(s,textureGrad(uLive,(uFrom[i].xy+p*uFrom[i].zw)/uLiveS,dFdx(vP)/uLiveS*uFrom[i].zw/t.zw,dFdy(vP)/uLiveS*uFrom[i].zw/t.zw)); }
  c = c*(1.-s.a)+s.rgb; c += (fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.012; float al = 1.-(1.-rim)*(1.-sh*front); o = vec4(clamp(c,0.,1.)*rim, al)*seen; }`;
const DIM = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform float uK; void main(){ o = vec4(texture(uTex,vUv).rgb*.42*uK, uK); }`;

/** Dark at every hour, as the display itself; the way of the bus is laid over it in yellow */
const MAP = { land: '#1d2328', green: '#22302b', park: '#263a30', pitch: '#2f4a3b', water: '#1f5371', path: '#39424a', house: '#39434b', wall: '#4e5a63', rim: '#14181b', side: '#6b7780', main: '#aab4bb' };
/** Pixels of the piece of map that is kept on the card. On the map and beyond its edge: how many metres it holds, how many of them a unit of the display shows, and how far from its middle the bus may get before a new one is painted */
const PIECE = 1024, NEAR = { m: 720, z: 0.42, stray: 130 }, OUT = { m: 2600, z: 1.5, stray: 480 };

export class Panel {
  constructor(bus) { this.bus = bus; this.e = bus.app.e; this.on = 0; this.k = 0; this.mix = 1; this.n = -1; this.wide = 0; }
  make() {
    const v = (x) => ({ value: x }), V2 = () => v(new THREE.Vector2()), V4 = () => v(new THREE.Vector4()), g = this.e.glass, P = this.e.post.u; if (!g.at) g.make(); this.u = { uNearVP: v(new THREE.Matrix4()), uO: v(new THREE.Vector3()), uX: v(new THREE.Vector3()), uY: v(new THREE.Vector3()), uSize: V2(), uTex: g.u.uTex, uMid: g.u.uMid, uA: v(null), uB: v(null), uLive: v(null), uMap: v(null), uDepth: P.uDepth, uNF: P.uNF, uPix: V2(), uLiveS: v(new THREE.Vector2(LIVE.W, LIVE.H)), uNight: v(0), uRad: v(54), uMix: v(1), uSlide: v(0), uOn: v(0), uTime: v(0), uGhost: v(0.66), uBeat: v(0), uRect: V4(), uLine: V4(), uTo: v(new Float32Array(20)), uFrom: v(new Float32Array(20)), uSeg: V4(), uBar: V4(), uAt: V4(), uTurn: v(new THREE.Matrix2()) };
    const mesh = new THREE.Mesh(geometry({ position: [new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2] }, new Uint16Array([0, 1, 2, 0, 2, 3])), plain(VS, FS, this.u, { depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(mesh); this.cam = new THREE.Camera(); this.dim = plain(QUAD, DIM, { uTex: g.u.uTex, uK: v(0) }, { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  }
  /** A canvas and its texture; words stay sharp on a slant */
  leaf(W, H, k) { const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const t = new THREE.CanvasTexture(c); t.flipY = false; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; const g = c.getContext('2d'); g.scale(k, k); return { c, g, t }; }
  /** The layout that suits the screen, and how many pixels a unit needs there */
  size() {
    const { W, H, dpr } = this.e, a = W / H, name = a < 1.05 ? 'tall' : H < 560 ? 'low' : 'full', L = LAYOUT[name], need = ((name === 'tall' ? W * 0.95 : W * 0.86) * dpr) / L.W, k = clamp(Math.ceil(need * 5) / 5, 0.6, 1.2); if (this.L === L && this.res === k) return; this.free(); this.L = L; this.res = k; this.A = this.leaf(L.W, L.H, k); this.B = this.leaf(L.W, L.H, k); this.live = this.leaf(LIVE.W, LIVE.H, k); this.n = -1; this.place();
  }
  /** Gives its memory back */
  free() { for (const q of [this.A, this.B, this.live, this.map]) if (q) { q.t.dispose(); q.c.width = q.c.height = 0; } this.A = this.B = this.live = this.map = null; this.L = null; }
  off() { this.free(); this.k = this.on = this.wide = 0; this.ride = this.at = null; }
  /** Where it hangs: before the windows on the other side, a little ahead of the seat, as high as the eyes. In a narrow minibus it is smaller, so that it always looks as large */
  place() { const r = this.bus.ride; if (!r?.cabin || !this.L) return; const { L } = this, s = r.place, P = r.cabin.parts[s.part], side = s.out < 0 ? 1 : -1, y = side * (P.W - 0.2), S = L.scale * clamp(Math.abs(y - s.eye[1]) / 1.92, 0.5, 1), w = (L.W * S) / 2, h = (L.H * S) / 2, lo = P.x0 + w * 0.8, hi = P.x1 - w * 0.8; this.at = { part: s.part, side, S, x: clamp(s.eye[0] + 0.1, lo, Math.max(hi, lo)), y, z: Math.min(s.eye[2] + (L.W < L.H ? 0.02 : 0.13), P.ceil - 0.06 - h) }; r.look = this.aim; }
  /** How the head is turned to look at it, in degrees */
  get aim() { const p = this.at, s = this.bus.ride.place, dx = p.x - s.eye[0], dy = p.y - s.eye[1], up = Math.atan2(p.z - s.eye[2], Math.hypot(dx, dy)); return { yaw: (Math.atan2(dy, dx) * 180) / Math.PI, pitch: (up * 180) / Math.PI + (this.L.W < this.L.H ? -1 : 1) }; }
  /** Is it in the picture? */
  get seen() { const r = this.bus.ride, p = this.at; if (!r?.at.length || !p) return true; const s = r.sight(), [f, l, u] = frame(r.at[Math.min(p.part, r.at.length - 1)].a), q = r.place.eye, v = [p.x - q[0], p.y - q[1], p.z - q[2]], d = [0, 1, 2].map((i) => f[i] * v[0] + l[i] * v[1] + u[i] * v[2]), n = Math.hypot(...d); return (d[0] * s.dir[0] + d[1] * s.dir[1] + d[2] * s.dir[2]) / n > 0.72; }

  /** The words and lines anew. slide: the line has moved on by so many places */
  write(V) { const old = this.out; [this.A, this.B] = [this.B, this.A]; this.out = paint(this.B.g, this.L, V); this.B.t.needsUpdate = true; const moved = old?.first != null && this.out.first != null ? clamp(this.out.first - old.first, -1, 1) : 0; this.slide = moved * (this.out.d || 0); this.mix = this.fresh === false ? 0 : 1; this.fresh = false; }
  /** A new piece of the map when the bus nears the edge of the old one */
  chart(x, y, S) {
    if (this.map?.S === S && Math.max(Math.abs(x - this.map.x), Math.abs(y - this.map.y)) < S.stray) return; const METRES = S.m, f = S.m / NEAR.m; const { app, ride } = this.bus, n = this.res < 0.75 ? PIECE / 2 : PIECE, R = n / METRES, M = (this.town ??= survey(app.d, app.w.model.list)), x0 = x - METRES / 2, y1 = y + METRES / 2, c = sheet(M, MAP, R, x0, y1, n), g = c.getContext('2d'); g.setTransform(R, 0, 0, -R, 1 - x0 * R, 1 + y1 * R); g.lineCap = g.lineJoin = 'round';
    const way = ride.line?.paths || (ride.path ? [ride.path] : []); for (const [w, s] of [[13, 'rgb(0 0 0 / .55)'], [8, YELLOW]]) { g.strokeStyle = s; g.lineWidth = w * Math.min(f, 2); for (const P of way) { g.beginPath(); P.p.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); } } const L = ride.line?.stops || []; g.setLineDash([2, 42]); g.lineWidth = 16; L.forEach((s, i) => { const o = L[i - 1]; if (!o || (o.on && s.on)) return; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(s.x, s.y); g.stroke(); }); /* off the map only the stops are known, not the streets between them */ g.setLineDash([]); for (const s of L) for (const [r, c] of [[8.4, '#14181c'], [5.2, '#fff']]) { g.fillStyle = c; g.beginPath(); g.arc(s.x, s.y, r * (f > 1 ? 2.8 : 1), 0, 7); g.fill(); }
    if (this.map) { this.map.t.dispose(); this.map.c.width = 0; } const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; this.map = { c, t, x, y, n, R, S };
  }

  /** V: what the static part shows, or null if nothing has changed; N: the numbers, or null; M: { x, y, a: heading of the bus, part: from the last stop to the next, 0 to 1 }; night; t: ms */
  draw(V, N, M, night, t, dt) {
    const { e } = this, r = this.bus.ride; if (!this.u) this.make(); this.size(); if (V || this.n < 0) { this.write(V || this.V); this.V = V || this.V; this.n = 0; } if (N) { numbers(this.live.g, this.L, N); this.live.t.needsUpdate = true; this.N = N; } this.chart(M.x, M.y, M.wide ? OUT : NEAR); if (!this.map) return; const { u, L, out: O } = this, calm = r.calm;
    this.k = calm ? 1 : clamp(this.k + dt / 0.9); this.mix = calm ? 1 : clamp(this.mix + dt / 0.75); this.wide = calm ? +!!M.wide : clamp(this.wide + (M.wide ? dt : -dt) / 1.1); const on = smooth(0, 1, this.k), W = smooth(0, 1, this.wide), eye = this.bus.w.eye, p = this.at, B = r.at[Math.min(p.part, r.at.length - 1)], [f, , up] = frame(B.a, B.p, B.r), o = world(B, [p.x, p.y, p.z + (1 - on) * -0.05]).map((v, i) => v - eye[i]), s = p.S * lerp(0.965, 1, on);
    // over the edge of the map the display comes to the middle of the picture and stands square before the eyes
    const E = e.cam.matrixWorld.elements, T = Math.tan((e.cam.fov * Math.PI) / 360), A = e.W / e.H, far = 1.5, S = Math.min((2 * far * T * A * 0.9) / L.W, (2 * far * T * 0.72) / L.H), mixv = (a, b) => a.map((v, i) => lerp(v, b[i], W)); u.uO.value.set(...mixv(o, [0, 1, 2].map((i) => -E[8 + i] * far + E[4 + i] * far * T * (L.W < L.H ? 0.12 : 0.09)))); u.uX.value.set(...mixv(f.map((v) => v * s * p.side), [0, 1, 2].map((i) => E[i] * S))); u.uY.value.set(...mixv(up.map((v) => -v * s), [0, 1, 2].map((i) => -E[4 + i] * S))); u.uNearVP.value.copy(r.cabin.u.uNearVP.value); u.uGhost.value = lerp(0.66, 1, W);
    u.uSize.value.set(L.W, L.H); u.uRad.value = L.R; u.uA.value = this.A.t; u.uB.value = this.B.t; u.uLive.value = this.live.t; u.uMap.value = this.map.t; u.uMix.value = smooth(0, 1, this.mix); u.uSlide.value = this.slide || 0; u.uOn.value = on; u.uTime.value = t / 1000 % 1000; u.uBeat.value = calm ? 0.5 : (t / 1700) % 1; u.uNight.value = +!!night; u.uRect.value.set(...L.map); u.uLine.value.set(...(L.line || [0, -999, 0, 0])); { const c = e.r.domElement; u.uPix.value.set(1 / c.width, 1 / c.height); }
    // the bus on its line, on the bar to the next stop, and on the map
    if (O.xs) { const i = O.list.indexOf(M.next), a = M.at >= 0 ? O.list.indexOf(M.at) : -1, x = a >= 0 ? O.xs[a] : i > 0 ? lerp(O.xs[i - 1], O.xs[i], M.part) : i === 0 ? O.xs[0] - 24 : O.xs.at(-1), k = 1 - Math.exp(-dt * 6); this.mx = this.mx == null || calm || this.mix < 0.05 ? x : this.mx + (x - this.mx) * k; u.uSeg.value.set(a >= 0 || i < 1 ? this.mx : O.xs[i - 1] + 15, this.mx, O.y, 1); } else u.uSeg.value.set(0, 0, 0, 0); u.uBar.value.set(...O.bar, clamp(M.at >= 0 ? 1 : M.part));
    const m = this.map, cs = Math.sin(M.a), sn = Math.cos(M.a); u.uTurn.value.set(cs, sn, -sn, cs); u.uAt.value.set((1 + (M.x - m.x + m.S.m / 2) * m.R) / (m.n + 2), (1 + (m.y + m.S.m / 2 - M.y) * m.R) / (m.n + 2), m.S.z, m.R / (m.n + 2)); const put = (i, from, to) => { u.uFrom.value.set(from || [0, 0, 1, 1], i * 4); u.uTo.value.set(to || [0, 0, 0, 0], i * 4); }, [mx, my, , mh] = L.map, q = this.N || {}, [lx, ly] = O.live;
    put(0, LIVE.dist, [lx, ly, LIVE.dist[2], LIVE.dist[3]]); put(1, q.turn && LIVE.turn, q.turn && [mx + 20, my + 20, LIVE.turn[2], LIVE.turn[3]]); put(2, q.street && LIVE.street, q.street && [mx + 20, my + mh - 78, LIVE.street[2], LIVE.street[3]]); put(3, q.note && LIVE.note, q.note && (L.line ? [L.line[0] + L.line[2] - 40 - LIVE.note[2], L.line[1] + 16, LIVE.note[2], LIVE.note[3]] : [L.list[0] + 42, L.list[1] + L.list[3] - 76, LIVE.note[2], LIVE.note[3]])); put(4, O.xs && LIVE.bus, O.xs && [this.mx - 45, O.y - 45, 90, 90]);
    e.glass.frost(); if (W > 0) { this.dim.uniforms.uK.value = W * 0.94; pass(e.r, this.dim, null); } e.r.setRenderTarget(null); e.r.render(this.scene, this.cam);
  }
}
