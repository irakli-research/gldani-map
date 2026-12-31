// Grass with blades, weeds along the edges and the small stones, dry leaves and scraps that lie on any ground, round whoever walks there.
// Three fields of cells move along with the eye: a cell that falls out behind comes in again in front, so only new ones are worked out and each field is one draw call.
// What grows is read from the painted ground map itself (its kind and its colour), so grass stands exactly where the map shows grass. No single stone or scrap is a record of anything: they are strewn by rule.
import * as THREE from 'three';
import { U, material, geometry, tier } from '../gfx/common.js';
import { AIR, BREEZE } from './breeze.js';

const rnd = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
/** What the shader needs to know of the ground at a place: colour, how much it is grass, and whether other ground lies beside it */
const GROUND = /* glsl */ `uniform sampler2D uL0; uniform vec4 uR[4]; uniform vec4 uSeason; vec4 ground(vec2 p){ return textureLod(uL0,(p-uR[0].xy)/uR[0].zw,0.); } bool covered(vec2 p){ vec2 q = abs((p-uR[0].xy)/uR[0].zw-.5); return max(q.x,q.y) < .485; }
vec3 lin_(vec3 c){ return c*c*(c*.305306011+.682171111)+c*.012522878; }`;
const OFF = 'gl_Position = vec4(2.,2.,2.,1.);';

const BLADE_VS = (far) => /* glsl */ `${BREEZE}${GROUND}uniform highp sampler2DArray uGrain; in vec3 position; in vec4 aB; in vec4 iA; out vec3 vP, vN, vA; out float vT; const float FAR = ${far.toFixed(1)};
void main(){ vP = vN = vA = vec3(0.); vT = 0.; float seed = iA.w; if (seed < 0. || uSnow > .5) { ${OFF} return; } float c = cos(seed*6.283), s = sin(seed*6.283); vec2 r = vec2(aB.x*c-aB.y*s,aB.x*s+aB.y*c), at = iA.xy+r; float d = distance(vec3(at,iA.z),uCam), fade = 1.-smoothstep(FAR*.62,FAR,d); if (fade <= 0. || !covered(at)) { ${OFF} return; }
  vec4 g = ground(at); vec3 col = lin_(g.rgb); float grass = smoothstep(.76,.92,g.a), k0 = ground(at+vec2(.42,0.)).a, k1 = ground(at-vec2(.42,0.)).a, k2 = ground(at+vec2(0.,.42)).a, k3 = ground(at-vec2(0.,.42)).a, side = grass*step(min(min(k0,k1),min(k2,k3)),.70), soil = step(.59,g.a)*step(g.a,.71), h1 = fract(aB.w*7.31+seed*3.7), h2 = fract(aB.w*17.7+seed*11.3), h3 = fract(seed*57.3);
  float lush = smoothstep(-.035,.035,col.g-col.r), weed = step(.968-.30*side,h3)+soil*step(.93,h3)*step(aB.w,.6), live = grass*step(h1,.35+.65*lush)+weed*soil; if (live < .5) { ${OFF} return; }
  float patch_ = textureLod(uGrain,vec3(at*.043,0.),0.).g, H = (.036+.066*h2)*(.60+1.15*patch_)*(.55+.45*lush); H += weed*(.07+.20*h3*h2)*(soil > .5 ? .7 : 1.)+side*.05*h2; H *= fade*(1.-uSnow*1.4); float t = position.z, a = aB.z+seed*6.283, lean = (.25+.75*h1)*H*(weed > .5 ? .55 : .8), w = max((.0021+.0016*h2)*(1.+weed*.9), .55*uPx*d)*(1.-t*t*.92); vec2 dir = vec2(cos(a),sin(a)), ac = vec2(-dir.y,dir.x);
  vec2 wind = (uWind*.05+uAir.xy*uAir.z*.05)*(.6+.4*sin(uTime*2.3+at.x*1.7+at.y*1.1+h1*2.))*H*8.; vec3 p = vec3(at,iA.z-.008)+vec3(dir*lean*t*t+ac*position.x*w+wind*t*t, H*t*(1.-.22*t*h1)); vP = p; vT = t; vN = normalize(vec3(dir*(.55-.2*t)+ac*position.x*.5,.95));
  float dry = step(.86-.25*(1.-lush),h2); vec3 fresh = col*mix(vec3(.80,.98,.62),vec3(1.02,1.12,.80),h1); fresh = mix(fresh, fresh*vec3(.80,1.16,.50), uSeason.y*.62); vA = mix(fresh, vec3(.38,.32,.17)*(.7+.5*h1), dry*.75*(1.-.5*weed))*(1.-.1*weed); gl_Position = uVP*vec4(p,1.); }`;
