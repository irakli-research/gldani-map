// ფოშის ჩიხი after a photograph and a film: fences, netting, gates, pole and switch box, hedges and fruit trees with every twig,
// grass between two ruts, stones and dead leaves.
// All of it is made when someone comes, in pieces (porches/ahead.js): no picture waits for a tree. The shaders are compiled at the start with all others.
import * as THREE from 'three';
import { HEAD, material, plain, geometry, reach } from '../gfx/common.js';
import { addGrove, groveArrays, groveMats } from './grove.js';
import { GROUPS, ORIGIN, S, STEP, STRETCHES, formSteps, groveSteps, turfSteps } from './form.js';
import { PLANTS, TRACK, rise } from './place.js';
import { TIN } from './shed.js';
import { Grove } from './plants.js';
import { again, job, typed, warm, work } from '../porches/ahead.js';

const VS = /* glsl */ `in vec3 position; in vec4 aN, aCol; in vec2 aUv; uniform vec4 uAt; out vec3 vP, vN; out vec2 vU; flat out vec4 vC; void main(){ vP = uAt.xyz+position; vN = aN.xyz; vU = aUv; vC = vec4(aCol.rgb/255.,aCol.a); gl_Position = uVP*vec4(vP,1.); }`;
const FS = TIN + /* glsl */ `in vec3 vP, vN; in vec2 vU; flat in vec4 vC; out vec4 o;
void main(){ int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam), alb = srgb(vC.rgb); if (dot(n,v) > 0.) n = -n; float d = length(uCam-vP), rough = .88, metal = 0., near = 1.-smoothstep(14.,60.,d), low = 1.;
  if (m == ${S.board} || m == ${S.old} || m == ${S.white}) { // sawn wood: grain along it, knots, nails, water marks from the ground up
    float id = floor(vU.x), t = fract(vU.x), y = vU.y; vec2 q = vec2(t*.1,y); float kn = 0., ring = 0.; if (near > 0.) for (int i = 0; i < 2; i++) { float h = hash1(id*3.7+float(i)*19.3), ky = (h+float(i))*1.25, kx = .22+.56*hash1(id*1.9+float(i)*7.1); vec2 e = (q-vec2(kx*.1,ky))/vec2(.004+.007*h,.006+.011*h); float r = length(e); kn = max(kn,smoothstep(1.15,.65,r)); ring += exp(-r*.55)*sin(r*7.); }
    vec4 a = noise(vec2(t*.55+id*.37,y*.17+id*.13)); float fine = noise(vec2(t*2.6+id*.71+ring*.03*near,y*.42)).b, st = noise(vec2(t*.21+id*.17,y*.12+id*.7)).r; alb *= mix(.97,(.66+.60*a.g)*(.74+.50*fine),.25+.75*near); alb *= 1.+.10*ring*near;
    if (m == ${S.board}) { alb = mix(alb, vec3(dot(alb,vec3(.4,.45,.15)))*vec3(1.02,1.,.92), smoothstep(.50,.90,st)*.55); alb = mix(alb, alb*vec3(1.08,.84,.60), smoothstep(.55,.75,a.b)*.6); vec2 na = vec2((t-.5)*.1, min(abs(y-.53),abs(y-1.66))); alb = mix(alb, vec3(.09,.06,.045), smoothstep(.0045,.0025,length(na))*near); alb *= 1.-.30*smoothstep(.006,.0,abs(na.x))*smoothstep(.14,.0,min(abs(y-.47),abs(y-1.60)))*near; }
    else if (m == ${S.white}) { float p = smoothstep(.62,.70,a.g*.55+fine*.30+st*.25); alb = mix(alb, vec3(.27,.23,.18)*(.7+.6*fine), p*.85); rough = .6; }
    alb = mix(alb, vec3(.13,.065,.03)*(.6+.8*fine), kn*(m == ${S.white} ? .12 : .82)); low = m == ${S.board} ? mix(.52,1.,smoothstep(.02,.42,y+(a.r-.5)*.35)) : 1.; alb *= mix(1.,smoothstep(.0,.06,t)*smoothstep(1.,.94,t)*.45+.55,near); }
  else if (m == ${S.tin}) { alb = tin(alb,vU,rough); metal = .16; }
  else if (m == ${S.link}) { vec2 q = vU/.055, w = vec2(q.x+q.y,q.x-q.y)*.5; float px = max(length(fwidth(w)),1e-4), a = .5-abs(fract(w.x)-.5), b = .5-abs(fract(w.y)-.5), r = .027; float l = clamp((r+px*.5-min(a,b))/px,0.,1.); l = mix(l, .11, smoothstep(.35,1.1,px)); if (l < .5 && (l < .06 || hash1(dot(floor(gl_FragCoord.xy),vec2(1.,57.3))) > l)) discard; metal = .3; rough = .7; alb *= .6+.8*noise(vU*.9).g; }
  else if (m == ${S.rust}) { alb *= (.55+.9*noise(vec2(vP.x+vP.y,vP.z)*2.1).g)*(.7+.6*noise(vec2(vP.x-vP.y,vP.z)*9.).b); }
  else if (m == ${S.zinc}) { float a = noise(vec2(vU.x*1.5,vP.z*.35)).g; alb *= .75+.42*a; metal = .5; rough = .46; alb = mix(alb, vec3(.24,.17,.12), smoothstep(.62,.8,a+.25*smoothstep(1.,.0,vP.z-83.))*.4); }
  else if (m == ${S.blade}) { float t = fract(vU.x), y = vU.y; alb *= (.72+.5*y)*(1.+.30*smoothstep(.12,.0,abs(t-.5)))*(.85+.3*noise(vec2(floor(vU.x)*.13,y)).g); alb = mix(alb, vec3(.36,.28,.14), smoothstep(.86,.98,y)); rough = .5; }
  else if (m == ${S.stone}) alb *= .55+.8*noise(vP.xy*2.3+vP.z*1.7).g*(.7+.6*noise(vP.xy*9.+vP.z*7.).b);
  else if (m == ${S.enamel}) { vec2 q = vU; vec4 a = noise(q*.21+.17), b = noise(q*.47+.31), h = noise(q*3.1); float s = noise(vec2(q.x*1.9,q.y*.11)).r, e = smoothstep(.71,.83,b.g*.72+h.b*.28)*smoothstep(.42,.6,a.b); alb *= .92+.13*a.r; alb = mix(alb, alb*vec3(1.03,.92,.68), smoothstep(.48,.72,a.g)*.6); alb = mix(alb, alb*vec3(.93,.70,.42), smoothstep(.55,.8,s)*smoothstep(.35,.7,a.b)*.5); alb = mix(alb, vec3(.46,.27,.10), smoothstep(.60,.78,b.g)*smoothstep(.3,.6,a.b)*.45); alb = mix(alb, vec3(.24,.115,.045)*(.7+.6*h.g), e*.75); alb *= 1.-.35*smoothstep(.09,.0,vU.y)*(.4+.6*b.r); rough = .55; }
  else if (m == ${S.soil}) { vec4 a = noise(vP.xy*.17), b = noise(vP.xy*.63+.3), f = noise(vP.xy*2.1), h = noise(vP.xy*7.3); vec3 dry = mix(vec3(.60,.53,.36),vec3(.67,.60,.42),b.g), green = mix(vec3(.36,.40,.22),vec3(.44,.47,.27),b.g); alb = srgb(mix(mix(dry,green,clamp(smoothstep(.45,.75,a.r+(b.g-.5)*.4)*uSummer,0.,1.)),vec3(.50,.45,.36),smoothstep(.5,.75,b.r)*.6)*(.72+.42*f.g)*(.80+.40*h.b)); alb = mix(alb,vec3(dot(alb,vec3(.33,.5,.17))),.30); rough = .95; }
  else if (m == ${S.cable}) rough = .6;
  float ao = groundAO(vP.xy+n.xy*.6)*mix(.8,1.,low), sun = sunShadow(vP,n); alb *= low*(1.-.28*uWet); alb = snowy(alb,m == ${S.cable} || m == ${S.link} ? n.z*.4 : n.z,vP.xy,rough); vec3 c = shade(alb,n,vP,rough,metal,ao,sun); if (m == ${S.blade}) c += alb*uSunCol*sun*max(-dot(n,uSunDir),0.)*.4; o = vec4(fog(c,vP),soft_); }`;
