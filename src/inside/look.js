// How a room behind glass is drawn, the panes in front of it, and the light its people stand in. One shader for all rooms and one for all panes, whatever the shop.
import { GLASS } from '../world/facadeGL.js';
import { S } from './kit.js';

export const MOST = 12; // shops that the panes can tell apart
/** Light of the lamps in the rooms, and daylight that comes in from the street. uLamp: lamplight on a surface right under it */
const DAY = /* glsl */ `uniform float uLamp; const vec3 WARM = vec3(1.,.93,.82);
vec3 sky_in(vec3 f){ return irradiance(normalize(vec3(f.xy,.45))); } vec3 street_in(vec3 f){ return uGroundCol*.75+irradiance(vec3(f.xy,0.))*.20; }`;

/** For people who stand in a room: which of the three nearest rooms a spot is in, and what light it gets there. n: normal; uRoomA: place and turn of the model, uRoomB: its sides, uRoomC: floor, ceiling, lamps, front */
export const INDOOR = DAY + /* glsl */ `uniform vec4 uRoomA[3], uRoomB[3], uRoomC[3];
bool indoor(vec3 p, vec3 n, float ao, out vec3 light){ light = vec3(0.); for (int i = 0; i < 3; i++) { vec4 C = uRoomC[i]; if (p.z < C.x-.1 || p.z > C.y) continue; vec2 d = p.xy-uRoomA[i].xy; float c = uRoomA[i].z, s = uRoomA[i].w; vec2 q = vec2(d.x*c+d.y*s, d.y*c-d.x*s); vec4 B = uRoomB[i]; if (q.x < B.x || q.y < B.y || q.x > B.z || q.y > B.w) continue;
    vec3 f = vec3(s,-c,0.); float in_ = q.y-B.y, h = C.y-C.x, z = p.z-C.x, a = atan(max(h-z,.1),in_+.3), b = atan(z,in_+.3), nf = dot(n,f), up = n.z; vec3 S = sky_in(f)*max(.5*(sin(a)*nf+(1.-cos(a))*up)+.02,.004), G = street_in(f)*max(.5*(sin(b)*nf-(1.-cos(b))*up)+.02,.004);
    light = S+G+(sky_in(f)*.05*exp(-in_*.16)+WARM*uLamp*C.z*(.42+.34*up+.10*smoothstep(-.2,.9,n.z)))*ao; return true; } return false; }`;