const BLADE_FS = /* glsl */ `in vec3 vP, vN, vA; in float vT; out vec4 o; void main(){ vec3 n = normalize(vN), v = normalize(vP-uCam), alb = vA*mix(.62,1.26,vT); float sun = sunShadow(vP,vec3(0.,0.,1.)); vec3 c = shade(alb,n,vP,.85,0.,mix(.78,1.,vT),sun); c += alb*vec3(1.05,1.15,.5)*uSunCol*sun*pow(max(dot(v,uSunDir),0.),4.)*.45*vT; o = vec4(fog(c,vP),soft_); }`;

/** Stones (part 0) and flat things (part 1): the shader chooses by the kind of ground what lies there, or nothing */
const BIT_VS = (far) => /* glsl */ `${GROUND}in vec4 position; in vec4 iA; out vec3 vP, vA; out float vR; const float FAR = ${far.toFixed(1)};
void main(){ vP = vA = vec3(0.); vR = .9; float s0 = iA.w; if (s0 < 0. || uSnow > .15) { ${OFF} return; } float d = distance(iA.xyz,uCam), fade = 1.-smoothstep(FAR*.7,FAR,d); if (fade <= 0. || !covered(iA.xy)) { ${OFF} return; } vec2 at = iA.xy; vec4 g = ground(at); float k = g.a, K = k*255., h1 = fract(s0*7.31), h2 = fract(s0*31.7), h3 = fract(s0*113.3), h4 = fract(s0*271.9), e = max(max(ground(at+vec2(.5,0.)).a,ground(at-vec2(.5,0.)).a),max(ground(at+vec2(0.,.5)).a,ground(at-vec2(0.,.5)).a));
  bool soil = k > .59 && k < .71, grass = k > .8, slab = k > .15 && k < .45, open_ = K > 3.4 && K < 4.8; float edge = !grass && !soil && e > .59 ? 1. : 0., much = soil ? .80 : grass ? .13 : slab ? .10+.4*edge : open_ ? .28+.4*edge : k < .1 ? .55*edge : 0.; if (h1 > much) { ${OFF} return; }
  bool flat_1 = h2 > (soil ? .74 : grass ? .45 : .62); if (flat_1 != (position.w > .5)) { ${OFF} return; } float a = h3*6.283, c = cos(a), s = sin(a); vec3 p = position.xyz; vec3 col = lin_(g.rgb);
  if (!flat_1) { float r = (soil ? .012+.045*h4*h4*h4 : .007+.012*h4*h4)*fade; vec3 q = p+.33*(vec3(hash2(p.xy*3.1+s0*91.),hash2(p.yz*2.7+s0*53.),hash2(p.zx*3.7+s0*17.))-.5); p = q*vec3(1.,.62+.3*h3,.42+.3*h2)*r; p.z += r*.12; vA = mix(vec3(.30,.285,.26),vec3(.40,.35,.28),h3)*(.62+.6*h4); vA = mix(vA,col,.35); }
  else { bool leaf_ = h4 < .78, end_ = h4 > .87; vec2 z = (leaf_ ? vec2(.030,.019)*(.7+.7*h3) : end_ ? vec2(.013,.0042) : vec2(.045,.032)*(.5+h3)); float up = (p.x*p.x*(.35+.7*h2)+p.y*p.y*.3*h3)*z.x; if (leaf_) p.y *= 1.-.75*abs(p.x); p = vec3(p.xy*z*fade, up+.003); vA = leaf_ ? mix(vec3(.24,.145,.06),vec3(.36,.25,.11),h3) : end_ ? mix(vec3(.62,.58,.50),vec3(.55,.30,.12),step(0.,position.x)) : h3 < .5 ? vec3(.62,.61,.58) : h3 < .7 ? vec3(.42,.40,.36) : h3 < .93 ? vec3(.33,.30,.25) : vec3(.12,.20,.33); vR = leaf_ ? .8 : .6; }
  p = vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z); vP = vec3(at,iA.z)+p; gl_Position = uVP*vec4(vP,1.); }`;
const BIT_FS = /* glsl */ `in vec3 vP, vA; in float vR; out vec4 o; void main(){ vec3 n = normalize(cross(dFdx(vP),dFdy(vP))); if (dot(n,uCam-vP) < 0.) n = -n; float sun = sunShadow(vP,vec3(0.,0.,1.)); vec3 alb = vA*(.8+.4*noise(vP.xy*9.+vP.z*7.).b)*(1.-.35*uWet); o = vec4(fog(shade(alb,n,vP,vR,0.,.85,sun),vP),soft_); }`;