const FAR = reach(430, 800), NEAR = [17, 36, 62], TURF = [11, 20, 30], SHARE = [0.35, 0.65, 1], TWIGS = [0.45, 0.75, 1]; // metres to the eye by quality; share of the grass and of the twigs' cards
const AHEAD = 12; // metres before plants and grass are seen with every twig and blade at which they are begun, so that they stand when someone walks up
/** A Kit's lists as arrays for the graphics card, in pieces */
function* kitArrays(k) { const p = yield* typed(Float32Array, k.p), n = yield* typed(Int8Array, k.n), c = yield* typed(Uint8Array, k.c), u = yield* typed(Float32Array, k.u), i = yield* typed(k.v > 65535 ? Uint32Array : Uint16Array, k.i); return { p, n, c, u, i }; }

export class Lane {
  /** gz: height of the ground on the board */
  constructor(e, gz) {
    this.e = e; this.gz = (x, y) => gz(x, y) + rise(x, y); this.at = new THREE.Vector4(ORIGIN[0], ORIGIN[1], 0, 0); this.jobs = []; this.groups = GROUPS.map(([a, b]) => { const P = PLANTS.filter((p) => p[0] >= a && p[0] < b), c = [0, 1].map((i) => P.reduce((s, p) => s + p[i], 0) / P.length); return { x: c[0], y: c[1], r: Math.max(...P.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]))) }; }); this.runs = Array.from({ length: STRETCHES }, (_, i) => { const { p } = TRACK.at((i + 0.5) * STEP); return { x: p[0], y: p[1] }; });
    const o = { side: THREE.DoubleSide }, u = { uAt: { value: this.at } }; this.mat = material(VS, FS, u, o); this.dep = plain(HEAD + VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', { ...e.depthUniforms(), ...u }, o); this.plants = groveMats(e, this.at); // one pair of materials for every plant and blade of the lane
    this.warm = [warm(e, this.mat, this.dep), addGrove(e, new Grove(), this.at, { mats: this.plants })]; e.show(this.warm[1], false); // nothing to draw yet, but the shaders are in the scene when the engine compiles them
  }
  /** k: a Kit's lists or what kitArrays made of them */
  add(k, mat, depth, order = 2) { return this.e.add(geometry({ position: [k.p, 3], aN: [k.n, 4, true], aCol: [k.c, 4], aUv: [k.u, 2] }, k.i), mat, { depth, maps: [true, true, false], order, cull: false }); }
  /** A piece of work: the nearest is done first. it: what makes it, d: metres to it now (far away for what is not near), done: what to do with what it made */
  queue(it, d, done) { this.jobs.push({ j: job(it), d, done }); }
  /** Fence, gate, poles and the rest, with the plants as they look from far away */
  load() {
    const { e, gz } = this, far = this.groups.map((q, i) => () => this.queue((function* () { return yield* groveArrays(yield* groveSteps(i, gz, 1, true)); })(), () => 1e6 + i, (g) => { q.far = addGrove(e, g, this.at, { mats: this.plants }); }));
    this.begun = true; this.queue((function* () { const r = yield* formSteps(gz); return [yield* kitArrays(r.solid), yield* kitArrays(r.flat)]; })(), () => -1, ([a, b]) => { this.solid = [this.add(a, this.mat, this.dep), this.add(b, this.mat, null)]; for (const f of far) f(); });
  }
  update(w, t) {
    const v = w.eye, e = this.e, L = Math.min(Math.max(e.level | 0, 0), 2), dist = (q) => Math.hypot(v[0] - q.x, v[1] - q.y, v[2] - this.gz(q.x, q.y)), D = Math.max(dist({ x: 832, y: 760 }) - 30, 0), on = !this.off && D < FAR; this.near = D; if (on && !this.begun && e.quiet) this.load();
    // as before only while the view rests or someone walks: the nearest piece of work gets the time this picture can spare
    if (on && e.quiet) while (this.jobs.length) { let n = this.jobs[0]; for (const j of this.jobs) if (j.d() < n.d()) n = j; const now = n.d() < 0 || n.d() >= 1e6; if (!work(n.j, e, t, now)) { if (now) again(e); break; } this.jobs.splice(this.jobs.indexOf(n), 1); n.done(n.j.value); }
    if (!this.solid) return; for (const m of this.solid) e.show(m, on);
    this.groups.forEach((q, i) => { const d = dist(q) - q.r, by = on && d < NEAR[L]; q.d = d - NEAR[L]; if (on && q.d < AHEAD && !q.near && !q.wait) { q.wait = true; const k = TWIGS[L] * (i > 2 ? 0.75 : 1), gz = this.gz; this.queue((function* () { return yield* groveArrays(yield* groveSteps(i, gz, k)); })(), () => q.d, (g) => { q.near = addGrove(e, g, this.at, { shadow: L > 0, mats: this.plants }); }); } if (q.near) e.show(q.near, by); if (q.far) e.show(q.far, on && !(by && q.near)); });
    this.runs.forEach((q, i) => { const d = dist(q) - STEP / 2, by = on && d < TURF[L]; q.d = d - TURF[L]; if (on && q.d < AHEAD && !q.m && !q.wait) { q.wait = true; const gz = this.gz; this.queue((function* () { const r = yield* turfSteps(i, gz, SHARE[L]); return [yield* groveArrays(r.grass), yield* kitArrays(r.stones)]; })(), () => q.d, ([a, b]) => { q.m = [addGrove(e, a, this.at, { shadow: false, mats: this.plants }), this.add(b, this.mat, null, 3)]; }); } if (q.m) for (const m of q.m) e.show(m, by); });
  }
}
