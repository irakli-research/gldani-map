// The look of the plants of plants.js: bark, and small cards that are buds, blossom, leaves or nothing, as the season has it.
import * as THREE from 'three';
import { HEAD, material, plain, geometry } from '../gfx/common.js';
import { AIR, BREEZE } from '../world/breeze.js';
import { LEAF, TURN } from '../world/trees.js';
import { U } from '../gfx/common.js';
import { typed } from '../porches/ahead.js';

/** How a branch at height h over its root moves; what hangs in the crown moves with it */
export const SWAY = /* glsl */ `${BREEZE}
vec2 sway(vec3 w, float h){ float k = clamp(h/5.,0.,1.3); return (uWind*.010+.008)*k*k*4.*(sin(uTime*1.3+w.x*.35+w.y*.2+k*2.)+.35*sin(uTime*3.7+w.x*2.1+w.y*1.7))+uAir.xy*uAir.z*.006*k*k*5.*blown(airTime(w.xy)).z*(1.+.25*sin(uTime*5.1+w.x*1.9)); }`;
const VS = /* glsl */ `${SWAY}uniform vec4 uAt, uSeason; in vec3 position; in vec4 aN, aA; out vec3 vP, vN; out vec2 vU; flat out vec4 vK;
void main(){ float q = aA.y/255., s = 1.; int kind = 0; vec3 p = position, n = aN.xyz, w0 = uAt.xyz+vec3(p.x*cos(uAt.w)-p.y*sin(uAt.w), p.x*sin(uAt.w)+p.y*cos(uAt.w), p.z); vU = vec2(0.);
  if (aA.x > 200.) { float f = fract(q*71.31), far = distance(w0,uCam), keep = clamp(26./max(far,1.),.10,1.), fat = 1./sqrt(keep); int c = int(aA.z+.5); vU = vec2(c == 1 || c == 2 ? 1. : -1., c > 1 ? 1. : -1.);
    if (aA.w > 5.5) { kind = 7; s = .19+.09*f; } else if (aA.w > 3.5) { kind = 4; s = .030+.022*f; } else if (aA.w > 2.5) { kind = 5; s = f < .35+.65*(1.-uSummer) ? .022+.016*fract(f*9.) : 0.; } else if (aA.w < .5 && q < uSeason.x*.96) { kind = 2; s = .023+.009*f; } else if (f < uSummer*1.05) { kind = 3; s = (.056+.024*fract(f*17.))*(.5+.5*uSummer); } else { kind = 1; s = uSeason.x > .5 || uSummer > .6 ? 0. : .0045; }
    if (fract(q*37.7+f*3.1) > keep || far < .4) s = 0.; s *= fat; if (s <= 0.) { gl_Position = vec4(2.,2.,2.,1.); return; }
    vec3 t = normalize(cross(n,vec3(.31,.17,.93))+vec3(1e-4,0.,0.)), b = cross(n,t); float a = 6.2832*fract(q*13.7+f); vec3 T = t*cos(a)+b*sin(a), B = b*cos(a)-t*sin(a); if (kind == 3) { B.z -= .5; B = normalize(B); T = normalize(cross(B,n)+vec3(1e-4,0.,0.)); n = cross(T,B); } p += (T*vU.x+B*(kind == 3 ? vU.y+1. : vU.y))*s; }
  else if (aA.x < 1. && aA.z < 60.) { float r = aA.z*.00025, want = min(.32*uPx*distance(w0,uCam),r*3.+.004); p += n*max(want-r,0.); } // a twig is never thinner than a line one can see
  else if (aA.x > 50.) { kind = 6; vU = vec2(q,0.); if (fract(aA.z*.37+aA.w*.013) > clamp(24./max(distance(w0,uCam),1.),.0,1.)) { gl_Position = vec4(2.,2.,2.,1.); return; } }
  float C = cos(uAt.w), S = sin(uAt.w); vec3 w = uAt.xyz+vec3(p.x*C-p.y*S, p.x*S+p.y*C, p.z); if (kind == 6) w.xy += (uWind*.012+.01)*q*q*(sin(uTime*2.3+w.x*2.+w.y)+.4*sin(uTime*5.+w.y*7.)); else if (kind != 5) w.xy += sway(w0, p.z-aN.w*4.); vP = w; vN = vec3(n.x*C-n.y*S, n.x*S+n.y*C, n.z); vK = vec4(float(kind), q, aA.z, aA.w); gl_Position = uVP*vec4(w,1.); }`;