export const VS = /* glsl */ `in vec3 position; in vec4 aN, aCol, aLit, iA, iB, iE; in vec2 aUv; out vec3 vP, vN, vL; out vec2 vUv; out vec4 vI; flat out vec4 vC, vB, vE; void main(){ float c = cos(iA.w), s = sin(iA.w); vL = position; vP = iA.xyz+vec3(position.x*c-position.y*s, position.x*s+position.y*c, position.z); vN = vec3(aN.x*c-aN.y*s, aN.x*s+aN.y*c, aN.z); vUv = aUv; vI = aLit; vC = vec4(aCol.rgb/255.,aCol.a); vB = iB; vE = vec4(iE.xyz,iA.w); gl_Position = uVP*vec4(vP,1.); }`;
export const FS = DAY + /* glsl */ `in vec3 vP, vN, vL; in vec2 vUv; in vec4 vI; flat in vec4 vC, vB, vE; out vec4 o; uniform sampler2D uSheet; uniform float uSheetK;
/** What a shiny thing in the room mirrors. l: spot, r: ray, both in the axes of the room; f: the way the front looks on the board */
vec3 roomAt(vec3 l, vec3 r, vec3 f, vec3 S, vec3 G, vec3 mid, float blur){ vec3 k = 1./(abs(r)+1e-4); float tx = (r.x > 0. ? vB.z-l.x : l.x-vB.x)*k.x, ty = (r.y > 0. ? vB.w-l.y : l.y-vB.y)*k.y, tz = (r.z > 0. ? vE.y-l.z : l.z-vE.x)*k.z, t = max(min(min(tx,ty),tz),0.); vec3 h = l+r*t; if (t == ty && r.y < 0.) { float w = smoothstep(.02,.02+blur,vE.y-.35-h.z)*smoothstep(.0,.05+blur,h.z-vE.x), b = smoothstep(.03,.07+blur,abs(fract(h.x/1.7)-.5)*1.7); return mix(mid*.3, mix(G,S*1.25,smoothstep(-.03,.12+blur*.3,r.z)), w*b); }
  if (t == tz && r.z > 0.) { vec2 q = abs(fract((h.xy-vec2(0.,.73))/vec2(1.2,2.4))-.5); return mid*.8+WARM*uLamp*vE.z*2.2*(1.-smoothstep(.23,.29+blur*.5,q.x))*(1.-smoothstep(.115,.15+blur*.4,q.y)); } return mid*.55; }
void main(){ int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam), alb = srgb(vC.rgb), f = vec3(sin(vE.w),-cos(vE.w),0.); if (dot(n,v) > 0.) n = -n; float px = length(vP-uCam)*uPx, rough = .8, shine = 0.; vec2 q = vUv; vec3 lamp = WARM*uLamp*vE.z;
  if (m == ${S.lamp}) { o = vec4(fog(alb*(irradiance(vec3(0.,0.,1.))*.06+vec3(1.,.95,.86)*uLamp*vE.z*4.6),vP),1.); return; }
  if (m == ${S.shade}) { o = vec4(fog(alb*(lamp*3.2+irradiance(f)*.05),vP),1.); return; }
  if (m == ${S.screen}) { vec3 t = srgb(texture(uSheet,q*vec2(1.,uSheetK)).rgb); o = vec4(fog(t*(uLamp*vE.z*1.5+.01)+sky_in(f)*.01,vP),1.); return; }
  if (m == ${S.floor}) { vec2 g = q/.8, e = fwidth(g), j = abs(fract(g)-.5); float k = max(smoothstep(.5-.004-e.x,.5,j.x)*min(1.,.012/e.x),smoothstep(.5-.004-e.y,.5,j.y)*min(1.,.012/e.y)); alb *= (.97+.05*hash2(floor(g)))*(.92+.16*noise(q*.31).g)*(1.-.45*k); shine = .62; }
  else if (m == ${S.tile}) { vec2 g = q/vec2(.30,.10); g.x += .5*mod(floor(g.y),2.); vec2 e = fwidth(g), j = abs(fract(g)-.5); float far = smoothstep(.3,.8,max(e.x,e.y)), k = max(step(.485,j.x),step(.455,j.y)); alb *= mix((.92+.14*hash2(floor(g)))*(1.-.25*k),.93,far); shine = .35; }
  else if (m == ${S.damask}) { vec2 g = q/.30, c = floor(g), f = fract(g)-.5; float h = hash2(c), w = max(fwidth(g.x),fwidth(g.y)); f = h < .5 ? f : vec2(-f.y,f.x); vec2 a = abs(f); float r = length(f), t = atan(f.y,f.x), d = min(abs(r-.34-.07*cos(t*4.*(1.+step(.6,h)))),min(abs(r-.17-.05*cos(t*4.)),abs(max(a.x,a.y)-.47)*1.3)), p = mix(1.-smoothstep(.022,.045+w,d),.32,smoothstep(.15,.5,w)); alb *= mix(1.04,.72,p*(.55+.45*hash2(c+7.)))*(.93+.14*noise(q*.6).g); shine = .2; }
  else if (m == ${S.wood}) { float g = noise(vec2(q.x*.35,q.y*5.)+floor(q.y/.22)*.37).b; alb *= (.70+.55*g)*(.92+.16*noise(q*.4).g); shine = .18; }
  else if (m == ${S.slats}) { float p = q.y/.09, w = fwidth(p), s = abs(fract(p)-.5)*2.; alb *= mix(mix(.35,1.08,smoothstep(.0,.30+w,1.-s)),.84,smoothstep(.4,1.,w)); shine = .1; }
  else if (m == ${S.brick}) { vec2 g = q/vec2(.24,.075); g.x += .5*mod(floor(g.y),2.); vec2 e = fwidth(g), j = abs(fract(g)-.5); float far = smoothstep(.3,.8,max(e.x,e.y)); alb *= mix((.72+.5*hash2(floor(g)))*(1.-.45*max(step(.47,j.x),step(.42,j.y))),.84,far); }
  else if (m == ${S.ceiling}) { vec2 j = abs(fract(q/.6)-.5), e = fwidth(q/.6); alb *= 1.-.22*max(smoothstep(.49-e.x,.5,j.x)*min(1.,.03/e.x),smoothstep(.49-e.y,.5,j.y)*min(1.,.03/e.y)); }
  else if (m == ${S.steel}) { alb *= .86+.16*noise(vec2(q.x*.7,q.y*9.)).b; shine = 1.4; rough = .3; }
  else if (m == ${S.gloss}) { shine = .7; }
  else if (m == ${S.cream}) { alb *= .9+.18*noise(vL.xy*2.3+vL.z*3.).b; shine = .22; }
  else if (m == ${S.crust}) { float a = noise(vL.xy*3.1+vL.z).b; alb = mix(alb,alb*vec3(.62,.44,.30),smoothstep(.45,.8,a)*.8); }
  else if (m == ${S.picture}) { vec4 t = texture(uSheet,q*vec2(1.,uSheetK)); if (t.a < .5) discard; alb = srgb(t.rgb); }
  else if (m == ${S.leaf}) { alb *= .7+.6*noise(vL.xz*2.).b; }
  else alb *= .95+.1*noise(q*.37).g;
  vec3 S = sky_in(f), G = street_in(f), mid = S*.05+lamp*.42; float sun = uSunCol.g > 1e-4 ? sunShadow(vP,n) : 0.;
  vec3 e = S*vI.x+G*vI.y+mid*vI.z*mix(.75,1.15,n.z*-.5+.5)+lamp*vI.w*2.5+uSunCol*max(dot(n,uSunDir),0.)*sun; vec3 c = alb*e;
  if (shine > 0.) { float a = vE.w; vec3 r = reflect(v,normalize(n+(noise(q*.23).rgb-.5)*.012*rough)), l = vec3(r.x*cos(a)+r.y*sin(a), r.y*cos(a)-r.x*sin(a), r.z); float F = m == ${S.steel} ? .55 : (.04+.96*pow(1.-max(-dot(v,n),0.),5.))*min(shine,1.); vec3 w = roomAt(vL,l,f,S,G,mid,rough*.5); c = c*(1.-F)+w*F*mix(.4,1.,vI.z)*(m == ${S.steel} ? alb*1.3 : vec3(1.)); if (sun > 0.) c += uSunCol*sun*pow(max(dot(r,uSunDir),0.),90.)*F*1.5; }
  soft_ = .6; o = vec4(fog(c,vP),soft_); }`;

