// GLSL that skin, cloth and hair of the two people share: bones, the moving face, the light of the house and what shines in it.
import { ROOM } from '../world/own.js';
import { BONES } from './rig.js';
import { FACE } from './face.js';

export const N = BONES.length, M = FACE.length, ROW = 1024;
export const BEND = /* glsl */ `uniform vec4 uB[${N * 3}]; uniform vec4 uAt;
mat4x3 bones(uvec4 b, vec4 w){ mat4x3 M = mat4x3(0.); for (int i = 0; i < 4; i++) { int k = int(b[i])*3; float q = w[i]; if (q == 0.) continue; M[0] += q*vec3(uB[k].x,uB[k+1].x,uB[k+2].x); M[1] += q*vec3(uB[k].y,uB[k+1].y,uB[k+2].y); M[2] += q*vec3(uB[k].z,uB[k+1].z,uB[k+2].z); M[3] += q*vec3(uB[k].w,uB[k+1].w,uB[k+2].w); } return M; }
vec3 out3(vec3 p){ float c = cos(uAt.w), s = sin(uAt.w); return vec3(p.x*c-p.y*s, p.x*s+p.y*c, p.z); }
vec3 in3(vec3 p){ float c = cos(uAt.w), s = sin(uAt.w); return vec3(p.x*c+p.y*s, -p.x*s+p.y*c, p.z); }
/** What the face does (face.js): how far each point moves, and how its normal turns */
uniform sampler2D uFace; uniform float uMove[${M}], uBall; uniform int uHead; uniform vec3 uEyes[2], uGaze;
void faced(int v, inout vec3 p, inout vec3 n){ if (v >= uHead) return; for (int k = 0; k < ${M}; k++) { float w = uMove[k]; if (abs(w) < .002) continue; int i = (v*${M}+k)*2; p += w*texelFetch(uFace,ivec2(i&${ROW - 1},i>>10),0).xyz; n += w*texelFetch(uFace,ivec2((i+1)&${ROW - 1},(i+1)>>10),0).xyz; } }
/** The lids slide over the balls of the eyes, which bulge where they look */
vec3 lidded(vec3 q){ vec3 d = q-uEyes[q.x < 0. ? 0 : 1]; float r = length(d), a = acos(clamp(dot(d,uGaze)/max(r,1e-5),-1.,1.)); return r < uBall*1.18 && d.y > r*.27 ? q+d*(uBall*mix(1.028+.040*smoothstep(.62,.38,a),1.18,clamp((r/uBall-.98)/.20,0.,1.))/r-1.) : q; }
`;
export const LIT = ROOM + /* glsl */ `uniform vec4 uHouse; uniform float uIn;
vec3 inHouse(vec3 p){ float c = cos(uHouse.w), s = sin(uHouse.w); p -= uHouse.xyz; return vec3(p.x*c+p.y*s, -p.x*s+p.y*c, p.z); }
vec3 dirHouse(vec3 p){ float c = cos(uHouse.w), s = sin(uHouse.w); return vec3(p.x*c+p.y*s, -p.x*s+p.y*c, p.z); }
/** Light of a surface outdoors or in the room */
vec3 lit(vec3 alb, vec3 n, vec3 p, float rough, float ao, float sun){ float on = smoothstep(.1,.4,uNight)*smoothstep(.05,.1,uLit); vec3 l = inHouse(p); if (uIn > .5) return alb*roomLight(l,dirHouse(n),sun,on)*mix(.35,1.,ao);
  vec3 c = shade(alb,n,p,rough,0.,ao*mix(groundAO(p.xy),1.,.5),sun); vec3 h = dirHouse(n); return c+alb*vec3(1.,.74,.45)*on*uHome.x*.62*smoothstep(-5.5,-.6,l.y)*step(l.y,.6)*(.35+.65*max(h.y,0.))*smoothstep(6.6,3.,abs(l.x))*ao; }
`;
/** Light that glances off: the sun or, indoors, the lamps, the window side and the dark of the room. f0: how much a surface mirrors when looked at straight */
export const SHINE = /* glsl */ `
float lobe(float nh, float nl, float nv, float r){ float a = r*r, a2 = a*a, d = nh*nh*(a2-1.)+1.; return a2/(PI*d*d)*.25/mix(nl*nv,1.,.25+.5*a); }
vec3 around3(vec3 r, float rough){ if (uIn > .5) { vec3 d = dirHouse(r); float win = smoothstep(.05,.75,-d.y)*smoothstep(-.35,.1,d.z); return irradiance(vec3(0.,0.,1.))*mix(.05,.85,win*(1.-.5*rough)); } return mix(uGroundCol*1.3, seen(vec3(r.xy,abs(r.z)+.02),rough*6.), smoothstep(-.15-.3*rough,.12+.3*rough,r.z)); }
vec3 lampShine(vec3 p, vec3 n, vec3 v, float r){ if (uIn < .5) return vec3(0.); float on = smoothstep(.1,.4,uNight)*smoothstep(.05,.1,uLit); if (on <= 0.) return vec3(0.); vec3 l = inHouse(p), m = dirHouse(n), e = dirHouse(-v), c = vec3(0.);
  for (int i = 0; i < 2; i++) { vec3 L = (i == 0 ? vec3(.9,2.1,5.) : vec3(0.,5.,3.2))-l; float D = dot(L,L); L /= sqrt(D); vec3 h = normalize(L+e); float nl = max(dot(m,L),0.), w = i == 0 ? mix(uHome.y,uHome.x,l.z < 3.4 ? .7 : .3) : l.z > 3.4 ? 0. : uHome.x; c += w*vec3(1.,.79,.55)*nl*lobe(max(dot(m,h),0.),nl,max(dot(m,e),.03),max(r,.12))*(.05+.95*pow(1.-max(dot(e,h),0.),5.)*.6)/(1.+D*.075); } return c*on*1.1; }
/** Slopes of a height map, in metres */
vec3 bumped(vec3 n, vec3 p, vec2 uv, sampler2D t, float deep, float px){ vec2 a = dFdx(uv), b = dFdy(uv); float h = texture(t,uv).r, hx = texture(t,uv+a).r-h, hy = texture(t,uv+b).r-h; vec3 dx = dFdx(p), dy = dFdy(p), r1 = cross(dy,n), r2 = cross(n,dx); float d = dot(dx,r1); vec3 m = abs(d)*n-sign(d)*deep*(hx*r1+hy*r2); return abs(d) > 1e-13 ? normalize(m) : n; }
`;
