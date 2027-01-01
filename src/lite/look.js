// How the light map looks: an architect's model in white on a pale base. One sun, a soft shadow map made once, and the light that corners keep to themselves (ambient occlusion), also made once.

import { SLOTS } from '../world/lettering.js';

/** Display colours. The accent marks what is chosen */
export const TONE = { sky: '#e9e7e2', ground: '#efece6', base: '#d9d5cd', wall: '#f8f6f2', roof: '#f1eee9', pitch: '#e6e1d9', grey: '#d3cfc8', dark: '#a9aeb2', line: '#57524b', accent: '#d9573f', tree: '#dfe2d8', fir: '#cdd3c7', lay: { green: '#dfe3d3', wood: '#d6dccb', yard: '#e6e2da', pitch: '#cddac6', play: '#ecd9cb', way: '#f6f3ed', parking: '#d6d1ca', side: '#f7f5f0', road: '#a19c96', bus: '#ad9a93', cycle: '#bcb0a3', dirt: '#e2dacb', water: '#d4e1e6' } };
/** Towards the sun, from the right behind the one who looks at the opening view */
export const SUN = (() => { const a = (142 * Math.PI) / 180, e = (46 * Math.PI) / 180; return [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)]; })();

const FRAME = /* glsl */ `uniform mat4 uVP, uSVP; uniform vec3 uEye, uSun, uSky; uniform vec4 uBoard; uniform float uTexel, uFar; uniform sampler2DShadow uShadow; uniform sampler2D uAO;`;
const LIGHT = /* glsl */ `${FRAME}
float shade(vec3 p, vec3 n){ vec3 q = (uSVP*vec4(p+n*.9,1.)).xyz*.5+.5; if (any(greaterThan(abs(q-.5),vec3(.499)))) return 1.; float s = 0.; for (int i = 0; i < 5; i++) { vec2 o = i == 4 ? vec2(0.) : vec2(float(i&1)*2.-1., float(i>>1)*2.-1.)*.75; s += texture(uShadow, vec3(q.xy+o*uTexel, q.z-.0006)); } return s*.2; }
float corner(vec2 p){ return texture(uAO,(p-uBoard.xy)/uBoard.zw).r; }
/** ao: how much of the sky is seen */
vec3 lit(vec3 c, vec3 p, vec3 n, float ao){ float d = max(dot(n,uSun),0.), s = d > .0 ? shade(p,n) : 0.; vec3 amb = mix(vec3(.755,.76,.775), vec3(.79,.795,.805), n.z*.5+.5)*mix(.56,1.,ao); return c*(amb+vec3(.27,.255,.225)*min(d*1.35,1.)*s); }
vec3 air(vec3 c, vec3 p){ float d = length(p-uEye); return mix(c, uSky, smoothstep(uFar*.55,uFar*1.7,d)*.75); }`;

