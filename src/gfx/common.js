// Shared uniforms, GLSL library and small helpers for every material in the 3D view.
// Units: metres, z up, board coordinates. Light is linear; exposure and tone mapping happen in post.js.
import * as THREE from 'three';

const v = (x) => ({ value: x }), v2 = () => v(new THREE.Vector2()), v3 = (a = 0, b = 0, c = 0) => v(new THREE.Vector3(a, b, c)), v4 = () => v(new THREE.Vector4()), m4 = () => v(new THREE.Matrix4());

/** One object, referenced by all materials, so a value is set once per frame */
export const U = {
  uVP: m4(), uCam: v3(), uTime: v(0), uPx: v(0.001),
  uSunDir: v3(0, 0, 1), uSunCol: v3(1, 1, 1), uSkyTex: v(null), uSH: v(Array.from({ length: 9 }, () => new THREE.Vector3())), uGroundCol: v3(0.2, 0.2, 0.18), uFog: v4(),
  uNight: v(0), uLit: v(0.4), uSnow: v(0), uWet: v(0), uSummer: v(0), uWind: v2(),
  uSh0: v(null), uSh1: v(null), uSh2: v(null), uShM: v([new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()]), uShT: v(new THREE.Vector3(0.1, 0.3, 1)),
  uNoise: v(null), uAO: v(null), uHgt: v(null), uLampC: v3(1, 0.72, 0.42), uBoard: v4(), uSel: v(-1), uHov: v(-1), uSelCol: v3(0.2, 0.55, 1.25), uPast: v(0), uExpo: v(1),
};

export const material = (vs, fs, uniforms = {}, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: HEAD + vs, fragmentShader: HEAD + LIGHT + fs, uniforms: { ...U, ...uniforms }, ...o });
export const plain = (vs, fs, uniforms = {}, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms, ...o });

export const HEAD = /* glsl */ `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 uVP; uniform vec3 uCam; uniform float uTime, uPx, uNight, uLit, uSnow, uWet, uSummer; uniform vec2 uWind;
const float PI = 3.14159265;
float hash1(float n){ return fract(sin(n*12.9898+4.1414)*43758.5453); }
float hash2(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash22(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q += dot(q, q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3 srgb(vec3 c){ return c*c*(c*.305306011+.682171111)+c*.012522878; }
`;

