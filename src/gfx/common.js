// Shared uniforms, GLSL library and small helpers for every material in the 3D view.
// Units: metres, z up, board coordinates. Light is linear; exposure and tone mapping happen in post.js.
import * as THREE from 'three';
import { GRAIN_GLSL } from './grainGL.js';
import { tier } from './tier.js';
export { tier };

const v = (x) => ({ value: x }), v2 = () => v(new THREE.Vector2()), v3 = (a = 0, b = 0, c = 0) => v(new THREE.Vector3(a, b, c)), v4 = () => v(new THREE.Vector4()), m4 = () => v(new THREE.Matrix4());

/** One object, referenced by all materials, so a value is set once per frame */
export const U = {
  uVP: m4(), uCam: v3(), uTime: v(0), uBeat: v(0) /* the clock of the traffic lights: seconds as well, but faster while the day plays */, uPx: v(0.001),
  uSunDir: v3(0, 0, 1), uSunCol: v3(1, 1, 1), uSkyTex: v(null), uSH: v(Array.from({ length: 9 }, () => new THREE.Vector3())), uGroundCol: v3(0.2, 0.2, 0.18), uFog: v4(),
  uNight: v(0), uLit: v(0.4), uSnow: v(0), uWet: v(0), uSummer: v(0), uWind: v2(),
  uSh0: v(null), uSh1: v(null), uSh2: v(null), uShM: v(Float32Array.from({ length: 48 }, (_, i) => +!((i % 16) % 5))), /* three matrices as plain numbers, see FLAT */ uShT: v(new THREE.Vector3(0.1, 0.3, 1)),
  uNoise: v(null), uGrain: v(null), uAO: v(null), uHgt: v(null), uLampC: v3(1, 0.72, 0.42), uBoard: v4(), uSel: v(-1), uXray: v(-1) /* the block that a scheme stands in for (liftview.js) */, uSelCol: v3(0.2, 0.55, 1.25), uPast: v(0), uExpo: v(1),
  uGiA: v(null), uGiB: v(null), uGiG: v(null), uGiR: v(null), uGiK: v(0), uGiS: v4(), uLampT: v(null), uCloudS: v3(), uSeason: v4(), uGrey: v(0), uGleam: v(1),
  uNear: v([new THREE.Vector4(), new THREE.Vector4()]), uNearC: v([new THREE.Vector3(), new THREE.Vector3()]), uTab: v4(), uTabH: v3(), // lights in a garden: place and reach, colour; the table that throws a shadow under the first: middle and turn, half its sides and height
};
// Lists of vectors and matrices go to the graphics card as plain numbers. three.js sends every uniform again at every change of material, some hundred times a frame, and a list of vectors
// it first copies number by number; a list of numbers goes as it is. `U` keeps the vectors for those who write and read them, the materials are given FLAT, and flatten() carries one over to the other.
const FLAT = Object.fromEntries(['uSH', 'uNear', 'uNearC'].map((k) => [k, v(new Float32Array(U[k].value.length * (U[k].value[0].isVector4 ? 4 : 3)))]));
/** Brings the numbers that the materials hold up to date with the vectors in `U`; the engine calls it before every picture and when the light has changed */
export function flatten() { for (const k in FLAT) { const a = FLAT[k].value, l = U[k].value, n = a.length / l.length; for (let i = 0; i < l.length; i++) l[i].toArray(a, i * n); } }

/** How far a thing is drawn, in metres: on a phone only as far as it matters, elsewhere until it is about three pixels large, so that nothing is seen to vanish */
export const reach = (phone, far) => (tier.lean ? phone : far);
export const material = (vs, fs, uniforms = {}, o = {}) => new THREE.RawShaderMaterial({ defines: { TIER: tier.level }, glslVersion: THREE.GLSL3, vertexShader: HEAD + vs, fragmentShader: HEAD + LIGHT + fs, uniforms: { ...U, ...FLAT, ...uniforms }, ...o });
export const plain = (vs, fs, uniforms = {}, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms, ...o });

export const HEAD = /* glsl */ `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 uVP; uniform vec3 uCam; uniform float uTime, uBeat, uPx, uNight, uLit, uSnow, uWet, uSummer; uniform vec2 uWind;
const float PI = 3.14159265;
float hash1(float n){ return fract(sin(n*12.9898+4.1414)*43758.5453); }
float hash2(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash22(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q += dot(q, q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3 srgb(vec3 c){ return c*c*(c*.305306011+.682171111)+c*.012522878; }
`;