export const ground = [`${FRAME} in vec3 aP; in vec2 aN; out vec3 vP; out vec2 vN; void main(){ vP = aP*.1; vN = aN; gl_Position = uVP*vec4(vP,1.); }`,
  `${LIGHT} in vec3 vP; in vec2 vN; out vec4 o; uniform vec3 uCol; uniform float uWater, uHeatK, uHeatP, uContour; uniform vec4 uCut; uniform sampler2D uHeat;
vec3 ramp(float t, vec3 a, vec3 b, vec3 c, vec3 d){ t = clamp(t,0.,1.); return t < .33 ? mix(a,b,t*3.) : t < .66 ? mix(b,c,(t-.33)*3.) : mix(c,d,(t-.66)*2.95); }
void main(){ if (vP.x > uCut.x+.1 && (uCut.z-uCut.x)*(vP.y-uCut.y)-(uCut.w-uCut.y)*(vP.x-uCut.x) < 0.) discard; vec3 n = vec3(vN,sqrt(max(1.-dot(vN,vN),.01))); vec3 c = uCol; float a = corner(vP.xy);
  if (uWater > .5) { // water as a print has it: rows of dots
    vec2 g = mat2(.82,.57,-.57,.82)*vP.xy/5.5; float w = length(fwidth(g)), r = .17+.11*sin(vP.x*.012+vP.y*.02), d = length(fract(g)-.5); c = mix(c, vec3(.47,.63,.70), (1.-smoothstep(r-w*.8,r+w*.8,d))*(1.-smoothstep(.25,.7,w))*.75+smoothstep(.25,.7,w)*.1); a = mix(a,1.,.5); }
  if (uHeatK > 0.) { vec4 q = texture(uHeat,(vP.xy-uBoard.xy)/uBoard.zw); float h = q.r; // a map over the ground
    c = uHeatP > 1.5 ? c*(1.-q.a*uHeatK)+q.rgb*uHeatK : mix(c, uHeatP > .5 ? ramp(h,vec3(.80,.74,.66),vec3(.93,.90,.72),vec3(.62,.78,.52),vec3(.25,.54,.33)) : ramp(h,vec3(.35,.33,.52),vec3(.70,.43,.66),vec3(.95,.67,.55),vec3(1.,.93,.70)), uHeatK); }
  if (uContour > 0.) { float h = (vP.z+440.)/5., l = 1.-smoothstep(.5,1.6,abs(fract(h+.5)-.5)/max(fwidth(h),1e-4)); c *= 1.-l*.34; }
  o = vec4(air(lit(c,vP,n,a),vP),1.); }`, ['aP', 'aN']];

/** Buildings. uInfo, two cells each: colour and how much of it; foot, storey, kind of windows, how much of it has been built (0 to 1) */
const INFO = /* glsl */ `uniform sampler2D uInfo; vec4 info(int id, int k){ return texelFetch(uInfo, ivec2((id&127)*2+k, id>>7), 0); }`;
const RISE = /* glsl */ `float up(float z, vec4 b){ return b.w > .999 ? z : b.x-3.+(z-b.x+3.)*b.w; }`;
export const solid = [`${FRAME} ${INFO} ${RISE} uniform float uSel; in vec3 aP; in float aF; in vec3 aN; in vec2 aU; in float aI; out vec3 vP; flat out vec3 vN; out vec2 vU; flat out float vF, vSel; flat out vec4 vC, vB;
void main(){ int id = int(aI); vC = info(id,0); vB = info(id,1); vP = aP*.1; vP.z = up(vP.z,vB); vN = aN; vU = aU*.1; vF = aF; vSel = abs(aI-uSel) < .5 ? 1. : 0.; gl_Position = vB.w < .004 ? vec4(0.,0.,-2.,1.) : uVP*vec4(vP,1.); }`,
  `${LIGHT} in vec3 vP; flat in vec3 vN; in vec2 vU; flat in float vF, vSel; flat in vec4 vC, vB; out vec4 o; uniform vec3 uTone[7]; uniform vec3 uAcc;
float band(float x, float a, float b, float w){ return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x)); }
void main(){ int f = int(vF+.5); vec3 n = normalize(vN); if (dot(n,uEye-vP) < 0.) n = -n; vec3 c = uTone[f]; float tint = f == 6 ? .35 : f == 1 ? .8 : 1.; c = mix(c, vC.rgb, vC.a*tint);
  c = mix(c, f == 6 ? uAcc*.62 : f == 1 || f == 2 ? mix(uAcc,vec3(1),.12) : uAcc, vSel);
  float foot = corner(vP.xy+n.xy*2.5), a = n.z > .6 ? mix(corner(vP.xy),1.,.15) : mix(foot, 1., smoothstep(0.,22.,vP.z-vB.x)*.8+.12);
  if (f == 0 && vB.z > .5 && vU.y > 2.2) { // windows: drawn by rule, fading before they would flicker
    float h = vP.z-vB.x-.8, bays = max(1.,floor(vU.y/(vB.z > 3.5 ? 6.2 : vB.z > 1.5 ? 3.6 : 3.05)+.5)), x = vU.x/vU.y*bays, y = h/vB.y; vec2 q = vec2(fract(x),fract(y)), w = vec2(fwidth(x),fwidth(y)); float near = 1.-smoothstep(.16,.42,max(w.x,w.y));
    vec4 b = vB.z > 3.5 ? vec4(.06,.94,.42,.80) : vB.z > 2.5 ? vec4(.05,.95,.12,.86) : vB.z > 1.5 ? vec4(.30,.70,.34,.80) : vec4(.25,.75,.30,.80); float on = step(0.,h)*(vB.z > 1.5 && vB.z < 2.5 ? step(.18,fract(sin(floor(x)*12.9+floor(y)*78.2+vB.x)*437.5)) : 1.);
    float i = band(q.x,b.x,b.y,w.x*.6)*band(q.y,b.z,b.w,w.y*.6), fr = i-band(q.x,b.x+.035,b.y-.035,w.x*.6)*band(q.y,b.z+.04,b.w-.04,w.y*.6), area = (b.y-b.x)*(b.w-b.z); vec3 glass = mix(c*vec3(.80,.83,.86), c*.52, clamp(fr,0.,1.)*.8*(1.-smoothstep(.06,.16,max(w.x,w.y)))); c = mix(mix(c,c*.90,area*on), mix(c,glass,i*on), near); }
  o = vec4(air(lit(c,vP,n,a),vP),1.); }`, ['aP', 'aF', 'aN', 'aU', 'aI']];
