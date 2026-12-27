// Materials of fences, goals, hoops, seats and floodlights. Nets are blended over what lies behind them by the share of a pixel that their wire covers,
// so a fence looks equally dense at every distance. On the far shape of a fence its posts and rails are drawn the same way.
import { S } from './form.js';

export const VEIL = new Set([S.link, S.net, S.cord, S.far, S.glass]);
const LINES = /* glsl */ `float ln(float d, float w){ float p = max(fwidth(d),1e-4); return clamp(min(w,(w+p)*.5-abs(d))/p,0.,1.); }`;
const DITHER = /* glsl */ `float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }`;
/** aN.w: height of the fence in units of 12.7 m; aI: number of the pitch, whose far shape is hidden while its near one stands */
export const VS = (far) => /* glsl */ `in vec3 position; in vec4 aN, aCol; in vec2 aUv; ${far ? 'in float aI; uniform vec4 uOn[32];' : ''} out vec3 vP, vN; out vec2 vU; flat out vec4 vC; flat out float vH; void main(){ vP = position; vN = aN.xyz; vU = aUv; vC = vec4(aCol.rgb/255.,aCol.a); vH = aN.w*12.7; gl_Position = uVP*vec4(vP,1.); ${far ? 'int i = int(aI+.5); if (uOn[i/4][i%4] > .5) gl_Position = vec4(2.,2.,2.,1.);' : ''} }`;
/** Share of a pixel that wire, posts and rails cover. slant: how much longer the way through the net is when seen along it */
const COVER = /* glsl */ `
float cells(vec2 u, float cell, float r, float mean, float slant){ vec2 q = u/cell, w = vec2(q.x+q.y,q.x-q.y)*.5; float px = max(length(fwidth(w)),1e-4), a = .5-abs(fract(w.x)-.5), b = .5-abs(fract(w.y)-.5), l = clamp((r+px*.5-min(a,b))/px,0.,1.)*min(1.,2.*r/px+.35); return mix(l, min(mean*slant,.72), smoothstep(.35,1.1,px)); }
float stripe(float d, float w){ float p = max(fwidth(d),1e-4); return clamp(min(w,(w+p)*.5-abs(d))/p,0.,1.); }
float slant(vec3 n, vec3 v){ float c = abs(dot(n,v)); return min(1./max(c,.12), 3.2); }
/** b: how much wider posts and rails look than on the flat sheet, as they are as deep as they are wide */
float fence(vec2 u, float H, float s, float l, vec2 b){ float d = (fract(u.x+.5)-.5)*l, a = stripe(d,.078*b.x), z = u.y; b *= .045; a = max(a, max(stripe(z-.24,b.y), max(stripe(z-H*.5,b.y), stripe(z-H+.03,b.y)))); return max(a, cells(vec2(u.x*l,z),.036,.030,.10,s)); }`;
const SOLID = /* glsl */ `if (m == ${S.seat}) { rough = .38; metal = 0.; alb *= .92+.16*noise(vP.xy*.7).g; }
  else if (m == ${S.row}) { vec2 q = vec2(fract(vU.x),0.); float w = fwidth(vU.x), gap = 1.-smoothstep(.08-w*.5,.08+w*.5,min(q.x,1.-q.x)); if (gap > .5 && ign(gl_FragCoord.xy) < gap) discard; bool blue = vC.r > .5 || mod(floor(vU.x)+floor(vU.y),2.) > .5; vec3 A = vec3(.11,.37,.71), B = vec3(.86,.35,.13); alb = srgb(blue ? A : B); if (vC.r < .5) alb = mix(alb, (srgb(A)+srgb(B))*.5, smoothstep(.4,1.2,w)); rough = .38; metal = 0.; }
  else if (m == ${S.board}) { vec2 q = vU, f = fwidth(q)+1e-4; float e = min(min(q.x,1.-q.x)*1.8,min(q.y,1.-q.y)*1.05), w = max(f.x*1.8,f.y*1.05); float line = 1.-smoothstep(.05-w*.5,.05+w*.5,e); vec2 b = abs((q-vec2(.5,.36))*vec2(1.8,1.05))-vec2(.295,.225); float s = max(b.x,b.y); line = max(line, 1.-smoothstep(.025-w*.5,.025+w*.5,abs(s))); alb = mix(vec3(.78,.81,.82), vec3(.52,.05,.035), step(.5,line)*step(abs(s),.2)); alb = mix(alb, vec3(.90), step(.5,line)*step(.2,abs(s))); rough = .25; metal = 0.; }
  else if (m == ${S.ring}) { rough = .4; } else if (m == ${S.white}) { rough = .42; metal = 0.; alb *= .94+.1*noise(vP.xy*.9+vP.z).g; }
  else if (m == ${S.stone}) { alb *= (.80+.40*noise(vec2(vP.x+vP.y,vP.z*2.)*.33).g)*(.88+.24*noise(vP.xy*2.7+vP.z).b); alb *= 1.-.25*smoothstep(.5,.8,noise(vec2((vP.x-vP.y)*.4,vP.z*.2)).r); rough = .92; metal = 0.; }
  else if (m == ${S.lamp}) { em = vec3(.92,1.,1.10)*smoothstep(.25,.6,uNight)*7.; alb = vec3(.75); rough = .2; metal = 0.; }
  else if (m == ${S.dark}) { rough = .55; }
  else if (m == ${S.turf}) { vec2 a = abs(vU); float l = max(ln(a.y-6.95,.05), ln(a.x,.05)*step(a.y,7.15)); alb *= .90+.12*noise(vP.xy*.31).g+.08*noise(vP.xy*3.1).b; alb = mix(alb, vec3(.80), l*.95); rough = .95; metal = 0.; }
  else if (m == ${S.cloth}) { rough = .5; metal = 0.; alb *= .93+.10*noise(vP.xy*.5).g; if (dot(vN,v) > 0.) em = alb*(.35*uSunCol*max(uSunDir.z,0.)+vec3(.9,1.,1.1)*smoothstep(.25,.6,uNight)*1.1); }`;
