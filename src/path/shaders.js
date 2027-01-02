// Shaders of the path tracer: the tracing itself, and the app's own materials turned so that they take their light from it.
import { HEAD, LIGHT, QUAD } from '../gfx/common.js';
import { WIDE } from './scene.js';

/** Replaces the body of a GLSL function; the text stays as it is when the function is not there */
export function rebody(src, head, body) { const a = src.indexOf(head); if (a < 0) return src; let i = src.indexOf('{', a), n = 0; const from = i; for (; i < src.length; i++) { if (src[i] === '{') n++; else if (src[i] === '}' && !--n) break; } return `${src.slice(0, from)}{ ${body} }${src.slice(i + 1)}`; }

const OCT = /* glsl */ `vec2 octE(vec3 n){ n /= abs(n.x)+abs(n.y)+abs(n.z)+1e-9; return n.z >= 0. ? n.xy : (1.-abs(n.yx))*vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.); }
vec3 octD(vec2 e){ vec3 n = vec3(e, 1.-abs(e.x)-abs(e.y)); float t = max(-n.z,0.); n.xy += vec2(n.x >= 0. ? -t : t, n.y >= 0. ? -t : t); return normalize(n+1e-9); }`;
const SOFT = 'float soft(sampler2DShadow m, vec3 s)', AROUND = 'vec3 around(vec3 p, vec3 n, float ao, out float open)';

