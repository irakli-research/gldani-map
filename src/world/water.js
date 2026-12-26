// The two lakes. The water lies still and mirrors the sky, the hills, the blocks and the reeds (gfx/mirror.js); from above one looks into its own colour, darker
// where it is deep, with the bed showing at the edge. A light breeze dulls it in patches; only a strong wind raises ripples, short and low. Rain rings and ice.
// Seen on photographs of the big lake from the shore and from the air, and on satellite pictures of both.
import * as THREE from 'three';
import { ShapeUtils, Vector2 } from 'three';
import { material, geometry, tier } from '../gfx/common.js';
import { Mirror } from '../gfx/mirror.js';
import { clamp, smooth } from '../util.js';
import { Reeds } from './reeds.js';

const half = THREE.DataUtils.toHalfFloat;

/** Distance from the shore for every spot of an n by m grid with cells of s metres from x0, y0; negative on land */
export function shoreline(ring, x0, y0, s, n, m) {
  const D = new Float32Array(n * m), E = ring.map((a, i) => { const b = ring[(i + 1) % ring.length], u = b[0] - a[0], v = b[1] - a[1]; return [a[0], a[1], u, v, 1 / (u * u + v * v || 1)]; });
  for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) { const x = x0 + i * s, y = y0 + j * s; let best = 1e12, c = false; for (const [ax, ay, u, v, w] of E) { const px = x - ax, py = y - ay, t = Math.min(Math.max((px * u + py * v) * w, 0), 1), dx = px - u * t, dy = py - v * t, d = dx * dx + dy * dy; if (d < best) best = d; if (ay > y !== ay + v > y && x < ax + (u * (y - ay)) / v) c = !c; } D[k] = c ? Math.sqrt(best) : -Math.sqrt(best); }
  return D;
}
/** How rough a wind of so many metres a second makes the water: nothing up to a moderate breeze, short ripples in a strong one */
export const ripple = (wind) => smooth(5, 13, wind);
/** How much of the mirrored picture is needed: all of it for a low eye, none from high above, where the water shows its own colour. up: height over the water, far: metres to the far shore */
export const low = (up, far) => 1 - smooth(24, 32, (Math.atan2(up, far) * 180) / Math.PI);

