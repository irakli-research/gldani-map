// How the bicycle and the person on it are drawn. Both are placed relative to the eye, so that they stay still to a hair's breadth far from the middle of the map.
import { HEAD, MIRROR } from '../gfx/common.js';
import { LIT } from '../people/skin.js';
import { BONES } from '../people/rig.js';
import { PARTS, S, BB, REAR } from './form.js';

const f3 = (a) => `vec3(${a.map((v) => v.toFixed(4)).join()})`;
/** In the picture the eye is the origin; in the shadow map the world is */
const CLIP = (shadow) => (shadow ? 'vec4 clip(vec3 p){ return uVP*vec4(uCam+p,1.); }' : 'uniform mat4 uEyeP; vec4 clip(vec3 p){ return uEyeP*vec4(p,1.); }');

export const BIKE_VS = (shadow) => /* glsl */ `${CLIP(shadow)} in vec3 position; in vec4 aN, aCol; in vec2 aUv; in float aPart; uniform vec4 uP[${PARTS.length * 3}]; out vec3 vP, vN, vL; out vec2 vU; flat out vec4 vC; flat out int vK;
void main(){ int k = int(aPart+.5); mat4x3 M = transpose(mat3x4(uP[k*3],uP[k*3+1],uP[k*3+2])); vec3 p = M*vec4(position,1.); vP = uCam+p; vN = mat3(M)*aN.xyz; vL = position; vU = aUv; vC = aCol; vK = k; gl_Position = clip(p); }`;
/** Holes in the brake discs, gaps between teeth, and spokes that blur when they spin */
const CUT = /* glsl */ `uniform vec4 uGo; bool gone(int m, int k){
  if (m == ${S.disc}) { float a = vU.x*42., r = vU.y/.0078, i = floor(r); vec2 q = vec2((fract(a+i*.37)-.5)*.0102,(fract(r)-.5)*.0078); return vU.y < .0235 && length(q) < .0021; }
  if (m == ${S.teeth}) { vec3 c = vL-(k == ${PARTS.indexOf('crank')} ? ${f3(BB)} : ${f3(REAR)}); float r = length(c.yz), R = k == ${PARTS.indexOf('crank')} ? .0845 : .024+.0028*floor((.0508-vL.x)/.0034+.5), n = floor(6.2832*R/.0127), w = cos(atan(c.z,c.y)*n); if (r > R-.0062+.0056*smoothstep(-.35,.55,w)) return true; if (k == ${PARTS.indexOf('crank')}) return r > .066 && r < .073 && abs(sin(atan(c.z,c.y)*2.5+.75)) > .45; return false; }
  if (m == ${S.spoke} || (m == ${S.rear} && k > 1 && k < 4)) return hash2(gl_FragCoord.xy+fract(uTime*7.)*61.) < uGo.x*.8; return false; }`;