/** A material of the app that first tells what lies in each pixel (normal, mirrored ray) and then, in a second round, is lit by what was traced for that pixel */
export function relight(fs) {
  if (!fs.includes(AROUND) || !fs.includes('out vec4 o;')) return null;
  let s = rebody(fs, SOFT, 'return pcf(m, s, 1.3);'); s = rebody(s, AROUND, 'if (uPtMode == 0) { open = 1.; return vec3(0.); } vec4 t = texelFetch(uPtE, ivec2(gl_FragCoord.xy), 0); open = clamp(t.a,0.,1.); vec3 c = uNight < .02 ? vec3(0.) : lampLight(p,n); return (t.rgb+c)*mix(ao,1.,.35);');
  s = s.replace('#define GI0', `uniform int uPtMode; uniform vec2 uPtJ; uniform sampler2D uPtE, uPtR; vec3 ptN = vec3(0.,0.,1.); vec4 ptRay = vec4(0.);\n${OCT}
/** What a mirror shows here, where a ray was sent; the old guess elsewhere */
vec3 ptMirror(vec3 r, vec3 old){ ptRay = vec4(r,1.); if (uPtMode == 0) return old; vec4 t = texelFetch(uPtR, ivec2(gl_FragCoord.xy), 0); return t.a > .5 ? t.rgb : old; }\n#define GI0`);
  s = s.replace('vec3 vw = normalize(uCam-p); float nl', 'ptN = n; vec3 vw = normalize(uCam-p); float nl');
  s = s.replace('smoothstep(K.a-.03,K.a+.03,r.z)), smoothstep(-.06,.04,r.z));', '$& e = ptMirror(r,e);'); // window glass
  for (const [type, name] of [['vec3', 'p'], ['float', 'ao']]) s = asked(s, `vec3 mirror(vec3 r, ${type} ${name})`, name); // shops, stops and cars
  s = s.replace('ptN = n; vec3 vw', 'if (rough < .3) ptMirror(reflect(-normalize(uCam-p),n),vec3(0.)); ptN = n; vec3 vw').replace(/vec3 env = (mix\(uGroundCol\*1\.5[^;]*);/, 'vec3 env = $1; if (rough < .3) env = ptMirror(r,env);');
  s = s.replace('vec3 v = normalize(uCam-p); float nl = dot(n,uSunDir), w =', 'ptN = n; vec3 v = normalize(uCam-p); float nl = dot(n,uSunDir), w =').replace('(irradiance(normalize(n+vec3(0,0,.25)))*ao+uGroundCol*.3*ao)*dim', '1.2*(uPtMode == 0 ? vec3(0.) : texelFetch(uPtE, ivec2(gl_FragCoord.xy), 0).rgb)').replace('dim = mix(1., mix(1.-.25*uGiK, 1., leafLit), 1.-uPast);', 'dim = 1.;'); // leaves: the rays find the house that hides the sky themselves
  s = rebody(s, 'vec3 wetRay(vec3 r, float s, vec3 old)', 'float a = 6.2832*hash2(gl_FragCoord.xy), q = .7*s*sqrt(-log(max(fract(hash2(gl_FragCoord.xy)*977.),1e-4))); vec3 N = normalize(vec3(cos(a)*q,sin(a)*q,1.)), k = reflect(vec3(r.xy,-r.z),N); return ptMirror(normalize(vec3(k.xy,abs(k.z)+.004)),old);'); // wet streets: every pass sees another stone of the asphalt
  // shade that the app paints on by rule is found by the rays themselves
  s = s.replace(/aoK = nk\.x[^;]*;/, 'aoK = 1.;').replace(/aoK = t > 5[^;]*;/, 'aoK = 1.;').replace('*ao*(.25+.75*open); }', '*(ptRay.w > .5 ? 1. : ao*(.25+.75*open)); }');
  // what the map thins out by a fixed pattern of dots (far railings, fences, leaves that end) gets another pattern each pass, so that the mean is even
  s = s.replace(/\b(hash2|ign)\(gl_FragCoord\.xy\)/g, '$1(gl_FragCoord.xy+uPtJ)').replace('dot(gl_FragCoord.xy, vec2(.06711056', 'dot(gl_FragCoord.xy+uPtJ, vec2(.06711056');
  const i = s.lastIndexOf('void main(){'); return `${s.slice(0, i)}void main_(){${s.slice(i + 12)}\nvoid main(){ main_(); if (uPtMode == 0) o = vec4(octE(normalize(ptN+1e-6)), ptRay.w > .5 ? octE(ptRay.xyz) : vec2(4.)); }`;
}
/** mirror() keeps its guess and is asked for the traced picture first */
function asked(s, head, arg) { const a = s.indexOf(head); if (a < 0) return s; const old = s.slice(a).replace('mirror(', 'mirrorOld('), end = close(old); return `${s.slice(0, a)}${old.slice(0, end)} ${head}{ return ptMirror(r, mirrorOld(r,${arg})); }${old.slice(end)}`; }
const close = (s) => { let n = 0; for (let i = s.indexOf('{'); i < s.length; i++) { if (s[i] === '{') n++; else if (s[i] === '}' && !--n) return i + 1; } return s.length; };

/** No derivatives inside loops: every read names its level */
const flatReads = (s) => s.replace(/\btexture\(/g, 'tex0(');
const LIB = `#define TIER 1\n#define tex0(s,p) textureLod(s,p,0.)\n${flatReads(rebody(HEAD + LIGHT, SOFT, 'return pcf(m, s, 1.3);'))}`;

export const DEEP = 34;
/** One path for each pixel: from what the pixel shows, off up to three surfaces, to the sky, the sun and the lamps */
export const TRACE = `${LIB}${OCT}` + /* glsl */ `in vec2 vUv; layout(location=0) out vec4 oE; layout(location=1) out vec4 oR; uniform highp sampler2D uG, uD, uNodes, uShapes, uWalls, uWas; uniform sampler2D uCells, uMapG, uSeen; uniform mat4 uInv, uView; uniform int uPass, uBounces; uniform vec4 uLeaf; uniform vec3 uLeafC, uVeil;
uint rs; float rnd(){ rs = rs*747796405u+2891336453u; uint w = ((rs >> ((rs >> 28)+4u))^rs)*277803737u; return float((w >> 22)^w)*2.3283064e-10; }
struct Hit { float t; vec3 n; int kind; float col, ref; };
const ivec2 W4 = ivec2(${WIDE}, ${Math.floor(WIDE / 3)});
vec2 slab(vec3 lo, vec3 hi, vec3 o, vec3 i){ vec3 a = (lo-o)*i, b = (hi-o)*i, s = min(a,b), e = max(a,b); return vec2(max(max(s.x,s.y),s.z), min(min(e.x,e.y),e.z)); }
/** Share of light a crown stops per metre: leaves, bare twigs, needles */
float dense(int k){ return k == 2 || k == 3 || k == 6 || k == 8 ? 1.1 : mix(uLeaf.x,uLeaf.y,uLeaf.z)*(k == 5 ? 1.7 : 1.); }
Hit meet(vec3 o, vec3 d, float far){
  Hit h; h.t = far; h.kind = -1; h.n = vec3(0.,0.,1.); h.col = h.ref = 0.; vec3 inv = 1./(d+vec3(equal(d,vec3(0.)))*1e-9); int stack[${DEEP}]; int top = 0, at = 0;
  for (int guard = 0; guard < 700; guard++) {
    if (at >= 0) { ivec2 c = ivec2((at*4)%W4.x, (at*4)/W4.x); vec4 a = texelFetch(uNodes,c,0), b = texelFetch(uNodes,c+ivec2(1,0),0), e = texelFetch(uNodes,c+ivec2(2,0),0), f = texelFetch(uNodes,c+ivec2(3,0),0); vec2 p = slab(a.xyz,b.xyz,o,inv), q = slab(e.xyz,f.xyz,o,inv); bool P = p.x <= p.y && p.y > 0. && p.x < h.t, Q = q.x <= q.y && q.y > 0. && q.x < h.t; int l = int(a.w), r = int(e.w);
      if (P && Q) { bool s = p.x <= q.x; at = s ? l : r; if (top < ${DEEP}) stack[top++] = s ? r : l; continue; } if (P) { at = l; continue; } if (Q) { at = r; continue; } }
    else { int v = -at-1, m = v&7, s = v >> 3;
      for (int i = 0; i < m; i++) { int j = s+i; ivec2 c = ivec2((j%W4.y)*3, j/W4.y); vec4 A = texelFetch(uShapes,c,0), B = texelFetch(uShapes,c+ivec2(1,0),0), C = texelFetch(uShapes,c+ivec2(2,0),0); int k = int(A.w);
        if (k < 4) { vec3 g = cross(B.xyz,C.xyz); float den = dot(d,g); if (k != 1 && den >= 0.) continue; if (abs(den) < 1e-9) continue; vec3 w = o-A.xyz; float t = -dot(w,g)/den; if (t <= 0. || t >= h.t) continue; vec3 q = cross(d,w); float x = dot(C.xyz,q)/den, y = -dot(B.xyz,q)/den; if (x < 0. || y < 0. || x+y > 1.) continue; h.t = t; h.n = den > 0. ? -g : g; h.kind = k; h.col = B.w; h.ref = C.w; }
        else if (k == 4) { vec3 w = o-A.xyz; vec3 lo = vec3(w.x*C.x+w.y*C.y, w.y*C.x-w.x*C.y, w.z), ld = vec3(d.x*C.x+d.y*C.y, d.y*C.x-d.x*C.y, d.z), li = 1./(ld+vec3(equal(ld,vec3(0.)))*1e-9); vec2 t = slab(-B.xyz,B.xyz,lo,li); if (t.x > t.y || t.x <= 0. || t.x >= h.t) continue; vec3 z = (-sign(ld)*B.xyz-lo)*li; vec3 n = z.x >= z.y && z.x >= z.z ? vec3(-sign(ld.x),0.,0.) : z.y >= z.z ? vec3(0.,-sign(ld.y),0.) : vec3(0.,0.,-sign(ld.z)); h.t = t.x; h.n = vec3(n.x*C.x-n.y*C.y, n.x*C.y+n.y*C.x, n.z); h.kind = 4; h.col = B.w; }
        else { vec3 sc = vec3(1./B.x,1./B.x,1./B.y), w = (o-A.xyz)*sc, e = d*sc; float a = dot(e,e), b = dot(w,e), q = b*b-a*(dot(w,w)-1.); if (q <= 0.) continue; q = sqrt(q); float t0 = max((-b-q)/a,0.), t1 = (-b+q)/a; if (t1 <= 0. || t0 >= h.t) continue; float t = t0-log(max(1.-rnd(),1e-6))/dense(int(C.w)); if (t >= t1 || t >= h.t || t <= 0.) continue; h.t = t; h.n = -d; h.kind = 5; h.col = B.w; h.ref = C.w; } } }
    if (top == 0) break; at = stack[--top]; }
  if (h.kind >= 0) h.n = normalize(h.n); return h; }
vec3 unpack3(float c){ return srgb(vec3(floor(c/65536.), mod(floor(c/256.),256.), mod(c,256.))/255.); }
/** Colour and own light of what a ray has met */
vec3 skin(Hit h, vec3 p, out vec3 em, out float glassy){ em = vec3(0.); glassy = 0.; vec3 a;
  if (h.kind == 3) { vec2 q = (p.xy-uBoard.xy)/uBoard.zw; vec4 g = textureLod(uMapG,q,1.); a = lawn(srgb(g.rgb),smoothstep(.72,.95,g.a)); }
  else if (h.kind == 5) { int k = int(h.ref); vec3 q = p*.06; float v = noise(q.xy+q.z*.7).r*.6+noise((q.xz+q.y*.6)*3.1).g*.4; return (k == 2 || k == 3 || k == 6 || k == 8 ? vec3(.056,.080,.045) : mix(vec3(.13,.11,.09), uLeafC, uLeaf.z))*(.35+1.3*v); }
  else a = unpack3(h.col);
  if (h.kind == 2) { int i = int(h.ref)*3; ivec2 c = ivec2(i%W4.x, i/W4.x); vec4 A = texelFetch(uWalls,c,0), B = texelFetch(uWalls,ivec2((i+1)%W4.x,(i+1)/W4.x),0), C = texelFetch(uWalls,ivec2((i+2)%W4.x,(i+2)/W4.x),0); float u = dot(p.xy-A.xy,A.zw), y = p.z-C.x, bw = B.x/B.y, bk = clamp(floor(u/bw),0.,B.y-1.), fl = floor(y/C.y); if (y < 0.) return a*.7; if (fl >= C.z) return a;
    vec4 cell = texelFetch(uCells, ivec2(int(B.z+bk), int(B.w+fl)), 0); int t = int(cell.r*255.+.5)&31; vec2 q = vec2((u/bw-bk-.5)*bw, y-fl*C.y); vec4 r = t == 1 || t == 2 || t == 13 || t == 19 ? vec4(-.7,.86,.7,2.28) : t == 3 ? vec4(-1.1,.5,.9,2.28) : t == 5 || t == 11 || t == 16 ? vec4(-bw*.5+.2,1.,bw*.5-.2,C.y-.3) : t == 24 ? vec4(-bw*.5-.01,1.04,bw*.5+.01,C.y-.2) : t == 10 ? vec4(-bw*.5+.14,.35,bw*.5-.14,C.y-.4) : vec4(0.);
    if (t == 4 || t == 22) a *= y-fl*C.y > 1.05 ? .42 : 1.; else if (r.z > r.x && q.x > r.x && q.x < r.z && q.y > r.y && q.y < r.w) { a = vec3(.05); glassy = 1.; float lit = t == 10 ? step(.25,cell.b) : step(1.-uLit,cell.b); em = mix(vec3(1.,.66,.36),vec3(.86,.88,.90),step(.72,cell.a))*lit*uNight*(.10+.40*fract(cell.g*7.13+cell.b*3.7)); } }
  if (h.kind != 5) a = mix(a, vec3(.8,.83,.87), uSnow*.9*smoothstep(.35,.75,h.n.z)); return a*(1.-.2*uWet); }
/** The sky; veil: with the part of the sun's beam that thin haze spreads over it, which the picture of the sky leaves out (Sky.veil) */
vec3 skyIn_(vec3 d, float veil){ vec3 s = skyAt(d,1.); return mix(s, vec3(dot(s,vec3(.3,.5,.2))), .12)+uVeil*veil*(.85+.45*dot(uSunDir,d)); }
vec3 skyIn(vec3 d, float veil){ if (d.z < 0.) return mix(skyIn_(vec3(d.xy,.01),veil),uGroundCol,smoothstep(0.,-.12,d.z)); return skyIn_(d,veil); }
vec3 lit(vec3 p, vec3 n, int k){ float s = sunShadow(p+(k == 5 ? uSunDir*.8 : vec3(0.)),n); return uSunCol*(k == 5 ? .45 : max(dot(n,uSunDir),0.))*s+(uNight < .02 ? vec3(0.) : lampLight(p,n)); }
vec3 lobe(vec3 n, vec2 u){ float f = u.x*6.2831853, z = u.y*2.-1., r = sqrt(max(1.-z*z,0.)); vec3 v = n+vec3(cos(f)*r, sin(f)*r, z)*.999; return normalize(v); }
vec3 ball(vec2 u){ float f = u.x*6.2831853, z = u.y*2.-1., r = sqrt(max(1.-z*z,0.)); return vec3(cos(f)*r, sin(f)*r, z); }
vec3 place(vec2 uv, float z){ vec4 q = uInv*vec4(uv*2.-1., z*2.-1., 1.); return q.xyz/q.w; }
/** The first steps of a ray through the picture itself: small things, people, animals and cars that are not among the shapes still shade what they touch */
bool nearby(vec3 p, vec3 d, float len, out vec3 c){ float j = rnd(); vec2 size = vec2(textureSize(uD,0)); for (int i = 0; i < 9; i++) { float s = (float(i)+j)/9.; vec3 q = p+d*len*s*s; vec4 e = uView*vec4(q,1.); if (e.w <= 0.) return false; vec2 uv = e.xy/e.w*.5+.5; if (any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) return false; float z = texelFetch(uD, ivec2(uv*size), 0).r; if (z >= 1.) continue; float D = distance(uCam, place(uv,z)), Q = distance(uCam,q), g = Q-D; if (g > .012+.0025*Q && g < .10+len*.22) { c = min(textureLod(uSeen,uv,0.).rgb, vec3(12.)); return true; } } return false; }
vec4 walk(vec3 p, vec3 n, vec3 d, bool first, float len){ vec3 L = vec3(0.), T = vec3(1.); float open = 0.; vec3 c; if (first && len > 0. && nearby(p,d,len,c)) return vec4(c,0.);
  for (int b = 0; b < uBounces; b++) { Hit h = meet(p,d,b == 0 ? 900. : 350.); if (h.kind < 0) { L += T*(first || b > 0 ? skyIn(d,1.) : cloudy(skyIn(d,0.),d)); if (b == 0) open = 1.; break; } p += d*h.t; vec3 em; float gl; vec3 a = skin(h,p,em,gl); vec3 q = p+h.n*(h.kind == 5 ? 0. : .02); L += T*(a*lit(q,h.n,h.kind)+em); if (h.kind == 5) L += T*.022*irradiance(vec3(0.,0.,1.)); /* the sheen of leaves */ if (gl > .5) { vec3 r = reflect(d,h.n); float f = .05+.95*pow(1.-max(dot(-d,h.n),0.),5.); L += T*f*skyAt(vec3(r.xy,abs(r.z)+.02),1.)*.7; } T *= a; if (b == uBounces-1) { L += T*irradiance(h.n)*.35; break; } p = q; d = h.kind == 5 ? ball(vec2(rnd(),rnd())) : lobe(h.n,vec2(rnd(),rnd())); }
  return vec4(L,open); }
void main(){ ivec2 px = ivec2(gl_FragCoord.xy); float z = texelFetch(uD,px,0).r; vec4 g = texelFetch(uG,px,0); oE = vec4(0.); oR = vec4(0.); if (z >= 1. || g.x > 3.) return; rs = uint(px.x)*1973u+uint(px.y)*9277u+uint(uPass)*26699u; rnd(); rs ^= uint(px.y)*7919u; rnd(); vec3 p = place(vUv,z), n = octD(g.xy); float D = distance(uCam,p);
  uint k = rs; rs = uint(px.x)*1973u+uint(px.y)*9277u; rnd(); vec2 seed = vec2(rnd(),rnd()); rs = k; vec2 u = fract(seed+float(uPass)*vec2(.7548776662,.5698402910)); vec3 o = p+n*(.012+D*.0006), d = lobe(n,u); vec4 e = walk(o,n,d,true,clamp(D*.03,.35,2.2)); e.rgb = min(e.rgb,vec3(30.)); if (!(dot(e,e) < 1e9)) e = vec4(0.); oE = e;
  if (g.z < 3.) { vec3 r = octD(g.zw); if (dot(r,n) < 0.) r = reflect(r,n); vec4 m = walk(o,n,r,false,0.); m.rgb = min(m.rgb,vec3(30.)); if (!(dot(m,m) < 1e9)) m = vec4(0.); oR = vec4(m.rgb,1.); } }`;

export const FULL = QUAD, N = 'precision highp float; precision highp int; in vec2 vUv;';
/** Running mean of two pictures at once */
export const MEAN2 = `${N} layout(location=0) out vec4 a; layout(location=1) out vec4 b; uniform highp sampler2D uA, uB, uA0, uB0; uniform float uK; void main(){ ivec2 p = ivec2(gl_FragCoord.xy); a = mix(texelFetch(uA0,p,0),texelFetch(uA,p,0),uK); vec4 n = texelFetch(uB,p,0), w = texelFetch(uB0,p,0); /* only passes in which a ray was sent count; a: their number */ b = uK >= 1. ? n : n.a > .5 ? vec4(mix(w.rgb,n.rgb,1./(w.a+1.)),w.a+1.) : w; }`;
export const MEAN = `${N} out vec4 o; uniform highp sampler2D uA, uA0; uniform float uK; void main(){ ivec2 p = ivec2(gl_FragCoord.xy); vec4 n = texelFetch(uA,p,0); if (!(dot(n,n) < 1e12)) n = texelFetch(uA0,p,0); o = mix(texelFetch(uA0,p,0),vec4(min(n.rgb,vec3(200.)),0.),uK); }`;
/** Smooths the light, not the surfaces: looks only at neighbours that lie in the same plane and face the same way */
export const CALM = `${N}${OCT} layout(location=0) out vec4 o; uniform highp sampler2D uA, uG, uD; uniform mat4 uInv; uniform float uStep, uSharp; vec3 place(ivec2 p){ vec2 s = vec2(textureSize(uD,0)); vec4 q = uInv*vec4((vec2(p)+.5)/s*2.-1., texelFetch(uD,p,0).r*2.-1., 1.); return q.xyz/q.w; }
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), size = textureSize(uD,0); vec4 c = texelFetch(uA,p,0); float z = texelFetch(uD,p,0).r; if (z >= 1.) { o = c; return; } vec3 P = place(p), n = octD(texelFetch(uG,p,0).xy); vec3 px = place(p+ivec2(1,0))-P; float unit = max(min(length(px),length(place(p-ivec2(1,0))-P)),1e-4); vec4 s = c; float w = 1.; float l0 = dot(c.rgb,vec3(.3,.59,.11));
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { if (x == 0 && y == 0) continue; ivec2 q = p+ivec2(x,y)*int(uStep); if (any(lessThan(q,ivec2(0))) || any(greaterThanEqual(q,size)) || texelFetch(uD,q,0).r >= 1.) continue; vec3 m = octD(texelFetch(uG,q,0).xy), Q = place(q); vec4 t = texelFetch(uA,q,0); float k = (abs(x) == 2 ? .25 : abs(x) == 1 ? .66 : 1.)*(abs(y) == 2 ? .25 : abs(y) == 1 ? .66 : 1.); k *= pow(max(dot(n,m),0.),24.)*exp(-abs(dot(Q-P,n))/(unit*uStep*.5+.01))*exp(-abs(dot(t.rgb,vec3(.3,.59,.11))-l0)*uSharp/(l0+.02)); s += t*k; w += k; }
  o = s/w; }`;
/** The eye grows used to the traced light: how much darker or lighter it is than the ordinary picture on the whole (sky left out) */
export const EYE = `${N} out vec4 o; uniform highp sampler2D uA, uB, uD; void main(){ vec2 s = vec2(textureSize(uD,0)); float d = 0., w = 1.; for (int y = 0; y < 24; y++) for (int x = 0; x < 32; x++) { ivec2 p = ivec2((vec2(x,y)+.5)/vec2(32.,24.)*s); if (texelFetch(uD,p,0).r >= 1.) continue; const vec3 L = vec3(.3,.59,.11); d += clamp(log((dot(texelFetch(uB,p,0).rgb,L)+.002)/(dot(texelFetch(uA,p,0).rgb,L)+.002)),-2.,2.); w += 1.; } o = vec4(exp(clamp(d/w*.75,-.35,.8))); }`;
/** Lays the traced tile into the picture. uK: how much of it shows over what was there; uRamp: width of the soft seam on the left and below, where a finished tile already lies */
export const LAY = `${N} out vec4 o; uniform highp sampler2D uA, uX; uniform float uK; uniform vec2 uRamp; void main(){ vec2 s = vUv*vec2(textureSize(uA,0)); vec2 r = mix(vec2(1.), clamp(s/max(uRamp,1.),0.,1.), step(.5,uRamp)); o = vec4(texelFetch(uA,ivec2(s),0).rgb*texelFetch(uX,ivec2(0),0).r, uK*r.x*r.y); }`;
export const SPREAD = `${N} out vec4 o; uniform sampler2D uA; void main(){ o = vec4(textureLod(uA,vUv,0.).rgb,0.); }`;
