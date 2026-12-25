// Leaves that come down in autumn. Every one has its own path: it lets go of a crown, mostly in a gust, swings, spins or spirals down with the wind (one in three is carried far),
// lies on the ground, and is swept along when the next gust passes. The path is a function of the time alone, worked out in the vertex shader from the
// running sums of breeze.js, so thousands of them cost no work on the processor and none is ever out of step.
import * as THREE from 'three';
import { U, material, geometry } from '../gfx/common.js';
import { AIR, BREEZE, STIR, breathe, startBreeze } from './breeze.js';
import { SPECIES, TURN, HAZE } from './trees.js';

const REACH = 230, CLOSE = 42, SETS = [[44, 20, 50, 200], [84, 36, 70, 300], [150, 56, 90, 440], [190, 66, 110, 560]]; // leaves on a near tree and on a far one, near trees, far trees
const VS = (near) => /* glsl */ `in vec3 position; in vec4 iA, iB; uniform float uFall; uniform sampler2D uAO; uniform vec4 uBoard; ${BREEZE}
out vec2 vUv; out vec3 vP, vN; flat out vec4 vK; flat out vec3 vT;
vec3 spin(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
float ground(vec2 p){ return texture(uAO,(p-uBoard.xy)/uBoard.zw).b; }
void main(){ gl_Position = vec4(2.,2.,2.,1.); float q = iB.z, id = position.z, h = iB.x, W = uAir.z; int kind = int(iB.w+.5); vec2 sd = vec2(q*913.7+id*1.37, fract(q*77.7)*311.+id*7.9), f = hash22(sd); bool sail = fract(f.x*17.) > .70; float T = (4.+h*1.15+5.*f.x)*(sail ? 1.7 : 1.), t = airTime(iA.xy), ph = t/T+f.y*7., n = floor(ph), age = (ph-n)*T, t0 = t-age;
  vec2 a = hash22(sd+n*3.1), b = hash22(sd.yx*1.7+n*5.3); vec4 B0 = blown(t0); if (b.x > uFall*(.26+1.5*B0.z)) return; // most let go in a gust
  vec2 c = hash22(sd*1.3+n*7.7+11.), d = hash22(sd.yx+n*2.9+31.); float u = mix(.08,.97,a.x), z0 = h*mix(kind == 1 ? .1 : .28,.97,u), rad = iB.y*sqrt(max(1.-(u-.52)*(u-.52)/.2916,0.))*sqrt(mix(.3,1.,a.y)), an = c.x*6.2832; vec2 P = iA.xy+vec2(cos(an),sin(an))*rad;
  float m = d.y, v = m > .45 && m < .72 ? mix(.62,.95,c.y) : mix(.72,1.3,c.y)*(sail ? .55 : 1.), th = z0/(v*(1.-.05*W)), tf = min(age,th), s = tf/th, ga = age-th; bool down = ga > 0.;
  vec4 B = blown(t), BT = blown(t0+th), M = down ? BT : B; float way = M.x-B0.x, H = max(z0*(1.-s)+(sail ? .9+.35*W : .30+.20*W)*(way-s*(BT.x-B0.x)),0.); if (down) H = 0.; vec2 dir = uAir.xy, side = vec2(-dir.y,dir.x);
  P += dir*W*mix(.6,1.1,d.x)*(sail ? 1.5 : 1.)*(.35*tf+1.3*way)*smoothstep(0.,1.4,tf)+side*W*.34*(M.w-B0.w);
  // in the air: swing like a pendulum, turn over and over, or spiral
  float amp = smoothstep(0.,1.1,tf)*smoothstep(0.,.8,H), w1 = mix(2.6,4.2,fract(c.y*7.)), p1 = c.x*40., yaw = an*3.+tf*(fract(b.y*9.)-.5)*1.6, th1 = 0., al = 0.;
  if (m < .45) { float A = mix(.22,.62,b.y), k = sin(w1*tf+p1), g = p1*1.7; P += vec2(cos(g),sin(g))*A*k*amp; H += A*.24*k*k*amp; th1 = -.95*k*amp; al = g+1.5708; }
  else if (m < .72) { float R = round(mix(6.,12.,b.y)*th/PI)*PI/th; th1 = R*tf; al = yaw; P += vec2(-sin(yaw),cos(yaw))*sign(b.y-.5)*.32*tf*smoothstep(0.,1.,tf); }
  else { float R = mix(.18,.52,b.y), g = w1*.9*tf+p1; P += vec2(cos(g),sin(g))*R*amp; th1 = .72*amp; al = g; yaw += g; }
  // on the ground: a strong gust drags it on, over and over, and lifts a few of them in a whirl
  float mob = fract(d.x*13.) < .34 ? 0. : mix(.5,1.5,fract(d.x*29.))*(1.-uWet)*(1.-uSnow), st = down ? smoothstep(0.,.3,ga)*smoothstep(0.,.32,(B.z-${STIR})/${1 - STIR})*step(.01,mob) : 0.; if (down && mob > 0.) { float S = W*.58*mob*max(B.y-BT.y,0.), g = (c.y-.5)*.8; P += (dir*cos(g)+side*sin(g))*S; float r = S*8.5, lie = round(r/PI)*PI; th1 = mix(lie,r,st); al = atan(side.y,side.x)+g; H += abs(sin(S*5.+p1))*.08*st;
    if (fract(b.y*17.) > .62) { float lf = smoothstep(.56,.98,B.z)*smoothstep(.3,1.4,ga), g2 = t*mix(2.4,3.6,c.x)+p1*.05; P += vec2(cos(g2),sin(g2))*mix(.2,.75,fract(b.y*31.))*lf; H += lf*mix(.12,1.25,fract(b.y*53.)*fract(b.y*53.)); th1 += lf*sin(g2*1.7)*1.2; } }
  float lay = 1.-smoothstep(0.,.25,H); th1 += (fract(c.y*31.)-.5)*.5*lay; int sh = kind == 1 ? 1 : (kind == 0 && fract(q*31.7) < .42 ? 2 : 0); float L = (sh == 2 ? mix(.078,.112,f.x) : sh == 1 ? mix(.054,.074,f.x) : mix(.052,.084,f.x))*smoothstep(0.,.35,age)*(1.-smoothstep(T-1.8,T,age));
  vec3 C = vec3(P, mix(iA.z,ground(P),smoothstep(0.,.9,s))+H); float D = distance(C,uCam), px = uPx*D, L2 = max(L,px*1.9*smoothstep(0.,.03,L)), al2 = min(pow(L/max(L2,1e-4),.8)*1.3,1.)*(1.-smoothstep(${(REACH * 0.72).toFixed(1)},${REACH}.,D)); if (al2 < .02 || D < .25) return; C.z += .014+L2*abs(sin(th1))*.75*lay;
  vec3 X = vec3(cos(yaw),sin(yaw),0.), Y = vec3(-X.y,X.x,0.), N = vec3(0.,0.,1.), K = vec3(cos(al),sin(al),0.); X = spin(X,K,th1); Y = spin(Y,K,th1); N = spin(N,K,th1); vec2 e = position.xy; float c1 = mix(-.10,.42,fract(a.y*11.)), c2 = mix(-.30,.22,fract(a.x*19.)); ${near ? '' : 'c1 = c2 = 0.;'}
  vec3 w = C+(X*e.x+Y*e.y+N*(c1*e.y*e.y+c2*e.x*e.x))*L2; vN = N-Y*2.*c1*e.y-X*2.*c2*e.x; vP = w; vUv = e; vK = vec4(q,fract(a.x*7.+c.y*3.),al2,float(sh)); vT = vec3(float(kind), lay, L2/px); gl_Position = uVP*vec4(w,1.); vec4 nearer = uVP*vec4(w+normalize(uCam-w)*.10*lay,1.); gl_Position.z = nearer.z/nearer.w*gl_Position.w; }`;
