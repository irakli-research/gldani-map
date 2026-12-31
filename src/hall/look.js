// Light and surfaces of the Public Service Hall: stone and plaster, a hall behind glass, yellow panes, orange floodlight on the east wing by night,
// expanded metal one can see through.
import { GRAIN } from '../gfx/grainGL.js';
import { surfaces } from '../mall/look.js';
import { FLOODS, G, S } from './form.js';

const v3 = (p) => `vec3(${p.map((v) => v.toFixed(3)).join(',')})`, FEET = FLOODS.filter((p) => p[2] < 1);
/** The floodlights at the foot of the slanted wall and on the gallery: narrow beams upwards along the wall */
const FLOOD = /* glsl */ `const vec3 FL[${FLOODS.length}] = vec3[](${FLOODS.map(v3).join(',')});
vec3 flood(vec3 l, vec3 n, float on){ if (on < .01 || l.x < -3. || l.z > 14.) return vec3(0.); float s = 0.; for (int i = 0; i < ${FLOODS.length}; i++) { vec3 d = l-FL[i]; float q = dot(d,d); if (q > 60. || d.z < -.05) continue; float up = d.z/sqrt(q+1e-3), h = length(d.xy); bool low = i < ${FEET.length}; if (low && n.z > -.1) continue; s += (low ? 2.1 : .95)*smoothstep(low ? .10 : .05,.85,up)*(.35+.65*max(dot(n,-d)/sqrt(q+1e-3),0.))/(q*(low ? .55 : .8)+.55)*exp(-h*.12); } return vec3(1.,.255,.055)*s*on*1.45; }
`;
/** Inside the tall hall: daylight from the north front, warm lamps while it is in use. l: place in the axes of the model */
const HALL_LIGHT = /* glsl */ `
vec3 hallLight(vec3 l, vec3 n, float on){ float deep = max(-l.y-1.6,0.), use = mix(.30,1.,smoothstep(.12,.45,uLit)); vec3 sky = irradiance(vec3(0.,.94,.34)), day = sky*(.34*exp(-deep*.16)+.07)*(.62+.38*max(n.y,0.)+.12*max(n.z,0.))+uGroundCol*.10*exp(-deep*.2)*max(-n.z,0.); float under = l.z < 4. && deep > 4.4 ? 4. : 11., lamp = (.55+.45*max(n.z,0.)+.10*max(-n.z,0.))*mix(.72,1.,smoothstep(under,0.,l.z))*mix(.7,1.,smoothstep(1.,5.,deep)); vec2 g_ = (fract((l.xy+vec2(.35,.2))/vec2(2.35,2.6))-.5)*vec2(1.9,2.1); return day+vec3(1.,.86,.66)*lamp*(.05*(1.-on)+.19*use*on*(.72+.5*exp(-1.4*dot(g_,g_)))); }
`;
const FIRST = /* glsl */ `if (m == ${S.spot}) { o = vec4(fog(alb*(irradiance(n)*.35+.22)+alb*(on*3.4+.12)*ao,vP),1.); return; }
  if (m == ${S.flood}) { o = vec4(fog(alb*irradiance(n)*.4+vec3(1.,.36,.10)*on*6.,vP),1.); return; }
  if (m == ${S.inner}) { if (n.z > .9) { alb *= .93+.10*hash2(floor(vL.xy/.6)); vec2 e_ = abs(fract(vL.xy/.6)-.5); alb *= 1.-.22*smoothstep(.485,.497,max(e_.x,e_.y))*near; } o = vec4(fog(mark(alb*hallLight(vL,n,on),v,n),vP),1.); return; }`;