export const LIGHT = /* glsl */ `
#define GI0 2.
#define GI1 15.
/** Share of the light from all sides in the last surface shaded: only that part is darkened in corners (post.js) */
float soft_ = 1.;
/** 1 for what is looked at from close by: the edges of its shadows are then even, without grain */
float even_ = 0.; float grain(){ return even_ > .5 ? .6 : fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))*6.2832; }
/** Large-scale sky visibility is part of shade(); parts that pass it on multiply by one */
#define groundAO(p) 1.
uniform vec3 uSunDir, uSunCol, uSH[9], uGroundCol; uniform vec4 uFog, uBoard; uniform sampler2D uSkyTex, uAO, uHgt; uniform highp sampler2DArray uGrain; uniform vec3 uCloudS, uLampC; uniform sampler2D uGiA, uGiB, uGiG, uLampT; uniform vec4 uGiS; uniform float uGiK; uniform float uPast, uExpo; uniform sampler2DShadow uSh0, uSh1, uSh2; uniform mat4 uShM[3]; uniform vec3 uShT;
vec2 skyUV(vec3 d){ float t = asin(clamp(d.z,-1.,1.))/(PI*.5); return vec2(atan(d.y,d.x)/(2.*PI)+.5, .5+.5*sign(t)*sqrt(abs(t))); }
vec3 skyAt(vec3 d, float lod){ return textureLod(uSkyTex, skyUV(d), lod).rgb; }
/** Share of standing water in the last surface: it mirrors the clouds as they are drawn, which is much darker than the plain sky under them (uGrey: how closed they are) */
/** How much brighter lamps shine than they are drawn: 1, but more in the mirror of a wet street, as a lamp is far brighter than a picture can show and wet asphalt spreads it over metres */
uniform float uGrey, uGleam; float wet_ = 0.; vec3 irradiance(vec3 n);
vec3 cloudy(vec3 s, vec3 d){ return mix(s, irradiance(vec3(0.,0.,1.))*(.30+.12*d.z), uGrey*smoothstep(-.02,.15,d.z)); }
vec3 seen(vec3 d, float lod){ return cloudy(skyAt(d,lod), d); }
vec3 puddle(vec3 d, float lod){ vec3 s = skyAt(d,lod); return wet_ > 0. ? mix(s, cloudy(s,d), wet_) : s; }
/** Light under which a drawn-on colour (lines, layers, marks) looks equally strong by day and by night */
float flat_(){ return .66/uExpo; }
/** The sky over a town is never black at night: its own lamps light the air, more so under cloud. So roofs, walls and yards away from the lamps stay dark shapes instead of holes */
const vec3 CITY = vec3(.0058,.0047,.0037); vec3 town(vec3 n){ return CITY*uNight*(1.+1.4*uGrey)*(.7+.3*n.z); }
vec3 irradiance(vec3 n){ return max(uSH[0]*.282095+uSH[1]*.488603*n.y+uSH[2]*.488603*n.z+uSH[3]*.488603*n.x+uSH[4]*1.092548*n.x*n.y+uSH[5]*1.092548*n.y*n.z+uSH[6]*.315392*(3.*n.z*n.z-1.)+uSH[7]*1.092548*n.x*n.z+uSH[8]*.546274*(n.x*n.x-n.y*n.y), 0.)+town(n); }
/** Layer 0 of the grain (gfx/grain.js): tileable noise */
vec4 noise(vec2 p){ return texture(uGrain, vec3(p,0.)); }
${GRAIN_GLSL}/** The sun in window glass. r: the mirrored ray. Seen from the street it stands where a mirror would show it. To an eye above the houses upright glass hardly ever shows it, so there the ray is folded up at the horizon, its height counts less and the light is weaker: panes flash one after the other as the view turns */
vec3 glint(vec3 r, float sun){ if (sun < .01 || uSunCol.g < 1e-4) return vec3(0.); float up = 1.-smoothstep(-.10,.02,r.z), dz = abs(r.z)-uSunDir.z; vec2 a = r.xy-uSunDir.xy*(length(r.xy)/max(length(uSunDir.xy),.05)); float t = dot(a,a)+dz*dz*mix(1.,.03,up); return uSunCol*sun*(exp(-t*380.)*7.+exp(-t*70.)*.55+exp(-t*12.)*.07)*mix(1.,.7,up); }
float tap(sampler2DShadow m, vec3 s){ return texture(m, s); }
float pcf(sampler2DShadow m, vec3 s, float r){ vec2 d = 1./vec2(textureSize(m,0)); float a = grain(); vec2 u = vec2(cos(a), sin(a))*r*d, w = vec2(-u.y, u.x);
#if TIER > 1
  vec2 g = (u+w)*.42, h = (u-w)*.42; return (tap(m, s+vec3(u,0.))+tap(m, s-vec3(u,0.))+tap(m, s+vec3(w,0.))+tap(m, s-vec3(w,0.))+tap(m, s+vec3(g,0.))+tap(m, s-vec3(g,0.))+tap(m, s+vec3(h,0.))+tap(m, s-vec3(h,0.)))*.125;
#endif
  return (tap(m, s+vec3(u,0.))+tap(m, s-vec3(u,0.))+tap(m, s+vec3(w,0.))+tap(m, s-vec3(w,0.))+tap(m, s+vec3((u+w)*.35,0.)))*.2; }
/** The nearest map with edges that widen with the distance to what casts the shadow, as the sun is not a point */
float soft(sampler2DShadow m, vec3 s){
#if TIER > 1
  mat4 M = uShM[0]; float k = .5*length(vec3(M[0][2],M[1][2],M[2][2])), t = .9/uShT.x; vec2 d = 1./vec2(textureSize(m,0)); float a = grain(); vec2 u = vec2(cos(a), sin(a))*d, w = vec2(-u.y, u.x);
  float r1 = .22*t, r2 = .95*t, f1 = 2.*tap(m, s-vec3(u*r1,5.*k)), f2 = tap(m, s+vec3(w*r2,-20.*k))+tap(m, s-vec3(w*r2,20.*k)), r = max(mix(1.3, max(r1,1.3), clamp(2.-f1,0.,1.)), mix(1.3, max(r2,1.3), clamp(2.-f2,0.,1.)));
  if (r > 1.8) { float v = 0.; for (int i = 0; i < 16; i++) { float g = a+float(i)*2.399963, q = sqrt((float(i)+.5)/16.)*r*1.3; v += tap(m, s+vec3(cos(g)*d.x*q, sin(g)*d.y*q, 0.)); } return v/16.; }
#endif
  return pcf(m, s, TIER > 1 ? 1.3 : 1.6); }
/** Sun visibility from three nested shadow maps; outside them everything is lit */
float cloudShade(vec3 p){ if (uCloudS.x < .01) return 1.; vec2 c = (p.xy+uSunDir.xy/max(uSunDir.z,.12)*900.)*.00041+uCloudS.yz; vec4 t = noise(c); float n = t.r*.84+t.g*.16, k = mix(.84,.27,uCloudS.x); return 1.-.86*smoothstep(.1,.32,uCloudS.x)*smoothstep(k-.05,k+.13,n); }
float mapShadow(vec3 p, vec3 n);
float sunShadow(vec3 p, vec3 n){ if (uSunCol.g < 1e-4) return 0.; float s = mapShadow(p,n); return s > 0. ? s*cloudShade(p) : 0.; }
float mapShadow(vec3 p, vec3 n){
  float nl = 1.-abs(dot(n, uSunDir)); vec3 q = (uShM[0]*vec4(p+n*uShT.x*(1.+2.*nl),1.)).xyz*.5+.5; vec3 e = abs(q-.5);
  if (max(e.x,e.y) < .49 && e.z < .5) return soft(uSh0, q-vec3(0,0,.00006));
  q = (uShM[1]*vec4(p+n*uShT.y*(1.+2.*nl),1.)).xyz*.5+.5; e = abs(q-.5); if (max(e.x,e.y) < .49 && e.z < .5) return pcf(uSh1, q-vec3(0,0,.0001), 1.7);
  q = (uShM[2]*vec4(p+n*uShT.z*(1.+2.*nl),1.)).xyz*.5+.5; e = abs(q-.5); if (max(e.x,e.y) < .49 && e.z < .5) return pcf(uSh2, q-vec3(0,0,.0002), 1.5);
  return 1.; }
float skyAO(vec2 p){ vec2 q = (p-uBoard.xy)/uBoard.zw; vec2 e = abs(q-.5); return max(e.x,e.y) > .5 ? 1. : mix(texture(uAO, q).r, .88, uPast); }
/** Street lamps: L holds the sum of their light at a place, its direction and its warmth */
vec3 lampCol(vec4 L){ return .115*mix(vec3(1.0,.89,.72), vec3(1.25,.62,.22), clamp(L.a/max(L.r,1e-4),0.,1.)); }
vec3 lampOn(vec4 L, vec3 n, float h){ if (uNight < .02 || L.r < 1e-4) return vec3(0.); vec2 d = L.gb/L.r; float k = length(d), up = sqrt(max(1.-min(k*k,.98),.02)); vec3 D = vec3(d, up*clamp(1.-h/8.,-.4,1.)); float s = length(D); return lampCol(L)*L.r*smoothstep(11.,3.,h)*(s*max((dot(n,D/s)+.08)/1.08,0.)+(1.-s)*.4)*uNight; }
/** Bulbs and a fire in a garden, too small for the map of the street lamps. 0: bulbs, 1: fire */
uniform vec4 uNear[2], uTab; uniform vec3 uNearC[2], uTabH;
vec3 nearLight(vec3 p, vec3 n){ vec3 c = vec3(0.); for (int i = 0; i < 2; i++) { float R = uNear[i].w; vec3 d = uNear[i].xyz-p; float q = dot(d,d); if (q >= R*R) continue; float k = max((dot(n,d)/sqrt(q+1e-4)+.12)/1.12,0.), f = 1.-q/(R*R);
  if (i == 0 && p.z < uTabH.z-.004 && d.z > .05) { float t = (uTabH.z-p.z)/d.z; vec2 h = p.xy+d.xy*t-uTab.xy; h = abs(vec2(h.x*uTab.z+h.y*uTab.w, h.y*uTab.z-h.x*uTab.w)); float w = .015+.16*t; vec2 a = 1.-smoothstep(uTabH.xy-w, uTabH.xy+w, h); k *= 1.-.97*a.x*a.y; }
  if (i == 1 && R > 9. && d.z > .43) k *= smoothstep(.22,1.05,length(d.xy)); // the bowl's own shadow
  c += uNearC[i]*k*f*f/(q+.3); } return c; }
vec3 lampLight(vec3 p, vec3 n){ if (uNight < .02) return vec3(0.); vec2 q = (p.xy-uBoard.xy)/uBoard.zw, e = abs(q-.5); return max(e.x,e.y) > .5 ? vec3(0.) : lampOn(texture(uLampT,q), n, p.z-texture(uAO,q).b)+nearLight(p,n); }
/** Light from the surroundings on a surface: sky as far as it is seen from this side, sunlit walls, the ground in front. open: share of the sky */
vec3 around(vec3 p, vec3 n, float ao, out float open){ vec3 sky = irradiance(n); sky = mix(sky, vec3(dot(sky,vec3(.3,.5,.2))), .12); vec2 q = (p.xy+n.xy*uGiS.x*.55-uBoard.xy)/uBoard.zw, e = abs(q-.5); float dn = .5-.5*n.z; open = 1.; if (max(e.x,e.y) > .5) return sky*ao+uGroundCol*dn*(.35+.65*ao);
  vec4 G = texture(uAO,q); float h = max(p.z-G.b,0.), up = max(n.z,0.), y = clamp(q.y,.6/uGiS.y,1.-.6/uGiS.y)*.5, high = smoothstep(GI1,48.,h), s = 1., au = mix(G.r,1.,smoothstep(1.,7.,h)); vec3 c = vec3(0.); if (uNight >= .02) { vec4 L = texture(uLampT,q); c = lampOn(L,n,h)+nearLight(p,n)+lampCol(L)*L.r*uNight*(.10*dn*exp(-h*.05)); } // the last part: what the ground under the lamps throws back up the walls
  if (n.z > .93) { if (h < 40.) c += texture(uGiA,vec2(q.x,y)).rgb*(.10+.45*(1.-au))*(1.-high)*(1.-uPast)*ao; s = au; } // level surfaces need neither the sides nor the ground
  else { if (high < 1.) { float t = clamp((h-GI0)/(GI1-GI0),0.,1.); vec4 A = texture(uGiA,vec2(q.x,y+(t > .5 ? .5 : 0.))), B = texture(uGiB,vec2(q.x,y+(t > .5 ? .5 : 0.)));
      if (t > .02 && t < .98) { float o = t > .5 ? 0. : .5, k = t > .5 ? 1.-t : t; A = mix(A,texture(uGiA,vec2(q.x,y+o)),k); B = mix(B,texture(uGiB,vec2(q.x,y+o)),k); }
      s = mix(mix(clamp(A.a*(1.+1.57*dot(B.zw,n.xy)),0.,1.25),1.,high), au, up*up); c += A.rgb*(max(.3183*length(n.xy)+.5*dot(B.xy,n.xy),0.)+up*(.10+.45*(1.-au)))*(1.-high)*(1.-uPast)*ao; }
    c += mix(textureLod(uGiG, q+n.xy*h*.7/uBoard.zw, log2(1.+h*.9/uGiS.x)).rgb,uGroundCol,uPast)*dn*(.35+.65*ao); }
  s = mix(s, .9, uPast); open = min(s,1.); c += vec3(.026,.018,.010)*(uLit*uNight*(1.-open)*ao); /* lit windows: the more of the view the houses around fill, the more of their light arrives */ return c+sky*s*ao; }
float ggx(float nh, float a){ float a2 = a*a, d = nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
/** For a mirror at p that looks along r: what the walls around send towards it (rgb) and the sine of the height at which the sky begins above them, both from the grid of light between the buildings. So glass and paint show the real surroundings: sky over an open place, the houses opposite in a narrow yard */
vec4 skyline(vec3 r, vec3 p){ vec2 d = r.xy/max(length(r.xy),1e-3), q = (p.xy+d*uGiS.x*.55-uBoard.xy)/uBoard.zw, e = abs(q-.5); vec3 far = irradiance(vec3(d,.1))*.13; if (max(e.x,e.y) > .5 || uPast > .5) return vec4(far,.07);
  float h = max(p.z-texture(uAO,q).b,0.), y = clamp(q.y,.6/uGiS.y,1.-.6/uGiS.y)*.5+(h > .5*(GI0+GI1) ? .5 : 0.), high = smoothstep(GI1,48.,h); vec4 A = texture(uGiA,vec2(q.x,y)), B = texture(uGiB,vec2(q.x,y));
  float s = mix(clamp(A.a*(1.+1.57*dot(B.zw,d)),0.,1.), 1., high); vec3 w = A.rgb/(1.571*max(1.-A.a,.12))*clamp(1.+.8*dot(B.xy,d),.3,1.8); w = max(mix(w, vec3(dot(w,vec3(.3,.59,.11))), .4)*.8, irradiance(vec3(d,.35))*mix(vec3(.10,.095,.085),vec3(.075,.105,.045),uSummer)); /* a wall opposite is a quarter dark windows; where no wall stands, it is trees that hide the sky */ return vec4(mix(w,far,high), max(1.-pow(s,.75),.05)); }
/** The sky as a mirror at p sees it; below the roofs and trees around it, their light */
vec3 skyOver(vec3 r, vec3 p, float lod){ vec4 k = skyline(r,p); return mix(k.rgb, skyAt(vec3(r.xy,abs(r.z)+.02),lod), smoothstep(k.a-.03,k.a+.03,r.z)); }
vec3 envBRDF(vec3 f0, float r, float nv){ vec4 c = r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a = min(c.x*c.x, exp2(-9.28*nv))*c.x+c.y; vec2 k = vec2(-1.04,1.04)*a+c.zw; return f0*k.x+k.y; }
/** Outgoing light of a surface. ao: sky visibility, sun: sun visibility (0-1) */
vec3 shade(vec3 alb, vec3 n, vec3 p, float rough, float metal, float ao, float sun){
  vec3 vw = normalize(uCam-p); float nl = max(dot(n,uSunDir),0.), nv = max(dot(n,vw),.02); vec3 f0 = mix(vec3(.04), alb, metal), d = alb*(1.-metal);
  float open; vec3 amb = around(p,n,ao,open), key = uSunCol*nl*sun; vec3 e = key+amb; soft_ = dot(amb,vec3(.3,.59,.11))/max(dot(e,vec3(.3,.59,.11)),1e-6);
  vec3 h = normalize(vw+uSunDir); float a = max(rough*rough,.004), D = ggx(max(dot(n,h),0.),a), vis = .25/mix(nl*nv, 1., .5+.5*a); vec3 F = f0+(1.-f0)*pow(1.-max(dot(vw,h),0.),5.);
  vec3 r = reflect(-vw,n); vec3 env = mix(uGroundCol*1.5, rough > .74 ? irradiance(vec3(r.xy,abs(r.z))) : puddle(vec3(r.xy,abs(r.z)+.02), rough*6.), smoothstep(-.12,.1,r.z));
  return d*e+min(D*vis,40.)*F*uSunCol*nl*sun*PI*.32+env*envBRDF(f0,rough,nv)*ao*(.25+.75*open); }
/** Also the last guard of a colour: one pixel without a number, or as bright as no lamp is, would grow into a large white patch in blurred mirrors and in the glow */
vec3 fog(vec3 c, vec3 p){ c = dot(c,c) < 1e6 ? c : vec3(0.); vec3 d = p-uCam; float L = length(d); vec3 r = d/max(L,1e-3); float a = max(min(uCam.z,p.z)-uFog.w,0.)/900., b = max(max(uCam.z,p.z)-uFog.w,0.)/900., dens = uFog.x*(b-a < .002 ? exp(-a) : (exp(-a)-exp(-b))/(b-a)); float f = 1.-exp(-pow(L*dens,1.12)); if (f < .003) return c; vec3 s = skyAt(normalize(vec3(r.xy, max(r.z,.0)+.03)), 2.); s = mix(s, irradiance(vec3(0.,0.,1.))*.3, uGrey); /* under clouds the haze has the grey of the clouds as they are drawn, not the glow of the open sky behind them */ return mix(c, s*mix(vec3(1.), vec3(.93,.97,1.04), .5), f); }
/** Grass is no painted sheet but blades that shade each other: seen as a whole it sends back less than a single leaf, the paler the paint the more is taken off; dry straw stays nearly as bright as it is. g: how much of the ground is grass */
vec3 lawn(vec3 a, float g){ float l = dot(a,vec3(.3,.59,.11)), lush = smoothstep(-.03,.02,a.g-a.r); return a*mix(vec3(1.), vec3(1.,1.,.84)*mix(.82, mix(.84,.58,smoothstep(.05,.16,l)), lush), g); }
/** Patches of many sizes, 0 to 1, that do not show how the noise repeats: three turned sheets of it, none of which fits the other two */
float patchy(vec2 p){ return noise(p*.0057).r*.42+noise(mat2(.80,.60,-.60,.80)*p*.0231+.37).r*.34+noise(mat2(.39,-.92,.92,.39)*p*.0913+.71).g*.24; }
vec3 snowy(vec3 alb, float up, vec2 p, inout float rough){ if (uSnow <= 0.) return alb; float s = smoothstep(.35,.75, up+(patchy(p)-.5)*.8)*uSnow; rough = mix(rough,.75,s); return mix(alb, vec3(.86,.89,.93), s); }
`;