export const PANE_VS = /* glsl */ `in vec3 position; in vec4 aN, aS; in vec2 aUv; out vec3 vP, vN; out vec2 vUv; flat out vec4 vS; void main(){ vP = position; vN = aN.xyz; vUv = aUv; vS = aS; gl_Position = uVP*vec4(vP,1.); }`;
/** The other side of the street as the panes mirror it: trees on the pavement, long blocks behind them, the sky. Made up; the one place to change when a picture of the surroundings is there to be asked */
const STREET = /* glsl */ `vec3 street(vec3 r, vec3 p, vec3 n, float foot, float on){ vec3 T = vec3(-n.y,n.x,0.); float d = max(dot(r,n),.02), z0 = p.z-foot; vec3 sky = skyAt(vec3(r.xy,abs(r.z)+.02),1.), side = irradiance(vec3(n.xy,.15)); vec3 c = seen(vec3(r.xy,abs(r.z)+.02),1.);
  { float t = 74./d, u = dot(p,T)+dot(r,T)*t, z = z0+r.z*t, b = floor(u/34.), k = hash1(b*1.7+3.1), x = fract(u/34.)*34., top = k < .3 ? 27. : k < .75 ? 26.+4.*k : 50., w = max(fwidth(u),fwidth(z)), in_ = smoothstep(1.,1.+w,x)*(1.-smoothstep(30.-6.*k-w,30.-6.*k,x))*(1.-smoothstep(top-w,top,z)); vec2 g = vec2(x/3.1,z/2.9), q = fract(g); float far = smoothstep(.25,.8,max(fwidth(g.x),fwidth(g.y))), h = hash2(floor(g)+b*7.), win = mix(step(.24,q.x)*step(q.x,.78)*step(.30,q.y)*step(q.y,.80),.27,far), bal = step(.62,hash1(floor(g.x)+b*3.))*(1.-far);
    vec3 a = (k < .5 ? vec3(.50,.47,.41) : vec3(.47,.44,.40))*(.88+.2*noise(vec2(u,z)*.02).g); a = mix(a, a*(q.y < .38 ? 1.15 : .45), bal*.8); vec3 w_ = a*(side*.42+uSunCol*max(dot(-n,uSunDir),0.)*.30); w_ = mix(w_, side*.10+mix(vec3(1.,.66,.36),vec3(.95,.93,.85),step(.9,h))*on*step(.62,h)*(.05+.20*fract(h*31.))/max(uExpo,.4), win*(1.-bal*.6)); c = mix(c, w_, in_); }
  { float t = 27./d, u = dot(p,T)+dot(r,T)*t, z = z0+r.z*t, b = floor(u/7.5), k = hash1(b*2.3+1.7), x = fract(u/7.5)*2.-1.; vec4 N = noise(vec2(u,z)*.045+k); float R = .82+.35*N.g, top = 6.2+4.5*k, lo = 1.9+.7*k, y = (z-(top+lo)*.5)/((top-lo)*.5), e = x*x+y*y, leaf = noise(vec2(u,z)*.21).b, ever = step(.55,k), full = mix(mix(.34,.92,uSummer),.95,ever); float in_ = (1.-smoothstep(R*.72,R,e+.55*(leaf-.5)))*full*step(.12,k); in_ = max(in_, (1.-smoothstep(.02,.03,abs(x)))*step(z,lo+1.)*step(.12,k));
    vec3 a = mix(mix(vec3(.13,.10,.075),vec3(.075,.105,.035),uSummer),vec3(.035,.06,.03),ever)*(.55+1.1*leaf); c = mix(c, a*(side*.9+uSunCol*max(dot(-n,uSunDir),0.)*.35), in_); }
  float t = max(z0,.2)/max(-r.z,1e-3), dn = t*d; vec3 g = mix(uGroundCol*1.35, uGroundCol*.62, smoothstep(9.,10.,dn)*(1.-smoothstep(23.,24.,dn))); return mix(c, g, step(r.z,0.)*step(dn,27.)); }`;