export const LIGHT = /* glsl */ `
uniform vec3 uSunDir, uSunCol, uSH[9], uGroundCol; uniform vec4 uFog, uBoard; uniform sampler2D uSkyTex, uNoise, uAO, uHgt; uniform vec3 uLampC; uniform float uPast, uExpo; uniform sampler2DShadow uSh0, uSh1, uSh2; uniform mat4 uShM[3]; uniform vec3 uShT;
vec2 skyUV(vec3 d){ float t = asin(clamp(d.z,-1.,1.))/(PI*.5); return vec2(atan(d.y,d.x)/(2.*PI)+.5, .5+.5*sign(t)*sqrt(abs(t))); }
vec3 skyAt(vec3 d, float lod){ return textureLod(uSkyTex, skyUV(d), lod).rgb; }
/** Light under which a drawn-on colour (lines, layers, marks) looks equally strong by day and by night */
float flat_(){ return .66/uExpo; }
vec3 irradiance(vec3 n){ return max(uSH[0]*.282095+uSH[1]*.488603*n.y+uSH[2]*.488603*n.z+uSH[3]*.488603*n.x+uSH[4]*1.092548*n.x*n.y+uSH[5]*1.092548*n.y*n.z+uSH[6]*.315392*(3.*n.z*n.z-1.)+uSH[7]*1.092548*n.x*n.z+uSH[8]*.546274*(n.x*n.x-n.y*n.y), 0.); }
float tap(sampler2DShadow m, vec3 s){ return texture(m, s); }
float pcf(sampler2DShadow m, vec3 s, float r){ vec2 d = 1./vec2(textureSize(m,0)); float a = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))*6.2832; vec2 u = vec2(cos(a), sin(a))*r*d, w = vec2(-u.y, u.x);
  return (tap(m, s+vec3(u,0.))+tap(m, s-vec3(u,0.))+tap(m, s+vec3(w,0.))+tap(m, s-vec3(w,0.))+tap(m, s+vec3((u+w)*.35,0.)))*.2; }
/** Sun visibility from three nested shadow maps; outside them everything is lit */
float sunShadow(vec3 p, vec3 n){
  if (uSunCol.g < 1e-4) return 0.;
  float nl = 1.-abs(dot(n, uSunDir)); vec3 q = (uShM[0]*vec4(p+n*uShT.x*(1.+2.*nl),1.)).xyz*.5+.5; vec3 e = abs(q-.5);
  if (max(e.x,e.y) < .49 && e.z < .5) return pcf(uSh0, q-vec3(0,0,.00006), 1.3);
  q = (uShM[1]*vec4(p+n*uShT.y*(1.+2.*nl),1.)).xyz*.5+.5; e = abs(q-.5); if (max(e.x,e.y) < .49 && e.z < .5) return pcf(uSh1, q-vec3(0,0,.0001), 1.1);
  q = (uShM[2]*vec4(p+n*uShT.z*(1.+2.*nl),1.)).xyz*.5+.5; e = abs(q-.5); if (max(e.x,e.y) < .49 && e.z < .5) return pcf(uSh2, q-vec3(0,0,.0002), 1.);
  return 1.; }
float groundAO(vec2 p){ vec2 q = (p-uBoard.xy)/uBoard.zw; vec2 e = abs(q-.5); return max(e.x,e.y) > .5 ? 1. : mix(texture(uAO, q).r, .88, uPast); }
/** Street lamps at night: pools of light on the ground, fading up the walls */
vec3 lampLight(vec3 p, vec3 n){ if (uNight < .02) return vec3(0.); vec2 q = (p.xy-uBoard.xy)/uBoard.zw, e = abs(q-.5); if (max(e.x,e.y) > .5) return vec3(0.); float h = p.z-texture(uHgt,q).r; return uLampC*texture(uAO,q).g*smoothstep(13.,2.,h)*(.42+.58*max(n.z,0.))*uNight*.30; }
vec4 noise(vec2 p){ return texture(uNoise, p); }
float ggx(float nh, float a){ float a2 = a*a, d = nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
vec3 envBRDF(vec3 f0, float r, float nv){ vec4 c = r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a = min(c.x*c.x, exp2(-9.28*nv))*c.x+c.y; vec2 k = vec2(-1.04,1.04)*a+c.zw; return f0*k.x+k.y; }
/** Outgoing light of a surface. ao: sky visibility, sun: sun visibility (0-1) */
vec3 shade(vec3 alb, vec3 n, vec3 p, float rough, float metal, float ao, float sun){
  vec3 vw = normalize(uCam-p); float nl = max(dot(n,uSunDir),0.), nv = max(dot(n,vw),.02); vec3 f0 = mix(vec3(.04), alb, metal), d = alb*(1.-metal);
  float bounce = clamp(.5-.5*n.z,0.,1.); vec3 ir = irradiance(n); ir = mix(ir, vec3(dot(ir,vec3(.3,.5,.2))), .25)*1.05; vec3 e = uSunCol*nl*sun+ir*ao+uGroundCol*bounce*(.35+.65*ao)+lampLight(p,n);
  vec3 h = normalize(vw+uSunDir); float a = max(rough*rough,.004), D = ggx(max(dot(n,h),0.),a), vis = .25/mix(nl*nv, 1., .5+.5*a); vec3 F = f0+(1.-f0)*pow(1.-max(dot(vw,h),0.),5.);
  vec3 r = reflect(-vw,n); vec3 env = mix(uGroundCol*1.5, skyAt(vec3(r.xy,abs(r.z)+.02), rough*6.), smoothstep(-.12,.1,r.z));
  return d*e+min(D*vis,40.)*F*uSunCol*nl*sun*PI*.32+env*envBRDF(f0,rough,nv)*ao; }
vec3 fog(vec3 c, vec3 p){ vec3 d = p-uCam; float L = length(d); vec3 r = d/max(L,1e-3); float a = max(min(uCam.z,p.z)-uFog.w,0.)/900., b = max(max(uCam.z,p.z)-uFog.w,0.)/900., dens = uFog.x*(b-a < .002 ? exp(-a) : (exp(-a)-exp(-b))/(b-a)); float f = 1.-exp(-pow(L*dens,1.12)); vec3 s = skyAt(normalize(vec3(r.xy, max(r.z,.0)+.03)), 2.); return mix(c, s*mix(vec3(1.), vec3(.93,.97,1.04), .5), f); }
vec3 snowy(vec3 alb, float up, vec2 p, inout float rough){ float s = smoothstep(.35,.75, up+(noise(p*.09).r-.5)*.5)*uSnow; rough = mix(rough,.75,s); return mix(alb, vec3(.86,.89,.93), s); }
`;

/** The street mirrored in glass: ground, a soft line of town, sky */
export const MIRROR = /* glsl */ `vec3 mirror(vec3 r, vec3 p){ float a = atan(r.y,r.x)*9.+p.x*.02, h = .05+.07*noise(vec2(a*.021,.37)).r+.05*step(.5,noise(vec2(floor(a*2.)*.013,.71)).g); vec3 t = irradiance(vec3(r.xy,.1))*vec3(.13,.13,.12); return mix(mix(uGroundCol*.6, t, smoothstep(-.03,.01,r.z)), skyAt(vec3(r.xy,abs(r.z)+.02),1.), smoothstep(h-.012,h+.012,r.z)); }`;

export const QUAD = /* glsl */ `precision highp float; in vec2 position; out vec2 vUv; void main(){ vUv = position*.5+.5; gl_Position = vec4(position,0.,1.); }`;
const tri = new THREE.BufferGeometry(); tri.boundingSphere = new THREE.Sphere(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2));
const quad = new THREE.Mesh(tri); quad.frustumCulled = false; const qscene = new THREE.Scene(); qscene.add(quad); const qcam = new THREE.Camera();
/** Runs a full-screen pass into `target` */
export function pass(renderer, mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qscene, qcam); }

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

/** Geometry helper: named typed arrays to a BufferGeometry with an explicit bounding sphere */
export function geometry(attrs, index, sphere, instanced) {
  const g = instanced ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
  for (const [k, [a, n, norm, inst]] of Object.entries(attrs)) g.setAttribute(k, inst ? new THREE.InstancedBufferAttribute(a, n, !!norm) : new THREE.BufferAttribute(a, n, !!norm));
  if (index) g.setIndex(new THREE.BufferAttribute(index, 1)); if (instanced) g.instanceCount = instanced;
  g.boundingSphere = sphere ? new THREE.Sphere(new THREE.Vector3(...sphere.slice(0, 3)), sphere[3]) : new THREE.Sphere(new THREE.Vector3(), 1e6); return g;
}