const FS = /* glsl */ `in vec2 vUv; in vec3 vP, vN; flat in vec4 vK; flat in vec3 vT; out vec4 o; uniform vec4 uSeason; uniform vec3 uGreen[8]; ${TURN}
/** Distance to the edge of the leaf, positive inside. x runs from the stalk to the tip */
float blade(vec2 p, int sh){ float stalk = max(.030-abs(p.y), -9.)*step(p.x,-.55), x = clamp(p.x,-1.,1.), f; if (sh == 0) { float w = .56*pow(1.-x,.72)*pow(1.+x,.52); f = w-abs(p.y)+.02*abs(fract(x*9.-abs(p.y)*3.)-.5); }
  else if (sh == 1) { float w = min((x+.92)*2.4, .80*pow(max(1.-x,0.)*.62,1.15)); f = w-abs(p.y)+.012*abs(fract(x*8.)-.5); }
  else { vec2 q = p-vec2(-.42,0.); float a = atan(q.y,q.x), r = length(q), k = 1.-2.*abs(fract(a*.95+.5)-.5), R = mix(.66,1.34,pow(k,1.1))*(1.-.17*abs(a))*smoothstep(3.0,2.5,abs(a)); f = (R-r+.05*abs(fract(r*5.+k*2.)-.5))*.8; } return max(f, stalk); }
void main(){ int sh = int(vK.w+.5), kind = int(vT.x+.5); float f = blade(vUv,sh), a = clamp(f/max(fwidth(f),.001)+.5,0.,1.), fine = smoothstep(4.,14.,vT.z); if (vT.z < 3.) a = max(a,.75*step(length(vUv*vec2(.8,1.)),.95)); a *= vK.z; if (a < .02) discard;
  vec3 c = turn(uGreen[kind], vK.x, kind, vK.y); float dry = smoothstep(.45,1.,vK.y*.6+vT.y*.4), spot = noise(vUv*.11+vK.xy*7.).g; c = mix(c, vec3(.17,.085,.032)+c*.25, clamp(dry*.55+smoothstep(.55,.8,spot)*.5*fine+smoothstep(.10,.0,f)*.35*fine,0.,.9)); c *= .78+.44*fract(vK.y*13.);
  float rib = smoothstep(.045,.012,abs(vUv.y)), vein = sh == 2 ? smoothstep(.10,.02,abs(fract(atan(vUv.y,vUv.x+.42)*.95+.5)-.5)*length(vUv+vec2(.42,0.))) : smoothstep(.10,.02,abs(fract(vUv.x*3.2-abs(vUv.y)*2.6)-.5)*.6); c = mix(c, c*1.5+.02, max(rib,vein*.55)*fine*.6);
  vec3 n = normalize(vN), v = normalize(uCam-vP); if (dot(n,v) < 0.) n = -n; float nl = dot(n,uSunDir), sun = sunShadow(vP+vec3(0.,0.,.03),n), g = clamp(dot(-v,uSunDir),0.,1.); vec4 T = texture(uAO,(vP.xy-uBoard.xy)/uBoard.zw); float ao = mix(1.15,T.r,.45);
  vec3 through = c*vec3(1.55,1.18,.42)*(.62+1.1*g*g*g); vec3 e = uSunCol*sun; c = mix(c, c*.62, uWet*vT.y); vec3 l = c*(e*max(nl,0.)+irradiance(normalize(n+vec3(0.,0.,.5)))*ao+uGroundCol*.3*max(-n.z+.4,0.)+lampLight(vP,n))+through*(e*max(-nl,0.)+irradiance(-n)*.35*ao+lampLight(vP,-n)*.7); o = vec4(fog(l,vP), a); }`;

