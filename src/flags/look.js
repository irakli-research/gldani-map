// The flags as they are seen: a smooth sheet through the points of the cloth, what is on it drawn in lines and stars (sharp at any distance, no picture to load), and the light:
// linen is thin, so the sun behind a flag shines through it.
import { PX, PY } from './cloth.js';
import { KIND } from './place.js';

/** position: share of the fly, share of the hoist from the top, number of the flag. uCloth holds the points of all flags, PY rows each */
export const VS = /* glsl */ `in vec3 position; in float aKind; uniform highp sampler2D uCloth; out vec3 vP, vN; out vec2 vU; flat out int vK;
vec3 knot(ivec2 q, int f){ ivec2 c = clamp(q,ivec2(0),ivec2(${PX - 1},${PY - 1})); vec3 a = texelFetch(uCloth,ivec2(c.x,c.y+f*${PY}),0).xyz; if (c == q) return a; ivec2 m = clamp(2*c-q,ivec2(0),ivec2(${PX - 1},${PY - 1})); return 2.*a-texelFetch(uCloth,ivec2(m.x,m.y+f*${PY}),0).xyz; } // past an edge the cloth goes straight on
vec4 way(float t){ return vec4(((2.-t)*t-1.)*t, (3.*t-5.)*t*t+2., ((4.-3.*t)*t+1.)*t, (t-1.)*t*t)*.5; }
vec4 slope(float t){ return vec4((4.-3.*t)*t-1., (9.*t-10.)*t, (8.-9.*t)*t+1., (3.*t-2.)*t)*.5; }
void main(){ int f = int(position.z+.5); vec2 g = position.xy*vec2(${PX - 1}.,${PY - 1}.); ivec2 b = min(ivec2(g),ivec2(${PX - 2},${PY - 2})); vec2 t = g-vec2(b); vec4 wx = way(t.x), wy = way(t.y), sx = slope(t.x), sy = slope(t.y); vec3 p = vec3(0.), du = vec3(0.), dv = vec3(0.);
  for (int j = 0; j < 4; j++) { vec3 r = vec3(0.), d = vec3(0.); for (int i = 0; i < 4; i++) { vec3 k = knot(b+ivec2(i-1,j-1),f); r += k*wx[i]; d += k*sx[i]; } p += r*wy[j]; du += d*wy[j]; dv += r*sy[j]; }
  vP = p; vec3 n = cross(du,dv); vN = n/max(length(n),1e-9); vU = position.xy; vK = int(aKind+.5); gl_Position = uVP*vec4(vP,1.); }`;

export const FS = /* glsl */ `in vec3 vP, vN; in vec2 vU; flat in int vK; out vec4 o; uniform float uSoak;
/** Share of a pixel inside a line d = 0, d below 0 inside; w: size of a pixel in the measure of d (not taken from d itself, which leaps from star to star) */
float in_(float d, float w){ return clamp(.5-d/max(w,1e-5),0.,1.); }
/** A cross whose arms widen outwards with hollow sides, as on the stone of Bolnisi. q in its half sizes */
float bolnisi(vec2 q){ q = abs(q); if (q.y > q.x) q = q.yx; return max(q.x-1., q.y-(.19+.21*q.x*q.x)); }
/** A star with five points, one of them up; r: distance of the points */
float star(vec2 q, float r){ float a = atan(q.x,q.y), s = 6.2831853/5.; a = abs(mod(a+.5*s,s)-.5*s); vec2 p = length(q)*vec2(cos(a),sin(a)), e = r*(.381966*vec2(cos(.5*s),sin(.5*s))-vec2(1.,0.)); p.x -= r; return dot(p,normalize(vec2(e.y,-e.x))); }
/** What is on the cloth. p: from its middle, the hoist is 2 long, the fly 3 */
vec3 cloth(vec2 p, float w){
  if (vK == ${KIND.georgia}) { float c = in_(min(abs(p.x),abs(p.y))-.2,w); vec2 q = abs(p)-vec2(.85,.6); return mix(vec3(.90,.90,.88), vec3(.80,.035,.045), max(c, in_(bolnisi(q/.2)*.2,w))); }
  if (vK == ${KIND.europe}) { float s = 6.2831853/12., a = floor(atan(p.x,p.y)/s+.5)*s; return mix(vec3(.012,.045,.31), vec3(.93,.60,.02), in_(star(p-vec2(sin(a),cos(a))*.6667,.1111),w)); }
  return mix(vec3(.016,.026,.105), vec3(.88,.88,.87), in_(abs(p.x)-.5,w)); }
void main(){ vec3 n = normalize(vN), v = normalize(vP-uCam); if (dot(n,v) > 0.) n = -n; vec2 m = vU*vec2(1.8,1.2), fw = fwidth(m)+1e-6; float near = 1.-smoothstep(.004,.02,max(fw.x,fw.y));
  vec3 alb = cloth(vec2(vU.x*3.-1.5,1.-vU.y*2.),.707*length(fw)/.6); if (vU.x < .02) alb = mix(alb,vec3(.80,.79,.75),in_(m.x-.03,fw.x));
  // threads of uneven thickness, small creases, a double hem all round
  if (near > .01) { float a = noise(vec2(m.x*.45,m.y*9.)).b, b = noise(vec2(m.x*9.,m.y*.45)+.37).b; alb *= 1.+(a+b-1.)*.15*near; vec2 w = m*1.1; float c0 = noise(w).g, cx = noise(w+vec2(.012,0.)).g-c0, cy = noise(w+vec2(0.,.012)).g-c0; vec3 T = normalize(cross(n,abs(n.z) < .9 ? vec3(0.,0.,1.) : vec3(1.,0.,0.))); n = normalize(n+(T*cx+cross(n,T)*cy)*.55*near*(1.-.6*uSoak)); }
  vec2 e = min(m,vec2(1.8,1.2)-m); float hem = min(e.x,e.y), two = in_(hem-.022,max(fw.x,fw.y)); alb *= 1.-.22*exp(-pow((hem-.022)/max(.0022,max(fw.x,fw.y)),2.))*min(1.,.0044/max(fw.x,fw.y));
  alb *= 1.-.42*uSoak*vec3(1.,.97,.93);
  vec3 s = dot(n,uSunDir) < 0. ? -n : n; float sun = sunShadow(vP+s*.02,s), back = dot(n,uSunDir) < 0. ? 1. : 0., thin = (.34+.16*uSoak)*(1.-.5*two), look = max(dot(v,uSunDir),0.);
  vec3 c = shade(alb,n,vP,mix(.93,.78,uSoak),0.,1.,sun*(1.-back)); c += alb*sqrt(alb)*thin*(uSunCol*sun*back*max(-dot(n,uSunDir),0.)*(.8+.9*look*look*look)+irradiance(-n)*.45+lampLight(vP,-n)*.7);
  o = vec4(fog(c,vP),soft_); }`;
export const DEPTH = 'precision highp float; out vec4 o; void main(){ o = vec4(1.); }';