/** Which part of a card is there */
const CUT = /* glsl */ `vec2 leaf3(vec2 u, float q){ vec2 p = u+vec2(0.,1.), best = vec2(-1.,1.); for (int i = 0; i < 3; i++) { float a = (float(i)-1.)*(.72+.25*fract(q*31.7))+.2*(fract(q*13.1)-.5), c = cos(a), s = sin(a), y = (p.x*s+p.y*c)/(i == 1 ? 1.95 : 1.45), x = p.x*c-p.y*s, w = .62*pow(max(y*(1.-y),0.),.66)*(1.+.05*sin(y*70.))-abs(x); if (w > best.x) best = vec2(w,abs(x)); } return best; } // a spray of three leaves: inside when x > 0; y: distance from the rib
bool there(int k, vec2 u, float q){ if (k == 0 || k == 6) return true; if (k == 3) return leaf3(u,q).x > 0.; float r = length(u), a = atan(u.y,u.x); if (k == 7) return abs(u.x) < .56*(1.-u.y*u.y)*(.30+.70*abs(sin(u.y*13.-abs(u.x)*9.+q*7.))) || abs(u.x) < .07*(1.-u.y); if (k == 2) return r < .62+.36*sqrt(abs(cos(a*2.5+q*9.))); if (k == 4) return r < .56+.40*pow(abs(cos(a*1.5+.8)),.7)-.10*step(2.6,abs(a)); if (k == 5) return abs(u.x) < .55*sqrt(max(1.-u.y*u.y,0.)); return r < 1.; }`;
const FS = /* glsl */ `in vec3 vP, vN; in vec2 vU; flat in vec4 vK; out vec4 o; uniform vec4 uSeason; ${TURN}${LEAF}${CUT}
void main(){ int k = int(vK.x+.5); float q = vK.y, f = fract(q*71.31); if (!there(k,vU,q)) discard; vec3 n = normalize(vN), v = normalize(vP-uCam), alb, c; if (dot(n,v) > 0.) n = -n; float rough = .9, sun;
  if (k == 0) { float tone = q*255., th = smoothstep(135.,85.,tone); vec4 a = noise(vec2(vP.x*2.7+vP.y*2.1,vP.z*1.3)), l = noise(vec2((vP.x+vP.y)*1.1,vP.z*13.)); alb = mix(vec3(.125,.082,.062), vec3(.235,.205,.180), th)*(.66+.66*a.g); alb *= 1.-.34*th*smoothstep(.55,.75,l.g)*smoothstep(.35,.6,noise(vec2((vP.x-vP.y)*2.3,vP.z*5.)).g); alb = mix(alb, vec3(.30,.33,.27), th*.35*smoothstep(.62,.8,noise(vP.xy*1.7+vP.z*.9).g)); sun = sunShadow(vP+n*.012,n); alb = snowy(alb,n.z*1.1,vP.xy*3.,rough); c = shade(alb,n,vP,rough,0.,.8,sun); }
  else if (k == 6) { q = vU.x; f = fract(vK.z*.618); float dry = step(.62-.42*(1.-uSummer),fract(vK.w*.37)); alb = mix(mix(vec3(.105,.135,.045),vec3(.15,.17,.055),f), mix(vec3(.36,.29,.16),vec3(.25,.20,.115),f), dry)*(.45+.75*q); sun = sunShadow(vP+vec3(0.,0.,.03),vec3(0.,0.,1.)); alb = snowy(alb,.62*q,vP.xy*3.,rough); c = shade(alb,normalize(vec3(n.xy*.35,1.)),vP,.95,0.,.55+.45*q,sun); }
  else if (k == 5) { alb = mix(vec3(.17,.085,.035),vec3(.30,.19,.075),f)*(.8+.3*vU.x*vU.x); sun = sunShadow(vP+vec3(0.,0.,.02),n); alb = snowy(alb,n.z*.9,vP.xy*3.,rough); c = shade(alb,n,vP,.85,0.,.9,sun); }
  else { sun = sunShadow(vP+n*.03,n); if (k == 1) alb = vec3(.16,.07,.045); else if (k == 2) { float r = length(vU); alb = mix(vec3(.62,.42,.20), mix(vec3(.90,.80,.81),vec3(.90,.66,.72),f*.7), smoothstep(.12,.30,r)); } else if (k == 7) { alb = mix(vec3(.020,.040,.020),vec3(.040,.068,.030),f)*(.8+.4*abs(vU.x)); } else if (k == 4) { alb = mix(vec3(.030,.062,.022),vec3(.055,.10,.03),f); alb = mix(alb, vec3(.16,.20,.12), smoothstep(.06,.0,min(abs(vU.x),abs(vU.y)))*.5); }
    else { alb = mix(vec3(.050,.115,.022),vec3(.085,.16,.030),f)*(.9+.35*smoothstep(.05,.0,leaf3(vU,q).y)); alb = turn(alb*1.6,.35,4,.35+.65*f)/1.6; } alb = snowy(alb,k == 2 ? 0. : k == 7 ? .18+.38*f : n.z*.5+.2,k == 7 ? vec2(vP.x+vP.z*1.7,vP.y-vP.z*1.3)*3. : vP.xy*3.,rough); c = foliage(alb,n,vP,.78,sun,0.); }
  o = vec4(fog(c,vP),soft_); }`;
