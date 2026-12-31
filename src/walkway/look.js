// Surfaces of the footbridges: weathered concrete, the worn walking surface, plain boards, railings blended by the share of a pixel their bars cover,
// and the ways into the building, whose inside is worked out from the angle one looks in at.
import { GRAIN } from '../gfx/grainGL.js';
import { S } from './form.js';

export const VS = /* glsl */ `in vec3 position; in vec4 aN, aCol; in vec2 aUv; out vec3 vP, vN; out vec2 vU; flat out vec4 vC; void main(){ vP = position; vN = aN.xyz; vU = aUv; vC = vec4(aCol.rgb/255.,aCol.a); gl_Position = uVP*vec4(vP,1.); }`;
const BARS = /* glsl */ `float stripe(float d, float w){ float p = max(fwidth(d),1e-4); return clamp(min(w,(w+p)*.5-abs(d))/p,0.,1.); }
/** u: metres along, h: 0 to 1 up; s: how much longer the way through is when seen along it */
float rail(vec2 u, float s){ float z = u.y*1.06, p = fwidth(u.x)/.125, bars = mix(stripe((fract(u.x/.125)-.5)*.125,.016), min(.128*s,.75), smoothstep(.35,1.1,p)), post = stripe((fract(u.x/2.4+.5)-.5)*2.4,.05); return max(max(bars, post), max(stripe(z-1.04,.064), stripe(z-.08,.036))); }`;
const HALL = /* glsl */ `{ // looking into a corridor: where the ray meets its walls, floor, ceiling or far end
    vec3 N = normalize(vN); if (dot(v,N) > 0.) discard; vec2 T = vec2(-N.y,N.x), q = vec2(vU.x,vU.y), H = vC.rg*255./40.; float D = vC.b*25.5; vec3 r = vec3(dot(v.xy,T), v.z, -dot(v.xy,N.xy)); r = vec3(abs(r.x) < 1e-4 ? 1e-4 : r.x, abs(r.y) < 1e-4 ? 1e-4 : r.y, max(r.z,1e-4));
    float a = (sign(r.x)*H.x-q.x)/r.x, b = ((r.y > 0. ? H.y : 0.)-q.y)/r.y, c = D/r.z, t = min(a,min(b,c)), z = r.z*t; vec3 day = irradiance(vec3(N.xy,.3)), lamp = vec3(1.,.80,.55)*on; bool end = c <= t+1e-3; float y = q.y+r.y*t, x = q.x+r.x*t;
    vec3 w = t == b && !end ? (r.y > 0. ? vec3(.44,.42,.38) : vec3(.20,.19,.175)) : vec3(.50,.47,.41); w *= .85+.3*noise(vec2(z*.21,(x+y)*.3)).g; vec3 c0 = w*(day*(.07+.80*exp(-z*.55)+.16*exp(-(D-z)*.6))+lamp*(.12+.10*sin(z*1.35)*sin(z*1.35)));
    if (end) c0 = day*.55*step(abs(x),H.x*.82)*step(y,H.y*.86)+w*.05*day; if (r.y > 0. && t == b && !end) c0 += lamp*3.*smoothstep(.12,.08,abs(x))*step(.35,abs(fract(z/D*4.)-.5)*0.+step(abs(fract(z/D*4.)-.5),.14)); o = vec4(fog(c0,vP),1.); return; }`;