/** M leaves in one piece; a near one can curl, a far one is a flat card. position: along the leaf, across it, number of the leaf */
function sheaf(M, near) { const X = near ? [-1.32, -0.55, 0.25, 1] : [-1, 1], Y = near ? [-1, 0, 1] : [-1, 1], P = new Float32Array(M * X.length * Y.length * 3), I = new Uint16Array(M * (X.length - 1) * (Y.length - 1) * 6); let k = 0, j = 0; for (let m = 0; m < M; m++) { const o = k / 3; for (const x of X) for (const y of Y) { P[k++] = x; P[k++] = y; P[k++] = m; } const n = Y.length; for (let a = 0; a < X.length - 1; a++) for (let b = 0; b < n - 1; b++) { const q = o + a * n + b; I.set([q, q + n, q + n + 1, q, q + n + 1, q + 1], j); j += 6; } } return [P, I]; }

export class Leaves {
  constructor(e, trees) {
    this.e = e; this.trees = trees; startBreeze(); this.fall = { value: 0 }; this.near = 1e9; this.on = false; const [M, F, a, b] = SETS[e.level] || SETS[2], hex = (h) => new THREE.Vector3(...[1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2)), u = { ...AIR, uFall: this.fall, uSeason: U.uSeason, uGreen: { value: SPECIES.map((s) => hex(s.col[1])) } };
    this.sets = [[M, a, true], [F, b, false]].map(([m, cap, near]) => { const [P, I] = sheaf(m, near), g = geometry({ position: [P, 3], iA: [new Float32Array(cap * 4), 4, false, true], iB: [new Float32Array(cap * 4), 4, false, true] }, I, null, 1), A = g.getAttribute('iA'), B = g.getAttribute('iB'); A.usage = B.usage = THREE.DynamicDrawUsage; g.instanceCount = 0; const mesh = e.add(g, material(VS(near), FS, u, HAZE), { order: 6, cull: false }); e.show(mesh, false); return { g, A, B, cap, mesh }; }); this.at = [1e9, 0, 0, 0, 0];
  }
  /** fall: how many leaves are coming down that day (season.js) */
  set(fall) { this.fall.value = fall; }
  update(w, t) {
    breathe(Math.min((t - (this.t ?? t)) / 1000, 0.2), this.t == null); this.t = t; const T = this.trees, [ex, ey, ez] = w.eye, v = w.view, high = ez - w.gz(ex, ey), on = (this.on = this.fall.value > 0.01 && high < REACH); this.near = on ? high : 1e9; for (const s of this.sets) this.e.show(s.mesh, on && s.g.instanceCount > 0); if (!on) return;
    const dx = v.x - ex, dy = v.y - ey, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, A = this.at; if (Math.hypot(ex - A[0], ey - A[1], ez - A[2]) < 4 && ux * A[3] + uy * A[4] > 0.985 && this.g === w.view.el >> 3) return; this.at = [ex, ey, ez, ux, uy]; this.g = w.view.el >> 3;
    const G = T.G, near = [], far = [], X = T.X, Y = T.Y; for (let i = Math.floor((ex - REACH) / G); i <= Math.floor((ex + REACH) / G); i++) for (let j = Math.floor((ey - REACH) / G); j <= Math.floor((ey + REACH) / G); j++) for (const k of T.grid.get(i * 4096 + j) || []) { const s = Y[k * 4 + 3]; if (s !== 0 && s !== 1 && s !== 4 && s !== 7) continue; const x = X[k * 4] - ex, y = X[k * 4 + 1] - ey, f = x * ux + y * uy, q = Math.abs(y * ux - x * uy); if (f < -24 || q > f * 0.75 + 34) continue; const D = Math.hypot(x, y, X[k * 4 + 2] - ez); if (D < REACH) (D < CLOSE ? near : far).push([D, k]); }
    near.sort((a, b) => a[0] - b[0]); if (near.length > this.sets[0].cap) far.push(...near.splice(this.sets[0].cap)); far.sort((a, b) => a[0] - b[0]); [near, far].forEach((l, n) => { const s = this.sets[n]; l.length = Math.min(l.length, s.cap); l.forEach(([, k], j) => { s.A.array.set(X.subarray(k * 4, k * 4 + 4), j * 4); s.B.array.set(Y.subarray(k * 4, k * 4 + 4), j * 4); }); s.A.needsUpdate = s.B.needsUpdate = true; s.g.instanceCount = l.length; this.e.show(s.mesh, l.length > 0); });
  }
}