export const PANE_FS = GLASS + STREET + /* glsl */ `in vec3 vP, vN; in vec2 vUv; flat in vec4 vS; out vec4 o; uniform float uClear[${MOST}], uShopLit[${MOST}], uLamp;
void main(){ vec3 n = normalize(vN), v = normalize(vP-uCam); int shop = int(vS.x+.5); float clear = shop < ${MOST} ? uClear[shop] : 1.;
  if (shop >= ${MOST}) { if (dot(n,v) > 0.) n = -n; float F = .05+.95*pow(1.-max(-dot(v,n),0.),5.); vec3 r = reflect(v,n); vec3 c = (irradiance(vec3(r.xy,.3))*.06+vec3(1.,.9,.75)*uLamp*(.30+1.4*smoothstep(.55,.8,r.z)))*F; o = vec4(c,F*.8+.015); return; } // a glass case in the room
  if (dot(n,v) > 0.) { o = vec4(vec3(0.),.10); return; } // seen from within, through another pane
  vec2 s = vS.yz, q = vUv, c_ = vec2(floor(q.x/s.x),0.); float id = hash2(c_+vS.w*3.7), id2 = hash2(c_+vS.w*5.1+9.), on = smoothstep(.1,.4,uNight); vec3 T = vec3(-n.y,n.x,0.); vec2 w = vec2(sin(q.x*1.9+id*9.+q.y*.7)+.6*sin(q.y*2.3+id2*7.),sin(q.y*1.7+id*5.)+.7*sin(q.x*2.6+q.y+id2*8.))*.0016; vec3 m = normalize(n+T*((id-.5)*.012+w.x)+vec3(0.,0.,(id2-.5)*.010+w.y));
  vec3 r = reflect(v,m); float cs = max(-dot(v,m),0.), F = .045+.955*pow(1.-cs,5.); F = 2.*F/(1.+F); // both faces of the pane
  float sun = sunShadow(vP,n); vec3 e = street(r,vP,n,vP.z-q.y-vS.w,on), c = e*F+glint(reflect(v,normalize(n+T*((id-.5)*.03+(fract(q.x/s.x)-.5)*.03)+vec3(0.,0.,(id2-.5)*.02))),sun)*.6; if (uWet > .01) { float b = noise(q*vec2(2.1,1.3)+vec2(0.,uTime*.004)).a; c += e*uWet*.05*smoothstep(.10,.02,b); }
  float a = clamp(F+.09,0.,1.); if (clear < .999) { vec3 dv = vec3(dot(v,T), max(-dot(v,n),.05), v.z), g = room(vec2((fract(q.x/s.x)-.5)*s.x,q.y-s.y*.5),s,dv,vec3(id,id2,.4),uLamp*2.2*uShopLit[shop],1.,length(vP-uCam)); c += g*vec3(1.,.93,.80)*(1.-F)*1.65*(1.-clear); a = mix(1.,a,clear); }
  o = vec4(fog(c,vP),a); }`;
export const DEPTH = 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }';