const MORE = /* glsl */ `else if (m == ${S.plaster}) { float j = grid(q,vec2(2.4,1.45),.007), g_ = noise(vec2(q.x*.7,q.y*3.2)).b; alb *= (.80+.30*noise(q*.13).g)*(.90+.20*g_)*(1.-.30*j); alb *= 1.-.10*smoothstep(.52,.9,noise(vec2(q.x*.5,q.y*.05)).g); alb *= coarse(n, vP, ${GRAIN.plaster}., 2., .85, .5); rough = .9; }
  else if (m == ${S.slab}) { alb *= (.80+.32*noise(q*.35).g)*(.9+.2*noise(q*2.1).b)*coarse(n, vP, ${GRAIN.concrete}., 2.1, .9, .6); rough = .92; }
  else if (m == ${S.gold}) { rough = .12; alb *= .9+.2*noise(q*.4).g; }`;
/** Warm pools under the small lamps of the west wing, and the light of the hall on the screen before it */
const GLOW = /* glsl */ `c += alb*flood(vL,n,on)*(m == ${S.metal} ? .55 : 1.); if (m == ${S.gold}) { vec3 r = reflect(v,n); c = c*.45+skyAt(vec3(r.xy,abs(r.z)+.02),1.)*.16+alb*alb*(hallLight(vL,vec3(0.,1.,0.),on)*.5+vec3(.9,.8,.6)*on*.35); }
  if (on > .01 && vL.x < -20.5 && vL.y > -4.2 && n.y > .5 && m == ${S.plaster}) { float up = vL.z > 4.35 ? 8.55-vL.z : 3.9-vL.z, a = abs(fract((-vL.x-(vL.z > 4.35 ? 23. : 22.))/3.52+.5)-.5)*3.52; if (up > 0.) c += alb*vec3(1.,.72,.42)*on*.62*exp(-a*a/(.05+.30*up))*exp(-up*.55)*smoothstep(0.,.25,up); }
  if (on > .01 && m == ${S.metal} && vL.x < .5 && vL.x > -24. && vL.y > -1.75) c += alb*vec3(1.,.82,.58)*on*(.10*max(-n.y,0.)+.05*smoothstep(9.,12.5,vL.z));`;
export const FS = surfaces({ head: FLOOD + HALL_LIGHT, first: FIRST, more: MORE, glow: GLOW, lit: '.52', shown: '.24' });

/** Glass, expanded metal and glass railings. Far away the metal is as thick as its strands cover, seen slantwise it closes */
export const VEIL_FS = /* glsl */ `in vec3 vP, vN, vL; in vec2 vUv; flat in vec4 vC, vB, vE; out vec4 o; ${FLOOD}
void main(){ int m = int(vC.a+.5)&63; vec3 n = normalize(vN), v = normalize(vP-uCam); if (dot(n,v) > 0.) n = -n; float on = smoothstep(.1,.4,uNight), nv = clamp(-dot(v,n),0.,1.);
  if (m == ${G.mesh}) { vec2 p = vUv/vec2(.125,.052), w = fwidth(p); float f = abs(fract(p.x)-.5)*2.+abs(fract(p.y)-.5)*2., e = 2.*(w.x+w.y)+1e-3, line = 1.-smoothstep(.24,.24+min(e,1.),abs(f-1.)), far = smoothstep(.35,1.1,e), all_ = 1.-pow(.60,1./max(nv,.22)), a = clamp(mix(line,all_,far),0.,1.); if (a < .01) discard;
    float sun = sunShadow(vP,n); vec3 alb = srgb(vC.rgb), c = shade(alb,n,vP,.55,.25,1.,sun)+alb*uSunCol*sun*max(-dot(n,uSunDir),0.)*.25+alb*flood(vL,n,on)*.5; o = vec4(fog(c,vP)*a,a); return; }
  float f = .05+.95*pow(1.-nv,5.); vec3 r = reflect(v,n), e = mix(uGroundCol*.55+irradiance(vec3(r.xy,0.))*.05, skyOver(r,vP,1.), smoothstep(-.06,.14,r.z)); vec3 c = e*(f+(m == ${G.rail} ? .03 : .07))+glint(r,sunShadow(vP,n)); float a = clamp(f+(m == ${G.rail} ? .10 : .16*(1.-.5*on)),0.,1.); o = vec4(c,a); }`;
