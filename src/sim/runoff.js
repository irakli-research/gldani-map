// Draws the water computed by hydro.js on the terrain: depth as tone, flow as drifting strokes, the edge as an ink line.
import * as THREE from 'three';
import { Layer, material } from '../overlays.js';
import { hex } from '../util.js';
export const DEPTHS = [[0.05, '#cfe6ee'], [0.15, '#8fc7e0'], [0.3, '#4a9bcb'], [0.5, '#2468a8'], [1, '#17386f']];
// Flood hazard after Australian Rainfall and Runoff (2019): depth x speed limits for people and cars
export const HAZARD = [[0.3, '#f6e7a1'], [0.6, '#f4b860'], [1.0, '#e27d4c'], [4.0, '#b83a3a']];
export class Runoff extends Layer {
  constructor(engine, terrain, d) {
    super(engine); this.visible = false; const v = (h) => new THREE.Vector3(...hex(h));
    this.u = { uH: { value: null }, uF: { value: null }, uN: { value: new THREE.Vector2(d.nx, d.ny) }, uO: { value: new THREE.Vector3(d.x0, d.y0, d.d) }, uMode: { value: 0 }, uC: { value: DEPTHS.map((q) => v(q[1])) }, uZ: { value: HAZARD.map((q) => v(q[1])) }, uUv: engine.pu.uInvVP };
    this.add(terrain.mesh, material(engine, `in vec3 position; out vec2 vP; void main(){ vP = position.xy; gl_Position = uVP*vec4(position+vec3(0.,0.,.4), 1.); }`, `in vec2 vP; out vec4 o; uniform sampler2D uH, uF; uniform vec2 uN; uniform vec3 uO, uC[5], uZ[4]; uniform float uMode;
bool inside(vec2 p){ return p.x>-1000.&&p.x<1290.&&p.y>-1760.&&p.y<2130.&&!(p.x>110.&&p.y<-1480.+(p.x-110.)*.724576); }
vec4 bil(sampler2D t, vec2 q){ vec2 i = floor(q-.5), f = q-.5-i; ivec2 p = ivec2(i), m = ivec2(uN)-1; vec4 a = texelFetch(t, clamp(p,ivec2(0),m), 0), b = texelFetch(t, clamp(p+ivec2(1,0),ivec2(0),m), 0), c = texelFetch(t, clamp(p+ivec2(0,1),ivec2(0),m), 0), d = texelFetch(t, clamp(p+ivec2(1,1),ivec2(0),m), 0); return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
vec3 tint(float d){ return d < .15 ? mix(uC[0],uC[1],clamp((d-.03)/.12,0.,1.)) : d < .3 ? mix(uC[1],uC[2],(d-.15)/.15) : d < .5 ? mix(uC[2],uC[3],(d-.3)/.2) : mix(uC[3],uC[4],clamp((d-.5)/.5,0.,1.)); }
float strokes(vec2 p, vec2 v){ float sp = length(v); vec2 d = v/max(sp,1e-3); float a = 0.; for (int i = 0; i < 2; i++) { float ph = fract(uT*.45+float(i)*.5); vec2 q = p-v*(ph-.5)*9.; vec2 l = vec2(dot(q,d), dot(q,vec2(-d.y,d.x))); a += smoothstep(.62,.86, vn(vec2(l.x*.10, l.y*.62)+float(i)*17.))*(1.-abs(ph*2.-1.)); } return a*smoothstep(.12,.7,sp); }
void main(){ if (!inside(vP)) discard; vec2 q = (vP-uO.xy)/uO.z; vec4 s = bil(uH, q); float d = uMode < .5 ? s.x : s.y; if (d < .022 || behind(1.) > 0.) discard; vec3 c; float a = smoothstep(.022,.075,d)*.9;
  if (uMode > 1.5) { float hv = max(s.w, d < .3 ? 0. : d*.3); c = hv < .3 && d < .3 ? uZ[0] : hv < .6 && d < .5 ? uZ[1] : hv < 1. && d < 1.2 ? uZ[2] : uZ[3]; a = smoothstep(.022,.06,d)*.86; }
  else { c = tint(d); if (uMode < .5) { vec2 f = bil(uF, q).xy; c = mix(c, vec3(1.), strokes(vP, f/max(s.x,.03))*.6); } }
  c = mix(c, c*vec3(.45,.55,.78), uNight*.6); float e = 1.-smoothstep(.0,1.3, abs(d-.05)/max(fwidth(d),1e-5)); c = mix(c, vec3(.10,.28,.46)*(1.+uNight*2.4), e*.55); o = vec4(c, max(a, e*.6)); }`, this.u));
  }
  draw(r, cam) { if (!this.sim) return; this.u.uH.value = this.sim.h[0].texture; this.u.uF.value = this.sim.f[0].texture; super.draw(r, cam); }
}
