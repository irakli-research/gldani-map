// How the inside of a bus is drawn. Light comes in through the windows as from two long bright bands, the sun falls in patches through every pane, and by night two rows of
// lamps shine under the ceiling. Everything is placed relative to the eye, because a map of kilometres leaves too few digits for things half a metre away.
import { M } from './kit.js';
import { ROWS } from '../world/fleet.js';

const PLACE = /* glsl */ `uniform mat4 uNearVP, uPart[2]; uniform vec2 uJoint;
vec3 seat3(vec3 p, float k){ if (k < 1.5) return (uPart[int(k+.5)]*vec4(p,1.)).xyz; float t = p.x; return mix((uPart[0]*vec4(uJoint.x,p.yz,1.)).xyz, (uPart[1]*vec4(uJoint.y,p.yz,1.)).xyz, t); }`;
export const VS = /* glsl */ `${PLACE} in vec3 position, aN; in vec4 aU; out vec3 vE, vL, vN; out vec2 vU; flat out ivec2 vM; void main(){ float k = aU.w; vE = seat3(position,k); vN = aN; vU = aU.xy; vM = ivec2(int(aU.z+.5), k > 1.5 ? 0 : int(k+.5)); vL = k > 1.5 ? vec3(uJoint.x+.3-position.x*.6,position.yz) : position; gl_Position = uNearVP*vec4(vE,1.); }`;