export class Water {
  constructor(e, d) {
    this.e = e; this.u = { uRain: { value: 0 }, uIce: { value: 0 }, uWindV: { value: new THREE.Vector2(1, 0) }, uRip: { value: 0 } }; this.lakes = []; const mirror = (this.mirror = e.mirror = tier.level > 0 ? new Mirror(tier.level > 1 ? 0.5 : 0.4) : null), none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true;
    d.lakes.forEach((l, i) => {
      const xs = l.ring.map((p) => p[0]), ys = l.ring.map((p) => p[1]), x0 = Math.min(...xs) - 12, y0 = Math.min(...ys) - 12, W = Math.max(...xs) - x0 + 12, H = Math.max(...ys) - y0 + 12, s = Math.max(W, H) / 239, n = Math.ceil(W / s) + 1, m = Math.ceil(H / s) + 1, w = (n - 1) * s, h = (m - 1) * s;
      const t = new Uint16Array(n * m), tx = new THREE.DataTexture(t, n, m, THREE.RedFormat, THREE.HalfFloatType); shoreline(l.ring, x0, y0, s, n, m).forEach((v, k) => { t[k] = half(clamp(v, -20, 300)); }); tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.needsUpdate = true; const p = new Float32Array(l.ring.flat()), ix = new Uint32Array(ShapeUtils.triangulateShape(l.ring.map((q) => new Vector2(q[0], q[1])), []).flat()), z = l.level - d.datum + 0.22, R = Math.hypot(w, h) / 2;
      const u = { ...this.u, uD: { value: tx }, uB: { value: new THREE.Vector4(x0, y0, w, h) }, uN: { value: new THREE.Vector2(n, m) }, uSmall: { value: i }, uZ: { value: z }, uMir: { value: mirror?.vp ?? new THREE.Matrix4() }, uMirT: { value: mirror?.rt.texture ?? none }, uMirK: { value: 0 } }, mesh = e.add(geometry({ position: [p, 2] }, ix, [x0 + w / 2, y0 + h / 2, z, R]), material(`in vec2 position; out vec3 vP; uniform float uZ; void main(){ vP = vec3(position,uZ); gl_Position = uVP*vec4(vP,1.); }`, WATER, u), { order: 6 });
      this.lakes.push({ u, z, R, x: x0 + w / 2, y: y0 + h / 2, mesh });
    }); this.reeds = new Reeds(e, d);
  }
  set(wx) { this.u.uRain.value = clamp((wx?.rain || 0) / 4); this.u.uIce.value = clamp(((wx?.snow || 0) - 0.5) * 1.4 * ((wx?.temp ?? 5) < -4)); const s = wx?.wind ?? 2, a = wx?.windAng ?? 0.7; this.u.uWindV.value.set(Math.cos(a) * s, Math.sin(a) * s); this.u.uRip.value = ripple(s); }
  update(w) {
    this.reeds.update(w); if (!this.mirror) return; const F = new THREE.Frustum().setFromProjectionMatrix(this.e.vp), [x, y, z] = w.eye; let best = null, bd = 1e9; for (const l of this.lakes) { l.u.uMirK.value = 0; const D = Math.hypot(x - l.x, y - l.y), near = Math.max(D - l.R, 0), k = z > l.z + 0.3 ? low(z - l.z, D + l.R) * (1 - smooth(1500, 2400, near)) : 0; if (k > 0.01 && near < bd && F.intersectsSphere(l.mesh.geometry.boundingSphere)) { bd = near; best = [l, k]; } } // the lakes lie at different heights, so one at a time
    if (best) best[0].u.uMirK.value = best[1]; this.mirror.aim(best ? best[0].z : null);
  }
}
const WATER = /* glsl */ `in vec3 vP; out vec4 o; uniform sampler2D uD, uMirT; uniform vec4 uB; uniform vec2 uN, uWindV; uniform float uRain, uIce, uSmall, uRip, uMirK; uniform mat4 uMir;
vec2 wave(vec2 p, float s){ float e = .02; float h = noise(p).r, a = noise(p+vec2(e,0.)).r, b = noise(p+vec2(0.,e)).r; return vec2(h-a,h-b)*s; }
void main(){ vec2 uv = (vP.xy-uB.xy)/uB.zw*(uN-1.)/uN+.5/uN; float d = max(texture(uD,uv).r,0.), dist = length(uCam-vP), sp = length(uWindV), px = max(length(dFdx(vP.xy)),length(dFdy(vP.xy))); vec2 w = uWindV/max(sp,.1), t = w*uTime;
  // a breath of wind roughens the water here and there; in the lee of the shore it stays smooth
  float lee = smoothstep(2.,30.,d), paw = smoothstep(.50,.64, noise(vP.xy*.0023+t*.0011).r*.72+noise(vP.yx*.0087-t.yx*.0021).g*.28)*smoothstep(1.,4.5,sp)*lee, k = max(uRip*(.45+.55*lee), 0.), fine = paw*.16+k*(.7+.3*paw);
  float s1 = smoothstep(4.5,.5,px), s2 = smoothstep(.8,.2,px), s3 = smoothstep(.3,.08,px);
  vec2 g = wave(vP.xy*.043+uTime*vec2(.0021,.0013),.050)*smoothstep(9.,2.,px)+wave(vP.yx*.121-uTime*vec2(.0052,.0037),.045)*s1; // what is left of old waves
  g += fine*((wave(vP.xy*.31-t*.052,.95)+wave(mat2(.8,.6,-.6,.8)*vP.xy*.47-t.yx*.043,.75))*s1+(wave(vP.xy*.83-t*.13,.75)+wave(mat2(.6,-.8,.8,.6)*vP.xy*1.21+uTime*.05,.55))*s2+wave(vP.yx*2.6-t.yx*.31,.40)*s3); g *= 1.-uIce;
  if (uRain > .01) { vec2 c = floor(vP.xy*1.4), f = fract(vP.xy*1.4)-.5; float ph = fract(uTime*.9+hash2(c)*7.), r = length(f-(hash22(c+floor(uTime*.9+hash2(c)*7.))-.5)*.6); g += normalize(f+1e-4)*sin((r-ph*.45)*60.)*exp(-abs(r-ph*.45)*30.)*(1.-ph)*uRain*.35*s2; }
  // ripples too small to be seen one by one still blur what is mirrored
  float rough = fine*mix(.085,.035,s2)+uRain*.02*(1.-s2)+.0015; vec3 v = normalize(vP-uCam), n = normalize(vec3(g,1.)), r = reflect(v,n); r.z = .5*(r.z+sqrt(r.z*r.z+.0004)); float nv = max(-dot(v,n),.02), q = 1.-nv, f = .02+.98*q*q*q*q*mix(q,1.,.4)*(1.-.35*fine);
  vec3 up = irradiance(vec3(0,0,1)), e = skyAt(r, 1.+3.*fine); float hill = smoothstep(.10,.015,r.z+.05*noise(r.xy*.4).r); e = mix(e, up*vec3(.045,.06,.045)+uLampC*.02*uNight, hill*.8);
  if (uMirK > .001) { vec4 m = uMir*vec4(vP+r*(50.+3.*d),1.); vec2 z = m.xy/max(m.w,1e-3)*.5+.5, S = vec2(textureSize(uMirT,0)), a = smoothstep(vec2(-.06),vec2(-.01),z)*smoothstep(vec2(1.06),vec2(1.01),z); float in_ = a.x*a.y*step(.01,m.w), lod = log2(1.+rough*S.y*.55); vec2 b = vec2(0.,rough*.55);
    vec3 c = textureLod(uMirT,z,lod).rgb*.4+textureLod(uMirT,z+b,lod).rgb*.3+textureLod(uMirT,z-b,lod).rgb*.3; e = mix(e, c, in_*uMirK); }
  // the water's own colour: light scattered back from the depth, and the bed where it is shallow
  float deep = min(d*mix(.085,.11,uSmall), mix(6.,3.,uSmall)), tone = noise(vP.xy*.0031).r-.5, sun = sunShadow(vP,vec3(0,0,1)), grain = noise(vP.xy*.12).g; vec3 T = exp(-deep*vec3(2.3,1.25,1.6)); vec3 body = mix(vec3(.0130,.0450,.0470), vec3(.0330,.0510,.0260), uSmall)*(1.+.5*tone), bed = mix(vec3(.105,.090,.055), vec3(.075,.085,.040), smoothstep(.4,.6,grain));
  float weed = smoothstep(.52,.72,noise(vP.xy*.011+.3).r)*mix(smoothstep(.38,.66,noise(vP.xy*.13).g),.5,smoothstep(.04,.22,px))*smoothstep(110.,25.,d)*(1.-.6*uSmall); body = mix(body, vec3(.020,.038,.020), weed*.45);
  vec3 light = up+uSunCol*max(uSunDir.z,0.)*sun*.62, c = light*mix(body, bed*.75, T)*(1.-f);
  // the sun in the water: a small bright spot on smooth water, scattered sparks on ripples
  vec3 h = normalize(uSunDir-v); float sh = mix(5200.,190.,smoothstep(0.,.45,fine)), gl = min(pow(clamp(dot(n,h),0.,1.),sh)*sh*.011, 16.)*(1.+2.*fine*(1.-s2)*smoothstep(.45,.62,noise(vP.xy*.21-t*.05).b));
  c += e*f+uSunCol*sun*gl*(f+.03)*1.8;
  // wet ground at the very edge
  float rim = d+(noise(vP.xy*.31).g-.5)*1.5; c = mix(light*vec3(.060,.050,.032), c, smoothstep(-.15,.75,rim));
  if (uIce > 0.) { vec4 i = noise(vP.xy*.02); vec3 ic = mix(vec3(.62,.70,.74),vec3(.86,.89,.92),smoothstep(.35,.6,i.r)); float rr = .4; c = mix(c, shade(ic,vec3(0,0,1),vP,rr,0.,1.,sun), uIce*smoothstep(26.,4.,d*(1.-.7*uIce))); } o = vec4(fog(c,vP),.15); }`;