/** The street mirrored in glass: ground, a soft line of town, sky */
export const MIRROR = /* glsl */ `vec3 mirror(vec3 r, vec3 p){ vec4 k = skyline(r,p); float a = atan(r.y,r.x)*9.+p.x*.02, h = k.a+.03*step(.5,fract(sin(floor(a*2.))*43.7)); return mix(mix(uGroundCol*.6, k.rgb, smoothstep(-.03,.01,r.z)), skyAt(vec3(r.xy,abs(r.z)+.02),1.), smoothstep(h-.012,h+.012,r.z)); }`;

export const QUAD = /* glsl */ `precision highp float; in vec2 position; out vec2 vUv; void main(){ vUv = position*.5+.5; gl_Position = vec4(position,0.,1.); }`;
const tri = new THREE.BufferGeometry(); tri.boundingSphere = new THREE.Sphere(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2));
const quad = new THREE.Mesh(tri); quad.frustumCulled = false; const qscene = new THREE.Scene(); qscene.add(quad); const qcam = new THREE.Camera();
/** Runs a full-screen pass into `target` */
export function pass(renderer, mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qscene, qcam); }

/** Copies a picture to a target, all four channels as they are; x, y: where its corner goes */
let mCopy; export function copy(renderer, texture, target, x = 0, y = 0) { mCopy ??= plain(QUAD, `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform ivec2 uAt; void main(){ o = texelFetch(uTex,ivec2(gl_FragCoord.xy)-uAt,0); }`, { uTex: { value: null }, uAt: { value: new THREE.Vector2() } }, { depthTest: false, depthWrite: false, blending: THREE.NoBlending }); mCopy.uniforms.uTex.value = texture; mCopy.uniforms.uAt.value.set(x, y); pass(renderer, mCopy, target); }