export const edge = [`${FRAME} ${INFO} ${RISE} uniform float uSel, uNear; in vec4 aP; out float vA; flat out float vS; void main(){ int id = int(aP.w); vec4 b = info(id,1); vec3 p = aP.xyz*.1; p.z = up(p.z,b); vS = abs(aP.w-uSel) < .5 ? 1. : 0.; float d = length(p-uEye); vA = mix(.62,.16,smoothstep(uNear*.5,uNear*2.2,d)); gl_Position = b.w < .004 ? vec4(0.,0.,-2.,1.) : uVP*vec4(p,1.); }`,
  `in float vA; flat in float vS; out vec4 o; uniform vec3 uCol; void main(){ o = vec4(mix(uCol,vec3(.42,.12,.07),vS),vA); }`, ['aP']];
/** Boxes: balconies and roofs over entrances. aA: the corner of a cube and its face */
export const block = [`${FRAME} ${INFO} ${RISE} uniform float uSel; in vec3 aA; in vec3 aM; in vec3 iP; in vec4 iS; in float iI; out vec3 vP; flat out vec3 vN; out vec3 vQ; flat out vec3 vS; flat out float vSel; flat out vec4 vC, vB;
void main(){ int id = int(iI); vC = info(id,0); vB = info(id,1); float a = iS.z*.0245437, c = cos(a), s = sin(a); vec3 z = iS.xyw*.1, q = vec3(aA.x*z.x, -aA.y*z.y, aA.z*z.z); vQ = aA*z; vS = z; vP = iP*.1+vec3(q.x*c-q.y*s, q.x*s+q.y*c, q.z); vP.z = up(vP.z,vB); vec3 n = vec3(aM.x,-aM.y,aM.z); vN = vec3(n.x*c-n.y*s, n.x*s+n.y*c, n.z); vSel = abs(iI-uSel) < .5 ? 1. : 0.; gl_Position = vB.w < .97 ? vec4(0.,0.,-2.,1.) : uVP*vec4(vP,1.); }`,
  `${LIGHT} in vec3 vP; flat in vec3 vN; in vec3 vQ; flat in vec3 vS; flat in float vSel; flat in vec4 vC, vB; out vec4 o; uniform vec3 uTone[7]; uniform vec3 uAcc;
void main(){ vec3 n = normalize(vN), c = mix(mix(uTone[0],vC.rgb,vC.a), uAcc, vSel); float a = mix(corner(vP.xy+n.xy*2.), 1., smoothstep(0.,22.,vP.z-vB.x)*.8+.12); vec3 d = vec3(vS.x*.5-abs(vQ.x), vQ.y, min(vQ.z,vS.z-vQ.z)), w = fwidth(vQ)*1.1; vec3 l = (1.-smoothstep(vec3(0.),max(w,vec3(1e-4)),d))*step(abs(n.z),.5); float e = abs(vN.z) > .5 ? 0. : max(l.z,l.x*.8)*(1.-smoothstep(.1,.35,max(w.x,max(w.y,w.z)))); c *= abs(vN.y) > 2. ? 1. : .965; c = mix(c, c*.42, e*.75); o = vec4(air(lit(c,vP,n,a),vP),1.); }`, ['aA', 'aM', 'iP', 'iS', 'iI']];
export const tree = [`${FRAME} uniform float uUp; in vec3 aA; in vec3 aM; in vec3 iP; in vec2 iS; out vec3 vP, vN; out float vT; flat out float vR;
void main(){ vec3 b = iP*.1; float r = fract(sin(dot(iP.xy,vec2(12.99,78.23)))*437.58), a = r*6.283, c = cos(a), s = sin(a), g = clamp(uUp*1.7-r*.7,0.,1.); g = g*g*(3.-2.*g)*(1.+.25*sin(g*3.1416)); vec3 z = vec3(iS.y,iS.y,iS.x)*.25*g*vec3(1.,.92+.16*r,1.); vec3 q = aA*z; vN = vec3(aM.x*c-aM.y*s, aM.x*s+aM.y*c, aM.z); vP = b+vec3(q.x*c-q.y*s, q.x*s+q.y*c, q.z); vT = aA.z; vR = r; gl_Position = uVP*vec4(vP,1.); }`,
  `${LIGHT} in vec3 vP, vN; in float vT; flat in float vR; out vec4 o; uniform vec3 uCol; void main(){ vec3 n = normalize(vN); vec3 c = uCol*(.95+.09*vR)*mix(vec3(.80,.80,.79),vec3(1.02),smoothstep(.0,.8,vT)); o = vec4(air(lit(c,vP,normalize(n+vec3(0,0,.35)),mix(corner(vP.xy),1.,.4+.5*vT)),vP),1.); }`, ['aA', 'aM', 'iP', 'iS']];