/** A tuft: its blades stand in a cell of the given size. Every vertex: place across the blade, height 0..1; where the blade stands, which way it leans, a number of its own */
function tuft(blades, cell, steps) {
  const P = [], B = [], I = []; for (let b = 0; b < blades; b++) { const o = P.length / 3, x = (rnd(b, 1, 3) - 0.5) * cell * 1.5, y = (rnd(b, 2, 5) - 0.5) * cell * 1.5, a = rnd(b, 3, 7) * 6.2832, q = rnd(b, 4, 9); for (let i = 0; i < steps; i++) for (const s of [-1, 1]) { P.push(s, 0, i / steps); B.push(x, y, a, q); } P.push(0, 0, 1); B.push(x, y, a, q); for (let i = 0; i < steps - 1; i++) { const k = o + i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); } I.push(o + steps * 2 - 2, o + steps * 2 - 1, o + steps * 2); }
  return { a: { position: [new Float32Array(P), 3], aB: [new Float32Array(B), 4] }, i: new Uint16Array(I) };
}
function bits() {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, P = [], I = []; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i), 0); I.push(i); }
  const o = p.count; for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) P.push(i / 2 - 1, j * 2 - 1, 0, 1); for (let i = 0; i < 4; i++) I.push(o + i, o + i + 1, o + i + 6, o + i, o + i + 6, o + i + 5); return { a: { position: [new Float32Array(P), 4] }, i: new Uint16Array(I) };
}

/** n x n cells round the eye */
export class Field {
  constructor(e, form, mat, n, cell, place) {
    this.e = e; this.n = n; this.cell = cell; this.place = place; this.key = new Int32Array(n * n * 2).fill(0x7fffffff); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * n * 4).fill(-1), 4); this.a.usage = THREE.DynamicDrawUsage;
    const g = geometry(form.a, form.i, null, n * n); g.setAttribute('iA', this.a); this.mesh = e.add(g, mat, { order: 3, cull: false }); e.show(this.mesh, false); this.I = this.J = 0x7fffffff;
  }
  /** At most `most` new cells at a time: after a jump the grass is complete some pictures later */
  update(x, y, most) {
    const { n, cell, key } = this, I = Math.floor(x / cell), J = Math.floor(y / cell); if (I === this.I && J === this.J && !this.more) return false; this.I = I; this.J = J; this.more = false; const A = this.a.array; let lo = 1e9, hi = -1;
    for (let j = 0; j < n && !this.more; j++) { const b = j + n * Math.round((J - j) / n); for (let i = 0; i < n; i++) { const a = i + n * Math.round((I - i) / n), o = j * n + i; if (key[o * 2] === a && key[o * 2 + 1] === b) continue; if (!most--) { this.more = true; break; } key[o * 2] = a; key[o * 2 + 1] = b; const s = rnd(a, b, 1), px = (a + rnd(a, b, 2)) * cell, py = (b + rnd(a, b, 3)) * cell, z = this.place(px, py), k = o * 4; A[k] = px; A[k + 1] = py; A[k + 2] = z; A[k + 3] = z < -1e3 ? -1 : s; if (o < lo) lo = o; if (o > hi) hi = o; } }
    if (hi >= 0) { this.a.clearUpdateRanges(); this.a.addUpdateRange(lo * 4, (hi - lo + 1) * 4); this.a.needsUpdate = true; } return this.more;
  }
}

export class Turf {
  /** ground: the uniforms of the ground maps; w: the world, for its heights and houses */
  constructor(e, ground, w) {
    this.e = e; const place = (x, y) => (w.model.grid.at(x, y) ? -1e4 : w.gz(x, y)), u = { ...ground, ...AIR }, two = { side: THREE.DoubleSide }, k = tier.level > 1 ? 1 : 0.75;
    this.fields = [[tuft(18, 0.17, 3), BLADE_VS(7.2), BLADE_FS, Math.round(86 * k), 0.17], [tuft(26, 0.42, 1), BLADE_VS(21), BLADE_FS, Math.round(100 * k), 0.42], [bits(), BIT_VS(12), BIT_FS, Math.round(56 * k), 0.44]].map(([f, vs, fs, n, cell]) => new Field(e, f, material(vs, fs, u, two), n, cell, place));
  }
  /** all: everything at once (a picture is being saved) */
  update(eye, high, all) { const on = high < 16 && U.uSnow.value < 0.9; if (on !== this.on) { this.on = on; for (const f of this.fields) this.e.show(f.mesh, on); } if (on) for (const f of this.fields) if (f.update(eye[0], eye[1], all ? 1e9 : 900)) this.e.dirty = true; }
}