export const FS = (veil) => /* glsl */ `${veil ? BARS : ''} in vec3 vP, vN; in vec2 vU; flat in vec4 vC; out vec4 o;
void main(){ int m = int(vC.a+.5); vec3 v = normalize(vP-uCam); float on = smoothstep(.1,.4,uNight); ${veil ? '' : `if (m == ${S.hall}) ${HALL}`}
  vec3 n = normalize(vN), alb = srgb(vC.rgb), em = vec3(0.); if (dot(n,v) > 0.) n = -n; float rough = .92, metal = 0., thin = 1., ao = 1., in1 = 0.; vec2 w = abs(n.y) > abs(n.x) ? vec2(vP.x,vP.z) : vec2(vP.y,vP.z);
  ${veil ? `float s = min(1./max(abs(dot(n,v)),.12),3.2); thin = min(rail(vU,s),.99); if (thin < .004) discard; rough = .6; metal = .1; alb *= .8+.4*noise(vU*vec2(.3,.9)).g;` : `
  if (m != ${S.dark} && m != ${S.grey} && m != ${S.red}) { ao = vU.x; in1 = vU.y; }
  if (m == ${S.concrete}) { float a = noise(w*.11).g, b = noise(vec2(w.x*.8,w.y*.05)+.4).b, e = noise(w*.9).b, r = smoothstep(.52,.78,noise(vec2(w.x*.35,w.y*.03)+.7).r); alb *= (.72+.46*a)*(.84+.28*b)*(.88+.24*e); alb = mix(alb, alb*vec3(.62,.60,.58), r*.55*(1.-abs(n.z))); alb *= coarse(n, vP, ${GRAIN.concrete}., 2.3, .9, .6); }
  else if (m == ${S.deck} || m == ${S.step} || m == ${S.paving}) { float a = noise(vP.xy*.13).g, b = noise(vP.xy*.71).b, e = noise(vP.xy*2.9).g; alb *= (.76+.4*a)*(.84+.3*b)*(.92+.16*e)*coarse(n, vP, ${GRAIN.concrete}., 2.1, .9, .6); if (m == ${S.paving}) { vec2 q = abs(fract(vP.xy/1.)-.5), f = fwidth(vP.xy)+1e-4; float g = max(1.-smoothstep(0.,.012+f.x,.5-q.x), 1.-smoothstep(0.,.012+f.y,.5-q.y)); alb *= 1.-.28*g*clamp(.03/max(f.x,f.y),0.,1.); } if (m == ${S.deck}) { float c = noise(vP.xy*.31+.2).r; alb = mix(alb, alb*.72, smoothstep(.56,.62,c)*.5); } }
  else if (m == ${S.plaster}) alb *= (.85+.3*noise(w*.4).g)*coarse(n, vP, ${GRAIN.plaster}., 2., .85, .5);
  else if (m == ${S.grey}) { float u = vU.x/.18, p = fwidth(u), x = (fract(u)-.5)*2., k = 1.-smoothstep(.12,.38,p); vec2 t = vec2(-n.y,n.x); n = normalize(n+vec3(t,0.)*x*x*x*1.1*k); alb *= mix(1.11, .82+.36*smoothstep(0.,.35,abs(x)), k)*(.80+.36*noise(vec2(vU.x*.5,vU.y*.09)).g); float j = 1.-smoothstep(.02,.03+fwidth(vU.x),abs(fract(vU.x/3.+.5)-.5)*3.); alb *= 1.-.35*j; rough = .5; metal = .25; }
  else if (m == ${S.dark} || m == ${S.red}) { alb *= .78+.44*noise(vec2(vU.x*.23,vU.y*.12)).g; float j = 1.-smoothstep(.012,.02+fwidth(vU.x),abs(fract(vU.x/2.44+.5)-.5)*2.44); alb *= 1.-.3*j; if (m == ${S.red}) alb = mix(alb, alb*vec3(1.5,1.7,1.7), .5*smoothstep(.35,.8,noise(vU*vec2(.31,.05)).r)); rough = .55; }
  else if (m == ${S.metal}) { rough = .5; metal = .2; }
  else if (m == ${S.lamp}) { o = vec4(fog(alb*irradiance(vec3(0,0,1))*.2+vec3(1.,.82,.56)*on*4.5,vP),1.); return; }`}
  float sun = sunShadow(vP,n); alb *= 1.-.2*uWet*step(.6,ao); if (ao > .6 && in1 < .5) alb = snowy(alb, thin < 1. ? 0. : n.z, vP.xy, rough); vec3 c = shade(alb,n,vP,rough,metal,ao,sun)+em; if (in1 > .5) c += alb*vec3(1.,.76,.48)*on*.5; if (thin < 1.) c += alb*uSunCol*sun*abs(dot(n,uSunDir))*.18; o = vec4(fog(c,vP),${veil ? 'thin' : 'soft_'}); }`;
/** For the shadow maps: a railing lets most of the sun through */
export const DEPTH = /* glsl */ `precision highp float; float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); } in vec2 vU; flat in vec4 vC; out vec4 o; void main(){ int m = int(vC.a+.5); if (m == ${S.hall}) discard; if (m == ${S.rail} && vU.y < .92 && abs(fract(vU.x/2.4+.5)-.5)*2.4 > .04 && ign(gl_FragCoord.xy) > .2) discard; o = vec4(1.); }`;