/** Light inside. uSide: for each half and side what the street gives (rgb) and how much sun stands on it (a); uHoles: where the walls are open; uBox: half width, foot and head of the windows, ceiling; uSpan: rear and front end, floor, front glass */
const ROOM = /* glsl */ `uniform mat4 uPart[2]; uniform sampler2D uSide, uHoles; uniform vec4 uBox[2], uSpan[2]; uniform vec3 uGlow; uniform float uGain;
float row(int k, float s){ return (float(k)*2.+(s > 0. ? 0. : 1.)+.5)*.25; }
float along(float x, int k){ return (x-uSpan[k].x)/(uSpan[k].y-uSpan[k].x); }
/** Is the wall open there? soft: width of the edge in metres */
float hole(vec3 h, float s, int k, float w){ vec4 B = uBox[k]; vec2 o = texture(uHoles,vec2(along(h.x,k),row(k,s))).rg; float lo = mix(B.y,uSpan[k].z+.16,o.g), hi = B.z, bar = uSpan[k].z < .5 ? smoothstep(.02+w,.03+w*1.5,abs(h.z-2.)) : 1.; return smoothstep(.5-.45,.5+.45,o.r)*smoothstep(lo-w,lo+w,h.z)*smoothstep(hi+w,hi-w,h.z)*mix(bar,1.,o.g); }
/** Share of a surface's view that a long band from a to b takes, seen across the bus */
float band(vec2 p, vec3 n, vec2 a, vec2 b){ vec2 A = normalize(a-p), B = normalize(b-p); float l = length(n.yz), f = .32*(1.-l)*acos(clamp(dot(A,B),-1.,1.))*.5; if (l < .02) return f; vec2 m = n.yz/l; float ca = dot(m,A), cb = dot(m,B), sa = m.x*A.y-m.y*A.x, sb = m.x*B.y-m.y*B.x; if (ca < 0. && cb < 0.) return f; if (ca < 0.) sa = sign(sa); if (cb < 0.) sb = sign(sb); return f+.5*abs(sa-sb)*l; }
vec4 street(float x, float s, int k){ float u = along(x,k), d = 1.3/(uSpan[k].y-uSpan[k].x), r = row(k,s); return texture(uSide,vec2(u,r))*.5+(texture(uSide,vec2(u-d,r))+texture(uSide,vec2(u+d,r)))*.25; }
vec3 L_, R_, soft3; // light from the left and the right, and what bounces about in between
void open_(vec3 p, int k){ vec4 l = street(p.x,1.,k), r = street(p.x,-1.,k); L_ = l.rgb; R_ = r.rgb; soft3 = (L_+R_)*.105+uSunCol*(l.a+r.a)*.012*max(uSunDir.z,.2)+uGlow*.16; }
vec3 cabinLight(vec3 p, vec3 n, int k){ vec4 B = uBox[k]; float up = n.z*.5+.5; vec3 e = (L_*band(p.yz,n,vec2(B.x+.03,B.y),vec2(B.x+.03,B.z))+R_*band(p.yz,n,vec2(-B.x-.03,B.y),vec2(-B.x-.03,B.z)))*mix(.68,.92,up)+soft3*mix(vec3(1.04,1.,.95),vec3(1.),up); float front = uSpan[k].w > .5 ? smoothstep(4.5,.4,uSpan[k].y-p.x) : 0.; e += (L_+R_)*.5*front*max(n.x,0.)*.35;
  if (uGlow.g > 1e-5) { float z = B.w-.01; e += uGlow*(band(p.yz,n,vec2(.69,z),vec2(.81,z))+band(p.yz,n,vec2(-.69,z),vec2(-.81,z)))*9.; } return e; }
/** The sun on a spot inside: through which opening it would have to come, and whether it shines there outside */
float sunPatch(vec3 p, vec3 s, vec3 e, int k){ if (uSunCol.g < 1e-4 || s.z < .01) return 0.; float side = s.y > 0. ? 1. : -1., t = abs(s.y) > 1e-3 ? ((uBox[k].x+.03)*side-p.y)/s.y : 1e4; float o; vec3 h; if (t < 0.) t = 0.; h = p+s*t; if (uSpan[k].w > .5 && h.x > uSpan[k].y) { t = (uSpan[k].y-p.x)/max(s.x,1e-3); h = p+s*t; float w = .01+t*.005; o = smoothstep(uBox[k].x-.13+w,uBox[k].x-.13-w,abs(h.y))*smoothstep(1.-w,1.+w,h.z)*smoothstep(2.36+w,2.36-w,h.z); } else o = hole(h,side,k,.008+t*.005); return o < .01 ? 0. : o*sunShadow(e+uCam+mat3(uPart[k])*(s*(t+.1)),uSunDir); }
/** What a mirror inside would show */
vec3 inside(vec3 p, vec3 r, int k, float rough){ vec4 B = uBox[k]; float ty = abs(r.y) > 1e-3 ? (B.x*sign(r.y)-p.y)/r.y : 1e4, tz = abs(r.z) > 1e-3 ? ((r.z > 0. ? B.w : uSpan[k].z)-p.z)/r.z : 1e4; ty = max(ty,0.); tz = max(tz,0.); float w = .01+rough*.35; if (ty < tz) { vec3 h = p+r*ty, d = mat3(uPart[k])*r, o = r.y > 0. ? L_ : R_; float q = hole(h,r.y,k,w*(.3+ty)); vec3 s = mix(o*.42, skyAt(normalize(vec3(d.xy,abs(d.z)+.03)),2.+rough*3.), smoothstep(-.02,.22+rough*.3,d.z)); return mix(soft3*.75,s,q*.92); }
  vec3 h = p+r*tz; if (r.z < 0.) return soft3*.22; float l = smoothstep(.09+w,.05,abs(abs(h.y)-.75)); return soft3*.95+uGlow*l*5.; }
`;
const T = (r, g, b) => `vec3(${[r, g, b].map((v) => v.toFixed(3)).join(',')})`, is = (...m) => m.map((n) => `m == ${M[n]}`).join(' || ');
export const FS = /* glsl */ `in vec3 vE, vL, vN; in vec2 vU; flat in ivec2 vM; out vec4 o; ${ROOM} uniform sampler2D uSigns; uniform float uRow, uOld;
float speck(vec2 p, float s){ vec2 i = floor(p/s); float w = fwidth(p.x)+fwidth(p.y); return mix(hash2(i),.5,smoothstep(.3,1.1,w/s)); }
void main(){ int m = vM.x, k = vM.y; vec3 n = normalize(vN), v = normalize(vE), p = vL, alb = vec3(.3), em = vec3(0.); float rough = .5, metal = 0., ao = 1., fine = fwidth(vU.x)+fwidth(vU.y); mat3 R = mat3(uPart[k]); vec3 vl = transpose(R)*v; open_(p,k);
  if (m == ${M.wall}) { alb = ${T(0.57, 0.585, 0.59)}*(.97+.06*speck(p.xz+p.y,.004)); rough = .42; ao = .82+.18*smoothstep(uSpan[k].z,uSpan[k].z+.5,p.z); }
  else if (m == ${M.ceiling}) { alb = ${T(0.66, 0.665, 0.65)}; rough = .55; float s = abs(fract(p.x/1.65)-.5)*1.65; alb *= 1.-.35*smoothstep(.006+fine,.002,s); }
  else if (m == ${M.floor}) { vec2 q = p.xy; float a = speck(q,.0045), b = speck(q+7.3,.007); alb = ${T(0.115, 0.128, 0.142)}; alb = mix(alb,vec3(.32,.35,.38),step(.93,a)*.75); alb = mix(alb,vec3(.03),step(.94,b)*.7); alb *= .82+.36*noise(q*.31).r; rough = .34+.2*noise(q*.9).g; ao = mix(.55,1.,smoothstep(uBox[k].x,uBox[k].x-.55,abs(p.y))); }
  else if (m == ${M.box}) { float a = speck(vec2(p.x+p.y,p.z+p.y*.3),.0045); alb = mix(${T(0.095, 0.108, 0.125)},vec3(.34,.37,.40),step(.90,a)*.7); rough = .5; ao = .75; }
  else if (m == ${M.shell}) { alb = ${T(0.062, 0.068, 0.076)}; rough = .46; }
  else if (m == ${M.cloth}) { float u = vU.x, y = vU.y, id = floor(y/.074), a = (y-(id+.5)*.074)-sin(u*19.+id*2.1)*.013-sin(u*8.+id*3.7)*.010, w = .0042+.0026*sin(u*13.+id*1.3), f = fine*.5; alb = vec3(.0095,.0098,.0105); vec2 g = fract(vec2(u,y)/.0125)-.5; alb += vec3(.13,.14,.15)*mix(1.-smoothstep(.15,.25,length(g)),.13,smoothstep(.0035,.010,f)); float line = 1.-smoothstep(w-f*.4,w+f+.0004,abs(a)), thread = .72+.28*mix(sin((u+y)*2600.),0.,smoothstep(.0004,.0012,f)); vec3 c = mod(id,2.) < .5 ? vec3(.115,.52,.085) : mod(id,4.) < 2. ? vec3(.36,.40,.44) : vec3(.20,.23,.27); alb = mix(alb,c*thread,line*.95); rough = .95; alb += pow(1.-max(dot(n,-vl),0.),4.)*.018; }
  else if (m == ${M.steel}) { alb = vec3(.50,.52,.54); metal = .82; rough = .26; } else if (m == ${M.yellow}) { alb = ${T(0.78, 0.47, 0.012)}; rough = .32; }
  else if (m == ${M.black}) { alb = vec3(.013,.0135,.014); rough = .42; } else if (m == ${M.frame}) { alb = vec3(.042,.045,.049); rough = .5; } else if (m == ${M.inner}) { alb = vec3(.10,.105,.11); rough = .5; }
  else if (m == ${M.lamp}) { float s = smoothstep(.03,.05,abs(fract(p.x/1.65)-.5)*1.65-.02); alb = vec3(.72)*mix(.5,1.,s); em = uGlow*11.*s; rough = .4; }
  else if (m == ${M.red}) { alb = ${T(0.52, 0.018, 0.012)}; rough = .3; } else if (m == ${M.button}) { alb = ${T(0.6, 0.02, 0.012)}; rough = .3; em = vec3(.5,.02,.01)*flat_()*.4; }
  else if (m == ${M.fold}) { alb = vec3(.30,.31,.32)*(1.-.45*vU.x); ao = 1.-.6*vU.x; rough = .8; }
  else if (m == ${M.dash}) { alb = vec3(.022,.0225,.024)*(.9+.2*speck(p.xy+p.z,.003)); rough = .6; } else if (m == ${M.shield}) { alb = ${T(0.40, 0.415, 0.42)}; rough = .4; }
  else if (m == ${M.strap}) { alb = ${T(0.16, 0.19, 0.235)}; rough = .45; } else if (m == ${M.skin}) { alb = ${T(0.36, 0.20, 0.135)}; rough = .6; } else if (m == ${M.coat}) { alb = vec3(.022,.026,.036); rough = .92; }
  else if (m == ${M.screen}) { alb = vec3(.01); rough = .12; if (vU.x > 1.5) { vec2 q = (vec2(fract(vU.x),vU.y)-.5)*vec2(4.1,1.); q.x = abs(q.x)-.62; float r = length(q); em = vec3(.75,.85,1.)*flat_()*(smoothstep(.40+fine,.38,r)*smoothstep(.34,.36,r)*.5+smoothstep(.03,.0,abs(q.y-q.x*.4))*step(r,.3)*.7); }
    else { vec2 q = vU; float card = step(abs(q.x-.5),.30)*step(abs(q.y-.42),.14), ring = smoothstep(.02,.0,abs(length((q-vec2(.5,.80))*vec2(1.,1.8))-.12)); em = (vec3(.03,.10,.16)+vec3(.12,.85,.45)*card*.8+vec3(.8)*ring)*flat_()*.55; } }
  else if (m == ${M.sign}) { alb = vec3(.006); rough = .3; if (uRow >= 0.) { float half_ = fract(uRow)*2.; vec2 q = vec2((half_+clamp(vU.x,.0,.999))*.5,(floor(uRow)+1.-vU.y)/${ROWS.toFixed(1)}); float t = texture(uSigns,q).r; vec2 g = fract(vU*vec2(150.,26.))-.5; float led = mix(1.-smoothstep(.28,.5,length(g)),.62,smoothstep(.2,.8,fine*60.)); em = vec3(1.,.40,.03)*smoothstep(.32,.62,t)*led*flat_()*2.6; } }
  vec3 s = transpose(R)*uSunDir; float nl = dot(n,s), sun = nl > 0. ? sunPatch(p+n*.004,s,vE,k) : 0.; vec3 e = cabinLight(p,n,k)*ao, c = alb*(1.-metal)*(e*uGain+uSunCol*max(nl,0.)*sun*mix(1.,.72,step(1.2,uGain)));
  float nv = max(dot(n,-vl),.03); vec3 f0 = mix(vec3(.04),alb,metal), r = reflect(vl,n); vec3 F = envBRDF(f0,rough,nv); if (m != ${M.cloth} && m != ${M.coat} && m != ${M.fold}) c += inside(p,r,k,rough)*uGain*F*(m == ${M.floor} ? .8 : 1.); if (sun > 0.) { vec3 h = normalize(s-vl); float a = max(rough*rough,.02), D = ggx(max(dot(n,h),0.),a); c += uSunCol*sun*nl*min(D*.2,14.)*(f0+(1.-f0)*.02); }
  o = vec4(c+em, .85); }`;