export const BIKE_DEPTH = HEAD + `in vec3 vL; in vec2 vU; flat in vec4 vC; flat in int vK; out vec4 o; ${CUT.replace('uniform vec4 uGo;', '').replace('< uGo.x*.8', '< 0.')} void main(){ if (gone(int(vC.a+.5),vK)) discard; o = vec4(1.); }`;
/** uGo: blur of the spokes, travelled way of the chain, lamp, wear of the light on the screen */
export const BIKE_FS = MIRROR + /* glsl */ `in vec3 vP, vN, vL; in vec2 vU; flat in vec4 vC; flat in int vK; out vec4 o; uniform sampler2D uScreen; uniform vec4 uHold[2]; ${CUT}
void main(){ int m = int(vC.a+.5); if (gone(m,vK)) discard; vec3 v = normalize(vP-uCam), n = normalize(vN+1e-5), alb = srgb(vC.rgb/255.), em = vec3(0.); float rough = .5, metal = 0., coat = 0., ao = 1., d = length(uCam-vP), px = d*uPx;
  if (m == ${S.paint}) { float f = noise(vL.xz*23.+vL.y*17.).b; alb *= .85+.35*f; metal = .35; rough = .42; coat = 1.; }
  else if (m == ${S.alu}) { float b = noise(vec2(vU.x*3.,vU.y*160.)).b, w = noise(vL.xy*9.+vL.z*7.).g; metal = 1.; rough = .27+.14*w; alb = alb*(.80+.10*b); }
  else if (m == ${S.steel}) { metal = 1.; rough = .30; } else if (m == ${S.black}) { metal = .55; rough = .36+.12*noise(vL.xy*31.+vL.z*19.).b; alb *= 1.15; }
  else if (m == ${S.leather} || m == ${S.grip}) { float g = noise(vL.xy*37.+vL.z*29.).b, p = noise(vL.xz*6.+vL.y*5.).g; alb *= (.62+.45*p)*(.78+.4*g)*vec3(.70,.62,.54); rough = .52+.16*g; coat = .10; if (m == ${S.grip}) { float s = vU.y/.0235+vU.x, e = abs(fract(s)-.5)*.0235, seam = .5*.0235-e, w = max(px,.0004); alb *= mix(1.,.34,smoothstep(.0011+w,.0002,seam)); n = normalize(n+vec3(sign(vL.x)*(fract(s) < .5 ? -1. : 1.)*.35,0.,0.)*smoothstep(.0035,.0008,seam)); float st = smoothstep(.0007+w,.0002,abs(seam-.0026))*step(.35,fract(vU.x*26.)); alb = mix(alb,vec3(.42,.30,.18),st*smoothstep(.0016,.0006,px)*.8); vec2 dot2 = vec2(fract(vU.x*17.+.5*floor(vU.y/.0052))-.5,fract(vU.y/.0052)-.5); alb *= 1.-.55*smoothstep(.0013,.0005,px)*smoothstep(.20,.12,length(dot2)); } }
  else if (m == ${S.tyre}) { float c = abs(vU.y-.0435), a = vU.x*2.168, s = sign(vU.y-.0435); alb = vec3(.013,.013,.014)*(.8+.5*noise(vec2(a*11.,vU.y*60.)).g); rough = .86; float t = fract((a+c*.62)/.0135), h = smoothstep(.10,.18,t)*smoothstep(.98,.90,t)*smoothstep(.0245,.0225,c)*smoothstep(.0012,.0026,c), k = 1.-clamp(px/.004+uGo.x*1.2,0.,1.); alb *= mix(.85,.42+.75*h,k); alb = mix(alb,vec3(.055,.050,.042)*(.6+.9*noise(vec2(a*3.,c*90.)).r),.30*smoothstep(.021,.0,c)); ao = mix(1.,.55+.45*h,k); alb = mix(alb,vec3(.40,.41,.41),smoothstep(.0008,0.,abs(c-.0325)-.0011)); }
  else if (m == ${S.brass}) { float w = noise(vL.xy*41.+vL.z*23.).g; metal = 1.; rough = .16+.20*w; alb = srgb(vC.rgb/255.)*vec3(1.06,.86,.62)*mix(vec3(1.),vec3(.72,.62,.50),smoothstep(.45,.8,w)*.6); }
  else if (m == ${S.plastic}) { rough = .55; alb *= .9; } else if (m == ${S.hose}) { rough = .42; coat = .12; } else if (m == ${S.disc}) { metal = 1.; rough = .24+.1*noise(vec2(vU.y*420.,.3)).b; }
  else if (m == ${S.teeth}) { metal = .8; rough = .4; } else if (m == ${S.spoke}) { metal = 1.; rough = .3; } else if (m == ${S.chain}) { float l = fract((vU.y+uGo.y)/.0127), k = abs(l-.5); metal = .8; rough = .45; alb *= .35+.9*smoothstep(.12,.32,k); }
  else if (m == ${S.rear}) { vec2 q = vL.yz*420.; float c = .6+.6*noise(vL.yz*61.).b; alb *= c; rough = .12; coat = .8; if (vC.g < 60.) em = alb*uNight*uLit*3.; }
  float sun = sunShadow(vP+n*.004,n), hold = 1.; for (int i = 0; i < 2; i++) { vec3 q = vL-uHold[i].xyz; hold = min(hold,smoothstep(.0,.062,length(q*vec3(.62,1.,1.))-.018)); } if (vK == 1) ao *= mix(.28,1.,hold);
  ao *= mix(.55,1.,smoothstep(-.9,.25,n.z)); vec3 c;
  if (m == ${S.screen}) { vec3 r = reflect(v,n); vec3 t = srgb(texture(uScreen,vU).rgb); float f = .04+.96*pow(1.-max(-dot(v,n),0.),5.); c = t*uGo.w+mirror(r,vP)*f*(.4+.6*ao); o = vec4(fog(c,vP),1.); return; }
  if (m == ${S.lens}) { float r = length(vL.xz-vec2(0.,.9548)); vec2 q = floor(vL.xz*380.); c = shade(vec3(.6),n,vP,.2,.3,ao,sun)*(.6+.5*hash2(q))+vec3(1.,.95,.86)*uGo.z*9.; o = vec4(c,1.); return; }
  c = shade(alb,n,vP,rough,metal,ao,sun)+em; if (metal > .9) { vec3 r = reflect(v,n), q = mirror(r,vP); q = mix(q,vec3(dot(q,vec3(.3,.55,.15))),.55); c = mix(vec3(dot(c,vec3(.3,.6,.1)))*alb/max(dot(alb,vec3(.3,.6,.1)),.02),q*alb*ao+c*.25,.72*(1.-smoothstep(.16,.46,rough)*.55)); } // the sky in metal is paler than the sky
  if (coat > 0.) { vec3 r = reflect(v,n); float k = max(-dot(v,n),0.), f = (.04+.96*pow(1.-k,5.))*coat; vec3 h = normalize(uSunDir-v); c = c*(1.-f)+mirror(r,vP)*f*ao+uSunCol*sun*pow(max(dot(n,h),0.),700.)*4.*coat; }
  o = vec4(fog(c,vP),soft_); }`;

