// The underground passage on screen: concrete, railing, lamps, and the light that falls in through the opening.
import * as THREE from 'three';
import { HEAD, material, plain, geometry, tier } from '../gfx/common.js';
import { HAZE } from '../world/trees.js';
import { S, form, railing, railingSteps } from './form.js';
import { DOWN, END, FLOOR, FORK, HIGH, SKY, bars, branch, foot, inPit, into, out, ray, stair, stops } from './place.js';
import { clamp, smooth } from '../util.js';
import { again, job, work } from '../porches/ahead.js';

const VS = /* glsl */ `in vec3 position; in vec4 aN, aCol; in vec2 aUv; out vec3 vP, vN; out vec2 vU; flat out vec4 vC; void main(){ vP = position; vN = aN.xyz; vU = aUv; vC = vec4(aCol.rgb/255.,aCol.a); gl_Position = uVP*vec4(position,1.); }`;
/** Share of a pixel that the bars of the railing cover, for the flat sheets that stand for them from afar: equally dark at every distance. u: 0 to 1 over a panel of two metres, height; k: how much wider upright and level bars look because they have a side and a top */
const COVER = /* glsl */ `float line_(float d, float w, float p){ return clamp(min(w,(w+p)*.5-abs(d))/p,0.,1.); }
float within_(float x, float a, float b, float p){ return clamp((x-a)/p+.5,0.,1.)*clamp((b-x)/p+.5,0.,1.); }
float bars(vec2 u, vec2 k){ float p = max(fwidth(u.x)*2.,1e-4), q = max(fwidth(u.y),1e-4), x = (fract(u.x+.5)-.5)*2., X = fract(u.x)*2., a = line_(x,.066*k.x,p)*within_(u.y,0.,1.12,q), in_ = within_(X,.075,1.925,p)*within_(u.y,.10,1.02,q);
  float b = min(line_(u.y-.12,.036*k.y,q)+line_(u.y-1.,.036*k.y,q)+line_(abs(x)-.09,.036*k.x,p),1.), c = min(line_(X-.667,.026*k.x,p)+line_(X-1.296,.026*k.x,p),1.)*within_(u.y,.34,.80,q)+min(line_(u.y-.34,.026*k.y,q)+line_(u.y-.80,.026*k.y,q),1.)*within_(X,.667,1.296,p)+line_(X-.907,.026*k.x,p)*within_(u.y,.12,.50,q)+line_(X-1.055,.026*k.x,p)*within_(u.y,.64,1.,q)+line_(u.y-.50,.026*k.y,q)*within_(X,.667,.907,p)+line_(u.y-.64,.026*k.y,q)*within_(X,1.055,1.296,p);
  return 1.-(1.-a)*(1.-in_*(1.-(1.-b)*(1.-min(c,1.))*(1.-min(.113*k.y,.8)))); }`;