/** Panes: nearly nothing but what they mirror; darker ones round the driver */
export const GLASS_FS = /* glsl */ `in vec3 vE, vL, vN; in vec2 vU; flat in ivec2 vM; out vec4 o; ${ROOM} uniform vec2 uRain;
void main(){ int m = vM.x, k = vM.y; vec3 n = normalize(vN), v = normalize(vE); vec3 vl = transpose(mat3(uPart[k]))*v, p = vL; if (dot(n,vl) > 0.) n = -n; open_(p,k); float nv = max(dot(n,-vl),0.), F = .04+.96*pow(1.-nv,5.); F = min(F*1.8,.75); float dark = m == ${M.inner} ? .55 : m == ${M.door} ? .10 : .07;
  vec3 c = inside(p+n*.05,reflect(vl,n),k,.05)*uGain*F; vec2 q = p.xz; float dust = (.35+.9*noise(q*.23).r)*(.5+.5*noise(q*2.1).g); vec3 s = transpose(mat3(uPart[k]))*uSunDir; c += (L_+R_)*.0035*dust*uGain; if (m != ${M.inner} && uSunCol.g > 1e-4 && dot(n,s) < 0. && s.z > .01) c += uSunCol*sunShadow(vE+uCam+uSunDir*.15,uSunDir)*.006*dust*(1.+6.*pow(max(dot(vl,s),0.),8.));
  if (uRain.x > .01 && m != ${M.inner}) { vec2 g = vec2(p.x+p.y,p.z); float w = fwidth(g.x)+fwidth(g.y); for (int i = 0; i < 2; i++) { float z = i == 0 ? .019 : .031, run = i == 0 ? 0. : uTime*.05+uRain.y*.012; vec2 h = vec2(g.x+(i == 0 ? 0. : (g.y+run)*uRain.y*.05),g.y+run)/z, id = floor(h); vec2 r = hash22(id+float(i)*17.); if (r.x > uRain.x*.55+.1) continue; vec2 d = fract(h)-.25-.5*hash22(id+3.1); float a = .10+.14*r.y, l = length(d*vec2(1.,.8)); float drop = smoothstep(a,a-.08-w/z,l); vec3 up = skyAt(normalize(vec3(v.xy,.35)),2.); c = mix(c, up*mix(.25,1.1,smoothstep(-a,a,-d.y)), drop*.5); dark = mix(dark,.5,drop*.7); } }
  o = vec4(c,1.-(1.-dark)*(1.-F)); }`;

/** What the street outside gives to each side of the bus, worked out once for a picture and kept in 16 by 4 pixels */
export const SIDE_FS = /* glsl */ `uniform mat4 uPart[2]; uniform vec4 uBox[2], uSpan[2]; out vec4 o; void main(){ ivec2 q = ivec2(gl_FragCoord.xy); int k = q.y/2; float s = q.y%2 == 0 ? 1. : -1., x = mix(uSpan[k].x,uSpan[k].y,(float(q.x)+.5)/16.); vec3 n = mat3(uPart[k])*vec3(0.,s,0.), p = uCam+(uPart[k]*vec4(x,s*(uBox[k].x+.7),1.8,1.)).xyz; float a; vec3 e = around(p,n,1.,a); float lit = sunShadow(p,uSunDir)*step(0.,dot(n,uSunDir)); o = vec4(max(e,0.),lit); if (!(dot(o,o) < 1e6)) o = vec4(0.); }`;
export const SIDE_VS = 'in vec2 position; void main(){ gl_Position = vec4(position,0.,1.); }';