const BEND = /* glsl */ `uniform vec4 uB[${BONES.length * 3}]; mat4x3 bones(uvec4 b, vec4 w){ vec4 x = vec4(0.), y = vec4(0.), z = vec4(0.); for (int i = 0; i < 4; i++) { int k = int(b[i])*3; x += uB[k]*w[i]; y += uB[k+1]*w[i]; z += uB[k+2]*w[i]; } return transpose(mat3x4(x,y,z)); }`;
export const RIDER_VS = (shadow) => /* glsl */ `${CLIP(shadow)} ${BEND} in vec3 position; in vec4 aN, aK, aW; in vec2 aU; in uvec4 aB; out vec3 vP, vN, vR; out vec2 vU; out vec4 vV; out float vT; flat out int vK;
void main(){ mat4x3 M = bones(aB,aW); vT = 0.; for (int i = 0; i < 4; i++) { int k = int(aB[i]); if (k < 10 || (k > 32 && k < 36)) vT += aW[i]; } vec3 r = position*2.-vec3(1.,1.,.05), p = M*vec4(r,1.); vP = uCam+p; vN = mat3(M)*aN.xyz; vR = r; vU = aU; vV = vec4(aK.yzw/255.,aN.w); vK = int(aK.x+.5); gl_Position = clip(p); }`;
export const RIDER_DEPTH = HEAD + 'in vec4 vV; flat in int vK; out vec4 o; void main(){ if (vK == 10 && vV.y > .5) discard; o = vec4(1.); }';
/** Kinds: 0 skin, 1 jacket, 2 jeans, 3 shoes, 5 T-shirt, 9 head (only its shadow), 10 glove */
export const RIDER_FS = LIT + /* glsl */ `in vec3 vP, vN, vR; in vec2 vU; in vec4 vV; in float vT; flat in int vK; out vec4 o; uniform sampler2D uPic, uRel; uniform float uCutZ;
vec3 grain(vec3 p, float k){ vec3 a = vec3(noise(p.yz*k).b,noise(p.xz*k+.37).b,noise(p.xy*k+.71).b)-.5; return a; }
float ring(float x, float w){ return smoothstep(w,0.,abs(x)); }
void main(){ if (vK == 9) discard; vec3 v = normalize(vP-uCam), n = normalize(vN+1e-5); float d = length(uCam-vP), px = d*uPx, ao = clamp(vV.w,0.,1.); if (d < .06 || (vK != 2 && vK != 3 && vT > .5 && abs(vR.x) < .165 && vR.z > uCutZ)) discard; // no trunk in front of an eye that sits behind it
  if (vK == 0 && dot(vec3(abs(vR.x),vR.yz)-vec3(.211,.023,1.441),vec3(.652,-.010,-.758)) < .138) discard; // the arm inside the sleeve
  if (!gl_FrontFacing) { n = -n; ao *= .22; }
  vec3 alb, c; float sun = sunShadow(vP+n*.006,n), rough = .9, past = vV.y*.04-.02;
  if (vK == 10) { if (past > 0.) discard; vec2 q = vec2((vU.x-.5)*.2,(vU.y-.4)*.3); float back = smoothstep(.42,.58,vV.x), near = 1.-smoothstep(.0006,.0018,px), rib = 0., edge = smoothstep(-.0046,-.0034,past);
    vec2 w = q/.00125; float knit = .5+.5*cos(w.x*6.283)*cos((w.y+abs(fract(w.x)-.5)*1.4)*6.283); alb = mix(vec3(.030,.031,.034),vec3(.021,.023,.026),back)*(.75+.5*mix(.5,knit,near)); // suede palm, knitted back
    float k = q.y-.074+.10*q.x*q.x/.04; for (int i = 0; i < 3; i++) { float e = k+float(i)*.0125+abs(q.x-.004)*.42; rib = max(rib,smoothstep(.0040,.0022,abs(e))*smoothstep(.040,.031,abs(q.x-.004))); } rib *= back; alb = mix(alb,vec3(.010,.105,.112)*(.8+.4*knit),rib); n = normalize(n+vec3(0.,0.,1.)*rib*.10+grain(vR,61.)*mix(.10,.30,1.-back)*near);
    float strap = back*smoothstep(-.0445,-.0432,q.y)*smoothstep(-.0145,-.0158,q.y), sx = max(ring(q.y+.0432,.0007+px),ring(q.y+.0158,.0007+px)); alb = mix(alb,vec3(.016),strap); alb = mix(alb,vec3(.30,.31,.31),strap*smoothstep(.0052,.0046,abs(q.y+.030))*smoothstep(.026,.0252,abs(q.x))*.85); alb *= 1.-.5*sx*back; // the strap with a reflecting bar
    float seam = back*ring(abs(q.x-.004)-.0425,.0008+px)*smoothstep(-.012,-.004,q.y); alb *= 1.-.55*seam; alb = mix(alb,vec3(.055,.056,.058),edge*.85); alb *= mix(1.,.45,ring(past+.0040,.0006+px*.7)); float st = step(.45,fract((vR.x+vR.y*.6+vR.z*.8)*260.))*ring(past+.0024,.00045+px*.5); alb = mix(alb,vec3(.13),st*near);
    ao *= mix(1.,.72,ring(past+.0040,.0012)); ao *= .82+.18*back; rough = .86; c = lit(alb,n,vP,rough,ao,sun); float f = pow(1.-max(-dot(v,n),0.),3.); c += (alb+.01)*irradiance(vec3(-v.xy,.4))*f*.5*ao; float rf = strap*smoothstep(.0052,.0046,abs(q.y+.030)); c += uSunCol*sun*rf*pow(max(dot(n,normalize(uSunDir-v)),0.),40.)*.25; o = vec4(fog(c,vP),soft_); return; }
  alb = srgb(texture(uPic,vU).rgb);
  if (vK == 0 && !gl_FrontFacing) { o = vec4(fog(lit(vec3(.012,.016,.024),n,vP,.95,ao,0.),vP),soft_); return; } // through the neck of the shirt one looks into its shade
  if (vK == 0) { float nail = smoothstep(.35,.65,vV.x), j = vV.z, dj = .0125*pow(max(-log(clamp(j,.003,.997)),0.),.25), near = 1.-smoothstep(.0005,.0016,px); alb = mix(vec3(dot(alb,vec3(.35,.5,.15))),alb,.84); vec3 g = grain(vR,47.)*.6+grain(vR,103.)*.5; float bl = noise(vR.xz*7.+vR.y*5.).g;
    float wr = (.5+.5*cos(dj*3900.+bl*5.))*smoothstep(.05,.45,j)*smoothstep(-.1,.5,n.z)*(1.-nail); alb = mix(alb,alb*vec3(1.10,.86,.78),smoothstep(.2,.9,j)*.45*(1.-nail)); alb *= (.90+.22*bl)*(1.-.30*wr*near)*(1.+.16*g.x*near*(1.-nail)); alb = mix(alb,vec3(.60,.36,.29),nail*.55); alb *= mix(1.,.42,smoothstep(.0045,.0003,past)*step(-.004,past));
    n = normalize(n+g*mix(.16,.02,nail)*near+vec3(0.,0.,(wr-.5)*.22*near*step(.05,j))); ao *= mix(1.,.55,smoothstep(.0035,.0,past)); rough = mix(.50,.24,nail); c = lit(alb,n,vP,rough,ao,sun); float nl = dot(n,uSunDir); c += alb*uSunCol*sunShadow(vP+n*.02,n)*vec3(.34,.10,.05)*max(.30-abs(nl),0.); c += alb*alb*c*.35; float fr = pow(1.-max(-dot(v,n),0.),4.); c += irradiance(vec3(-v.xy,.5))*fr*.05*ao; o = vec4(fog(c,vP),soft_); return; }
  if (vK != 3) { vec3 r = texture(uRel,vU).rgb, dx = dFdx(vP), dy = dFdy(vP); vec2 ux = dFdx(vU), uy = dFdy(vU); float det = ux.x*uy.y-ux.y*uy.x; if (abs(det) > 1e-14) { vec3 T = normalize((dx*uy.y-dy*ux.y)*sign(det)), B = normalize((dy*ux.x-dx*uy.x)*sign(det)); n = normalize(n+(T*(r.r-.5)+B*(r.g-.5))*(vK == 5 ? 0. : 1.7)); } if (vK != 5) ao *= .45+.55*r.b;
    float near = 1.-smoothstep(.0002,.0007,px); vec2 w = vU*vec2(3072.,2048.)*(vK == 2 ? .82 : .7); float t = vK == 2 ? .5+.5*cos((w.x+w.y)*3.1416) : .5+.5*cos(w.x*3.1416)*cos(w.y*3.1416); alb *= mix(1.,.84+.32*t,near); if (vK == 1) alb = alb*1.7+vec3(.004,.007,.012); vec3 g = grain(vR,53.); n = normalize(n+g*.12*near); }
  else rough = .55; alb *= 1.-.25*uWet; c = lit(alb,n,vP,rough,ao,sun); float f = pow(1.-max(-dot(v,n),0.),4.); if (vK != 3) c += alb*irradiance(vec3(-v.xy,.4))*f*.35*ao; o = vec4(fog(c,vP),soft_); }`;