/** The material of groves that stand at `at` (a Vector4: where their origin is on the board and how they are turned) and the one for the shadow maps; one pair serves any number of groves */
export function groveMats(e, at) { const u = { uAt: { value: at }, uSeason: U.uSeason, ...AIR }, side = { side: THREE.DoubleSide }; return [material(VS, FS, u, side), plain(HEAD + VS, `precision highp float; in vec2 vU; flat in vec4 vK; out vec4 o; ${CUT} void main(){ int k = int(vK.x+.5); if (!there(k,vU,vK.y)) discard; o = vec4(1.); }`, { ...e.depthUniforms(), uCam: U.uCam, uTime: U.uTime, uWind: U.uWind, uSummer: U.uSummer, ...u }, side)]; }
/** A grove's lists as arrays for the graphics card, in pieces (see porches/ahead.js): { p, n, a, i }, which addGrove takes as well as a Grove */
export function* groveArrays(g) { const p = yield* typed(Float32Array, g.p), n = yield* typed(Int8Array, g.n), a = yield* typed(Uint8Array, g.a), i = yield* typed(Uint32Array, g.i); return { p, n, a, i }; }
/** g: a Grove, or what groveArrays made of one; at: see groveMats; mats: a pair from groveMats that is shared, else the grove gets its own */
export function addGrove(e, g, at, { live = false, shadow = true, mats = null } = {}) {
  const [mat, dep] = mats || groveMats(e, at), T = (C, l) => (l instanceof C ? l : new C(l)), G = geometry({ position: [T(Float32Array, g.p), 3], aN: [T(Int8Array, g.n), 4, true], aA: [T(Uint8Array, g.a), 4] }, T(Uint32Array, g.i));
  return e.add(G, mat, { depth: (shadow && dep) || null, maps: [true, true, false], order: 3, cull: false, live });
}