const NETS = /* glsl */ `float s = slant(n,v); if (m == ${S.glass}) { thin = .05+.75*pow(1.-abs(dot(n,v)),4.); rough = .1; metal = 0.; } else if (m == ${S.link}) { thin = cells(vU,.036,.030,.10,s); alb *= .75+.5*noise(vU*.9).g; rough = .6; } else if (m == ${S.far}) { float f = max(abs(dot(n,v)),.05); thin = fence(vU,vH,s,3.,1.+min(vec2(abs(v.y*n.x-v.x*n.y),abs(v.z))/f,3.)); alb *= .8; rough = .55; } else { thin = m == ${S.net} ? cells(vU,.062,.030,.11,s) : cells(vU,.05,.05,.2,s); rough = .9; metal = 0.; } if (thin < .004) discard; thin = min(thin,.99);`;
/** veil: the nets, else all that is solid */
export const FS = (veil) => /* glsl */ `${veil ? COVER : DITHER+LINES} in vec3 vP, vN; in vec2 vU; flat in vec4 vC; flat in float vH; out vec4 o;
void main(){ int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam), alb = srgb(vC.rgb), em = vec3(0.); if (dot(n,v) > 0.) n = -n; float rough = .5, metal = .12, thin = 1., dist = length(uCam-vP);
  ${veil ? NETS : SOLID}
  float sun = sunShadow(vP,n); alb *= 1.-.2*uWet*step(.99,thin); alb = snowy(alb, thin < 1. ? 0. : n.z, vP.xy, rough); vec3 c = shade(alb,n,vP,rough,metal,1.,sun)+em; if (thin < 1.) c += alb*uSunCol*sun*abs(dot(n,uSunDir))*.18;${veil ? ` if (m == ${S.glass}) { vec3 r = reflect(v,n); c = mix(c, skyAt(vec3(r.xy,abs(r.z)+.02),1.), .75); }` : ''} o = vec4(fog(c,vP),${veil ? 'thin' : 'soft_'}); }`;
/** For the shadow maps: a net lets most of the sun through */
export const DEPTH = /* glsl */ `precision highp float; ${DITHER} in vec2 vU; flat in vec4 vC; flat in float vH; out vec4 o; void main(){ int m = int(vC.a+.5); if (m == ${S.glass} && ign(gl_FragCoord.xy) > .06) discard; if (m == ${S.link} || m == ${S.net} || m == ${S.cord} || m == ${S.far}) { float a = m == ${S.far} ? max(step(abs((fract(vU.x+.5)-.5)*3.),.05), max(step(abs(vU.y-vH*.5),.035), step(vH-.07,vU.y))) : 0.; if (a < .5 && ign(gl_FragCoord.xy) > .17) discard; } o = vec4(1.); }`;