/** Depth only, for the shadows and for the heights seen from above */
export const cast = { solid: [`${INFO} ${RISE} uniform mat4 uVP; in vec3 aP; in float aI; void main(){ vec4 b = info(int(aI),1); vec3 p = aP*.1; p.z = up(p.z,b); gl_Position = b.w < .004 ? vec4(0.,0.,-2.,1.) : uVP*vec4(p,1.); }`, `void main(){}`, ['aP', 'aF', 'aN', 'aU', 'aI']],
  tree: [`uniform mat4 uVP; in vec3 aA; in vec3 iP; in vec2 iS; void main(){ gl_Position = uVP*vec4(iP*.1+aA*vec3(iS.y,iS.y,iS.x)*.25,1.); }`, `void main(){}`, ['aA', 'aM', 'iP', 'iS']], flat: [`uniform mat4 uVP; in vec3 aP; void main(){ gl_Position = uVP*vec4(aP*.1,1.); }`, `void main(){}`, ['aP']] };
/** How much of the sky a spot sees, from the heights around it: twenty-eight directions, six distances */
export const occlude = [`const vec2 Q[3] = vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3)); out vec2 vU; void main(){ vec2 q = Q[gl_VertexID]; vU = q*.5+.5; gl_Position = vec4(q,0.,1.); }`,
  `in vec2 vU; out vec4 o; uniform sampler2D uTop; uniform vec2 uSize; uniform float uDeep; float h(vec2 u){ return (1.-texture(uTop,u).r)*uDeep; }
void main(){ float z = h(vU), s = 0.; for (int i = 0; i < 28; i++) { float a = float(i)*.2244, m = 0.; vec2 d = vec2(cos(a),sin(a)); float r = 2.2; for (int k = 0; k < 6; k++) { m = max(m,(h(vU+d*r/uSize)-z-.5)/r-.3); /* banks are no corners */ r *= 1.7; } s += m/sqrt(1.+m*m); } o = vec4(vec3(clamp(1.-s/28.*1.2,0.,1.)),1.); }`, []];
/** A strip along a line on the ground, as wide as asked for but never thinner than so many pixels: bus routes, borders, streets */
export const strip = [`${FRAME} uniform float uWide, uPx, uSide; uniform vec2 uView; in vec3 aP; in vec3 aD; out vec2 vS; void main(){ vec4 c = uVP*vec4(aP,1.); float wide = max(uWide, uPx*c.w*uView.y); vec3 p = aP+vec3(aD.xy*(wide*.5*sign(aD.z)+uSide), .5); vS = vec2(abs(aD.z)-1., sign(aD.z)); gl_Position = uVP*vec4(p,1.); gl_Position.z -= .0004*gl_Position.w; }`,
  `in vec2 vS; out vec4 o; uniform vec4 uCol; uniform vec2 uDash; void main(){ float a = uCol.a; if (uDash.x > 0.) a *= step(fract((vS.x-uDash.y)/uDash.x),.62); if (a < .02) discard; o = vec4(uCol.rgb,a); }`, ['aP', 'aD']];