const GATE = out(-0.6, END).map((v) => v.toFixed(3)).join(), AXIS = `vec2(${DOWN.map((v) => v.toFixed(5))})`;
const FS = SKY + /* glsl */ `in vec3 vP, vN; in vec2 vU; flat in vec4 vC; out vec4 o; uniform float uIn;
void main(){ int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam), alb = srgb(vC.rgb), em = vec3(0.); if (dot(n,v) > 0.) n = -n; float d = length(uCam-vP), rough = .9, metal = 0., near = 1.-smoothstep(12.,60.,d), wet = uWet;
  vec2 gate = vP.xy-vec2(${GATE}); float past = dot(gate,${AXIS}), aside = length(gate-${AXIS}*past); bool below = past > .02 && vP.z < ${(FLOOR + HIGH + 0.02).toFixed(2)};
  vec4 a = noise(vU*.13+vP.z*.07), b = noise(vU*.71+.3), f = noise(vU*3.3);
  float step_ = m == ${S.tread} || m == ${S.front} ? smoothstep(.07,.22,d*uPx) : 0.; if (step_ > 0.) n = normalize(mix(n,vec3(${DOWN.map((v) => (v * 0.4).toFixed(3))},.92),step_)); // steps narrower than two pixels are one slope
  if (m == ${S.tread} || m == ${S.front} || m == ${S.floor}) { // cast concrete, worn pale where people walk, dark in the corners and under the edge of the step above
    vec2 q = vP.xy*.9; vec4 g = noise(q*.23), h = noise(q*1.9); alb *= (.76+.34*g.g)*mix(1.,.80+.40*f.b,near)*(.92+.16*h.g);
    vec3 even = alb*.86; if (m == ${S.tread}) { float e = vU.y; alb *= 1.+.20*smoothstep(.055,.0,e)*(.5+h.g); alb *= mix(1.,.70+.30*smoothstep(.30,.20,e),step(e,.31)); alb = mix(alb, alb*vec3(.80,.77,.70), smoothstep(.55,.8,b.g)*.5); }
    else if (m == ${S.front}) { alb *= .74+.14*a.r; alb *= 1.-.32*smoothstep(.05,.0,vU.y); alb *= 1.-.22*smoothstep(.55,.85,noise(vec2(vU.x*.31,vP.z*.9)).g); }
    else { vec2 t = fract(vP.xy/.4), w = fwidth(vP.xy/.4)+.02, j = smoothstep(vec2(0.),w,t)*smoothstep(vec2(0.),w,1.-t); alb *= mix(.93,.78+.22*min(j.x,j.y),near)*(.9+.14*hash2(floor(vP.xy/.4))*near); rough = .62; } alb = mix(alb,even,step_); }
  else if (m == ${S.wall} || m == ${S.edge}) { // water marks running down from the rim, the joints of the boards it was cast in, moss where it stays damp
    float top = m == ${S.edge} ? 0. : 4.2-vU.y, run = noise(vec2(vU.x*.55,vU.y*.035)).g, line = abs(fract(vU.y/.62)-.5)*.62; alb *= (.74+.42*a.g)*mix(1.,.86+.28*f.b,near); alb *= 1.-.36*smoothstep(.45,.75,run)*smoothstep(3.6,.0,top); if (m == ${S.wall}) alb *= 1.-.22*smoothstep(.02,.0,.31-line)*near; alb = mix(alb, vec3(.075,.085,.045), smoothstep(.60,.85,b.g*.6+a.r*.5)*(m == ${S.edge} ? .45 : .55*smoothstep(1.3,.0,top))); if (m == ${S.edge}) alb *= mix(1.,.75+.5*f.g,near); }
  else if (m == ${S.trim}) alb *= .82+.26*a.g;
  else if (m == ${S.tile}) { vec2 t = vU/vec2(.6,.3), w = fwidth(t)+.012, q = fract(t), j = smoothstep(vec2(0.),w,q)*smoothstep(vec2(0.),w,1.-q); float id = hash2(floor(t)); alb *= mix(.95,(.90+.12*id)*(.70+.30*min(j.x,j.y)),near); alb *= .84+.22*a.g; alb = mix(alb, vec3(.12,.115,.11), smoothstep(.22,.12,vU.y)); rough = .38; }
  else if (m == ${S.ceiling}) alb *= .80+.30*noise(vP.xy*.21).g;
  else if (m == ${S.iron}) { rough = .5; metal = .15; }
  else if (m == ${S.box}) { rough = .55; alb *= .88+.18*noise(vP.xz*.9+vP.y).g; }
  else if (m == ${S.door}) { vec2 q = vec2(abs(vU.x),vU.y); float leaf = step(q.x,1.12)*step(q.y,2.12), rim = max(step(1.04,q.x),max(step(2.04,q.y),step(q.x,.045))), kick = step(q.y,.10); vec3 pane = vec3(.52,.62,.60)*(.75+.35*smoothstep(2.,.2,q.y)); alb = mix(alb*(.84+.2*a.g), mix(pane*.35, vec3(.33,.34,.35), max(rim,kick)), leaf); em = pane*leaf*(1.-max(rim,kick))*.8; rough = .4; }
  alb *= 1.-.25*wet*(below ? 0. : 1.); float seen = below ? 1. : pitSky(vP+n*.02, n, 27.95), out_ = seen/(1.-.38*(1.-seen)) /* what the walls throw back */, on = flat_()*mix(mix(.20,.42,uNight),.62,uIn);
  if (m == ${S.lamp}) { o = vec4(fog(vec3(1.,.95,.84)*on*3.2,vP),0.); return; }
  // daylight reaches a few metres into the passage; its lamps, one every five metres, light the rest of it and at night the foot of the stairs
  float day = below ? .34*exp(-max(past,0.)*.42)*(m == ${S.ceiling} ? .55 : 1.) : out_; if (!below) alb = snowy(alb,n.z*smoothstep(.25,.7,out_),vP.xy,rough);
  float sun = below && past > 9. ? 0. : sunShadow(vP,n); vec3 c = shade(alb,n,vP,rough,metal,below ? 1. : day,sun); if (below) c *= mix(day,1.,clamp(sun,0.,1.)*step(.05,dot(n,uSunDir))); else c *= mix(1.,.30+.70*day,uNight);
  float gap = abs(mod(vU.x+2.5,5.)-2.5), far = vU.x < -50. ? dot(vP.xy-vec2(${FORK.map((v) => v.toFixed(3))}),vP.xy-vec2(${FORK.map((v) => v.toFixed(3))})) : gap*gap+(m == ${S.tile} || m == ${S.door} ? 4. : vU.y*vU.y), lamp = below ? (.36+1./(1.+far*.30))*(m == ${S.ceiling} ? .55 : m == ${S.tile} ? .82+.46*smoothstep(0.,1.9,vU.y) : 1.) : mix(.55,1.5,uNight)*max(dot(n,normalize(vec3(-gate,${(FLOOR + 1.6).toFixed(2)}-vP.z)))*.8+.2,0.)/(1.+dot(gate,gate)*.16)*smoothstep(1.,-1.5,vP.z-${(FLOOR + 1.8).toFixed(2)});
  if (below && m == ${S.trim}) lamp = .5; c += alb*vec3(1.,.93,.80)*on*lamp*1.5+em*on; o = vec4(fog(c,vP),below ? .5 : soft_); }`;