/** Tileable noise: r soft clouds, g medium grain, b fine grain, a cells (cracks and patches) */
export function makeNoise(n = 256) {
  const d = new Uint8Array(n * n * 4), rnd = (s) => { let t = s | 0; return () => { t = (t + 0x6d2b79f5) | 0; let q = Math.imul(t ^ (t >>> 15), 1 | t); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; };
  const lattice = (c, r) => { const a = new Float32Array(c * c).map(() => r()); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, w = y - j, s = u * u * (3 - 2 * u), t = w * w * (3 - 2 * w), g = (p, q) => a[(((q % c) + c) % c) * c + (((p % c) + c) % c)]; return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t; }; };
  const fbm = (base, oct, seed) => { const L = Array.from({ length: oct }, (_, k) => [base << k, lattice(base << k, rnd(seed + k * 17))]); return (x, y) => { let s = 0, w = 0.5, t = 0; for (const [c, f] of L) { s += f((x / n) * c, (y / n) * c) * w; t += w; w *= 0.55; } return s / t; }; };
  const A = fbm(4, 5, 1), B = fbm(16, 4, 50), C = fbm(64, 2, 90), r = rnd(7), cells = Array.from({ length: 70 }, () => [r() * n, r() * n, r()]);
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) {
    let d1 = 1e9, d2 = 1e9; for (const [cx, cy] of cells) { let dx = Math.abs(x - cx), dy = Math.abs(y - cy); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); const q = dx * dx + dy * dy; if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; }
    d[k] = 255 * Math.min(Math.max((A(x, y) - 0.5) * 1.9 + 0.5, 0), 1); d[k + 1] = 255 * Math.min(Math.max((B(x, y) - 0.5) * 1.8 + 0.5, 0), 1); d[k + 2] = 255 * Math.min(Math.max((C(x, y) - 0.5) * 1.5 + 0.5, 0), 1); d[k + 3] = Math.min(255, (Math.sqrt(d2) - Math.sqrt(d1)) * 16);
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/** One buffer on the graphics card for each array: the copies of a model in the squares of the map share its vertices */
const made = new WeakMap(), BIG = 16384;
export function attribute(a, n, norm = false, inst = false) {
  if (a.isBufferAttribute) return a; const k = `${n}${!!norm}${!!inst}`, m = made.get(a) || made.set(a, {}).get(a); if (m[k]) return m[k]; const b = (m[k] = inst ? new THREE.InstancedBufferAttribute(a, n, !!norm) : new THREE.BufferAttribute(a, n, !!norm));
  if (!inst && a.byteLength >= BIG) b.onUpload(() => { if (b.usage === THREE.StaticDrawUsage) b.array = new a.constructor(0); }); /* what never changes need not be kept twice */ return b;
}
/** Where a picture lies: phones and tablets get it at half its size (pipeline/half.py) */
export const pic = (name) => `./data/${tier.lean ? 'half/' : ''}${name}.webp`;
/** Whole numbers for the graphics card, such as those of the bones a vertex hangs on */
export const ints = (a, n = 4) => Object.assign(attribute(a, n), { gpuType: THREE.IntType });
/** Lets go of the browser's own copy of a picture that never changes, once the graphics card has it */
export function once(t) { t.onUpdate = () => { const i = t.image; t.onUpdate = null; if (i?.close) i.close(); else if (i?.getContext) i.width = i.height = 0; else if (i?.data) i.data = null; }; return t; }

/** Geometry helper: named typed arrays (or attributes already made) to a BufferGeometry with an explicit bounding sphere */
export function geometry(attrs, index, sphere, instanced) {
  const g = instanced ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
  for (const [k, [a, n, norm, inst]] of Object.entries(attrs)) g.setAttribute(k, attribute(a, n, norm, inst));
  if (index) g.setIndex(attribute(index, 1)); if (instanced) g.instanceCount = instanced;
  g.boundingSphere = sphere ? new THREE.Sphere(new THREE.Vector3(...sphere.slice(0, 3)), sphere[3]) : new THREE.Sphere(new THREE.Vector3(), 1e6); return g;
}