/** Letters on the ground (src/world/lettering.js): dark with a light edge. iA: middle and half width of a letter in letter sizes, on water or not, its name. uL: letter size, how clear, air between the letters, how much longer they are drawn */
export const letter = [`${FRAME} in vec2 aP; in vec4 iA, iB; out vec2 vT; out float vA; flat out float vWet; uniform vec4 uS[${SLOTS}], uL[${SLOTS}]; uniform vec2 uBox; uniform sampler2D uWay;
vec4 way(vec4 S, float s){ float q = clamp(s, 0., S.y-1.001), i = floor(q); int k = int(S.x+i); return mix(texelFetch(uWay,ivec2(k&1023,k>>10),0), texelFetch(uWay,ivec2((k+1)&1023,(k+1)>>10),0), q-i); }
void main(){ int n = int(iA.w); vec4 S = uS[n], L = uL[n]; float turn = sign(S.w), st = abs(S.w), s = S.z+turn*iA.x*L.x*L.w*(1.+L.z)/st, y = (uBox.x+aP.y*uBox.y-.35)*L.x, x = (aP.x-.5)*2.*iA.y*L.x*L.w;
  vec4 p = way(S,s), a = way(S,s-.6), b = way(S,s+.6); vec2 t = normalize(b.xy-a.xy)*turn; vec3 q = vec3(p.xy+t*x+vec2(-t.y,t.x)*y, p.z+p.w*y*turn+(b.z-a.z)/(1.2*st)*x*turn); q.z += .3+length(uEye-q)*.0011;
  vA = L.y; vWet = iA.z; vT = iB.xy+aP*iB.zw; gl_Position = vA < .004 ? vec4(2.,2.,2.,1.) : uVP*vec4(q,1.); }`,
  `in vec2 vT; in float vA; flat in float vWet; out vec4 o; uniform sampler2D uInk; uniform float uK; void main(){ float d = texture(uInk,vT).r, w = clamp(fwidth(d)*.62,.012,.4), f = smoothstep(.47-w,.47+w,d), h = smoothstep(.02,.46,d); h *= h*.85; float a = f+h*(1.-f); if (a*vA < .008) discard; o = vec4(mix(vec3(.985,.98,.965), mix(vec3(.25,.235,.215),vec3(.20,.40,.52),vWet), f/max(a,1e-3)), a*vA*uK); }`, ['aP', 'iA', 'iB']];
/** Flat shapes over the ground or standing on it in one colour: coloured squares of a layer, planned buildings, buses */
export const plain = [`${FRAME} in vec3 aP; in vec3 aN; in vec4 aC; out vec3 vP; flat out vec3 vN; out vec4 vC; void main(){ vP = aP; vN = aN; vC = aC; gl_Position = uVP*vec4(aP,1.); gl_Position.z -= .0002*gl_Position.w; }`,
  `${LIGHT} in vec3 vP; flat in vec3 vN; in vec4 vC; out vec4 o; void main(){ vec3 n = normalize(vN); o = vec4(mix(vC.rgb,lit(vC.rgb,vP,n,1.),.85),vC.a); }`, ['aP', 'aN', 'aC']];