const FAR = COVER + /* glsl */ `in vec3 vP, vN; in vec2 vU; flat in vec4 vC; out vec4 o; void main(){ vec3 n = normalize(vN), v = normalize(vP-uCam); if (dot(n,v) > 0.) n = -n; float f = max(abs(dot(n,v)),.05), a = 1.-bars(vU,1.+min(vec2(abs(v.y*n.x-v.x*n.y),abs(v.z))/f,3.)); a = min(1.-a*a,.99); /* squared, as the edges of the near bars are smoothed after the light has become a colour */ if (a < .004) discard; vec3 alb = srgb(vC.rgb); o = vec4(fog(shade(alb,n,vP,.5,.15,1.,sunShadow(vP,n)),vP),a); }`;
const DEPTH = `precision highp float; out vec4 o; void main(){ o = vec4(1.); }`, SHEER = /* glsl */ `precision highp float; ${COVER} in vec2 vU; out vec4 o; void main(){ if (fract(52.9829189*fract(dot(floor(gl_FragCoord.xy), vec2(.06711056,.00583715)))) > bars(vU,vec2(1.))) discard; o = vec4(1.); }`;
const CLOSE = 105, AHEAD = 40, HERE = [0, -1355]; // AHEAD: metres before the railing is seen with every bar at which it is begun

export class Under {
  /** gz: height of the ground on the board */
  constructor(e, gz) {
    this.e = e; this.gz = gz; const o = { side: THREE.DoubleSide }; this.u = { uIn: { value: 0 } }; this.mats = [[material(VS, FS, this.u, o), plain(HEAD + VS, DEPTH, e.depthUniforms(), o)], [material(VS, FAR, {}, HAZE), plain(HEAD + VS, SHEER, e.depthUniforms(), o)]];
    this.body = this.add(form(gz), [-12, -1382, 24, 46]); this.far = this.add(railing(gz, true), [-1, -1349, 28, 34], 1); this.near = null;
  }
  add(k, ball, far = 0) { const [mat, depth] = this.mats[far]; return this.e.add(geometry({ position: [new Float32Array(k.p), 3], aN: [new Int8Array(k.n), 4, true], aCol: [new Uint8Array(k.c), 4], aUv: [new Float32Array(k.u), 2] }, k.v > 65535 ? new Uint32Array(k.i) : new Uint16Array(k.i), ball), mat, { depth, maps: [true, true, true], order: far ? 7 : 2 }); }
  /** Height of what one sees there: the steps in the opening, or null */
  level(x, y) { return inPit(x, y) ? stair(x, y, true) : null; }
  foot(o, slope) { return foot(o, slope); }
  /** Is o below the street, on the stairs or in the passage? */
  under(o) { return !!o.low || inPit(o.x, o.y); }
  bars(o, x, y) { return bars(o, x, y); }
  /** Closed to bicycles: the opening and its railings */
  shut(x, y) { return inPit(x, y) || stops(x, y, 0.45); }
  /** Where one comes out at the top of the stairs */
  get exit() { return out(3, -1); }
  ray(o, d) { return ray(o, d, this.gz); }
  update(w, t) {
    const [x, y, z] = w.eye, e = this.e, R = CLOSE * (tier.lean ? 0.6 : 1), D = Math.hypot(x - HERE[0], y - HERE[1], z - 28) - 25, by = D < R;
    if (!this.near && D < R + AHEAD) { this.job ??= job(railingSteps(this.gz, false)); if (work(this.job, e, t, by)) { this.near = this.add(this.job.value, [-1, -1349, 28, 34]); this.job = null; } else if (by) again(e); } // made in pieces and begun early (porches/ahead.js); until it stands the flat one is seen
    if (this.near) e.show(this.near, by); e.show(this.far, !(by && this.near));
    this.deep = !!w.view.low && z < this.gz(x, y);
    // the eye gets used to the dim passage
    let k = 0; if (w.view.low) { const [, t] = into(x, y); k = inPit(x, y) ? smooth(6, END, t) * 0.4 : 0.4 + 0.6 * smooth(0, 5, branch(x, y).s < 13 ? t - END : 9); } this.u.uIn.value = clamp(k);
  }
}
