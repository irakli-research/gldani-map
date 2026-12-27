// Surfaces of the monument: painted concrete smoothed by hand, the dark red fruit, a rendered wall that rain has streaked, bare earth.
import { S } from './form.js';

export const VS = /* glsl */ `in vec3 position; in vec4 aN, aCol; in vec2 aUv; out vec3 vP, vN; out float vO; flat out vec4 vC; void main(){ vP = position; vN = aN.xyz; vO = aUv.x; vC = vec4(aCol.rgb/255.,aCol.a); gl_Position = uVP*vec4(vP,1.); }`;
export const FS = /* glsl */ `in vec3 vP, vN; in float vO; flat in vec4 vC; out vec4 o;
void main(){ int m = int(vC.a+.5); vec3 n = normalize(vN), alb = srgb(vC.rgb); float rough = .93, up = max(n.z,0.), near = 1.-smoothstep(.004,.03,fwidth(vP.z)+fwidth(vP.x)); vec2 w = abs(n.y) > abs(n.x) ? vP.xz : vP.yz; if (abs(n.z) > .75) w = vP.xy;
  float a = noise(w*.23).g, b = noise(w*1.1+.3).b, e = noise(w*4.3).g, t = noise(vec2(w.x*1.4,w.y*.12)+.6).r;
  if (m != ${S.earth}) { vec2 g = vec2(noise(w*2.6+.01).r-noise(w*2.6-.01).r, noise(w*2.6+vec2(.01,-.01)).g-noise(w*2.6-vec2(.01,-.01)).g); vec3 s = abs(n.z) > .75 ? vec3(1,0,0) : normalize(vec3(-n.y,n.x,0.)); n = normalize(n+(s*g.x+cross(n,s)*g.y)*(m == ${S.wall} ? .35 : .8)*near); } // the hand's traces
  if (m == ${S.hand}) { alb *= (.86+.24*a)*(.90+.18*b)*(.95+.1*e); alb = mix(alb, alb*vec3(.74,.70,.60), .55*smoothstep(.75,.25,vO)); }
  else if (m == ${S.fruit}) { alb *= (.80+.38*a)*(.84+.30*b)*(.92+.16*e); alb = mix(alb, alb*vec3(.55,.5,.5), .6*smoothstep(.7,.2,vO)); rough = .82; }
  else if (m == ${S.wall}) { alb *= (.84+.28*a)*(.88+.2*b)*(.95+.1*e); alb = mix(alb, alb*vec3(.70,.66,.60), .55*smoothstep(.5,.75,t)*(1.-up)); alb = mix(alb, vec3(.12,.10,.085), .45*smoothstep(.80,.52,vO)*(1.-up)); }
  else { float c = noise(vP.xy*.9).b, d = noise(vP.xy*3.7).r; alb *= (.62+.5*c)*(.7+.6*d); alb = mix(alb, vec3(.10,.115,.045), .5*smoothstep(.56,.72,noise(vP.xy*.31+.2).g)); rough = 1.; }
  float ao = vO, sun = sunShadow(vP,n); alb *= 1.-.28*uWet*(m == ${S.earth} ? 1.2 : .8); rough -= .25*uWet*step(.5,up); alb = snowy(alb, up*smoothstep(.35,.7,ao), vP.xy, rough); o = vec4(fog(shade(alb,n,vP,rough,0.,ao,sun),vP),soft_); }`;
export const DEPTH = /* glsl */ `precision highp float; out vec4 o; void main(){ o = vec4(1.); }`;
