// Names that lie on the ground: every street carries its name along its own line, the lakes on the water, in the language of the map.
// They are small light capitals with air between them and no ground of their own, only a soft shade around each letter. Seen at a slant, letters on the ground
// look squeezed; so, as on a real road, they are drawn longer or taller by just as much, and look the same from everywhere. The zoom decides which streets
// are named. The letters are cut from distances to their edge, which keeps them sharp; what stands in front of them hides them, except for a faint trace.
import * as THREE from 'three';
import { material, geometry, U } from '../gfx/common.js';
import { finish } from '../porches/ahead.js';
import { LETTERS, Naming, SLOTS, Sheet, written } from './lettering.js';
export { RANKS, along, bend, edges, spots, tracks, written } from './lettering.js';

/** The letters as a texture */
export class Letters extends Sheet {
  *ink() {
    yield* super.ink(); const [W, H] = this.size; const t = (this.tex = new THREE.DataTexture(this.data, W, H, THREE.RedFormat)); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.unpackAlignment = 1; t.needsUpdate = true; return this;
  }
}

/** iA: middle and half width of a letter in letter sizes, on water or not, its name. uL: letter size, how clear, air between the letters, how much longer they are drawn */
const VS = /* glsl */ `in vec2 position; in vec4 iA, iB; out vec2 vT; out float vA; out vec3 vP; flat out float vWet; uniform vec4 uS[${SLOTS}], uL[${SLOTS}]; uniform vec2 uBox; uniform float uLift; uniform sampler2D uWay;
vec4 way(vec4 S, float s){ float q = clamp(s, 0., S.y-1.001), i = floor(q); int k = int(S.x+i); return mix(texelFetch(uWay,ivec2(k&1023,k>>10),0), texelFetch(uWay,ivec2((k+1)&1023,(k+1)>>10),0), q-i); }
void main(){ int n = int(iA.w); vec4 S = uS[n], L = uL[n]; float turn = sign(S.w), st = abs(S.w), s = S.z+turn*iA.x*L.x*L.w*(1.+L.z)/st, y = (uBox.x+position.y*uBox.y-.35)*L.x, x = (position.x-.5)*2.*iA.y*L.x*L.w;
  vec4 p = way(S,s), a = way(S,s-.6), b = way(S,s+.6); vec2 t = normalize(b.xy-a.xy)*turn; vec3 q = vec3(p.xy+t*x+vec2(-t.y,t.x)*y, p.z+p.w*y*turn+(b.z-a.z)/(1.2*st)*x*turn); float d = length(uCam-q); q.z += .22+d*uLift;
  vA = L.y; vWet = iA.z; vT = iB.xy+position*iB.zw; vP = q; gl_Position = vA < .004 ? vec4(2.,2.,2.,1.) : uVP*vec4(q,1.); }`;
const FS = /* glsl */ `in vec2 vT; in float vA; in vec3 vP; flat in float vWet; out vec4 o; uniform sampler2D uInk; uniform float uK; void main(){ float d = texture(uInk,vT).r, w = clamp(fwidth(d)*.62,.012,.4), f = smoothstep(.47-w,.47+w,d), h = smoothstep(.0,.5,d); h *= h*mix(.60,.68,uNight); float a = f+h*(1.-f); if (a*vA < .008) discard;
  vec3 c = mix(vec3(.010,.014,.018), mix(vec3(1.), vec3(.74,.91,1.), vWet), f/max(a,1e-3))*flat_()*mix(1.75,1.4,uNight); o = vec4(mix(c, fog(c,vP), .6), a*vA*uK); }`;

export class Names extends Naming {
  constructor(w, D) {
    super(w, D); const { e } = w;
    const { P, H } = this.ways(); const way = new THREE.DataTexture(P, 1024, H, THREE.RGBAFormat, THREE.FloatType); way.minFilter = way.magFilter = THREE.NearestFilter; way.generateMipmaps = false; way.needsUpdate = true;
    this.ink = finish(new Letters(this.names.flatMap((q) => [written(q.ka), written(q.en)])).ink()); this.text = new Map(); this.sight = new Map(); const v4s = () => Array.from({ length: SLOTS }, () => new THREE.Vector4(0, 1, 0, 1)); this.u = { uS: { value: v4s() }, uL: { value: v4s() }, uWay: { value: way }, uInk: { value: this.ink.tex }, uBox: { value: new THREE.Vector2(...this.ink.box) }, uLift: { value: 0.0011 } }; for (const q of this.u.uL.value) q.set(1, 0, 0, 0);
    const g = (this.g = geometry({ position: [new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2], iA: [new Float32Array(LETTERS * 4), 4, false, true], iB: [new Float32Array(LETTERS * 4), 4, false, true] }, new Uint16Array([0, 1, 2, 0, 2, 3]), null, 1)); this.A = g.getAttribute('iA'); this.B = g.getAttribute('iB'); this.A.usage = this.B.usage = THREE.DynamicDrawUsage; g.instanceCount = 0; const o = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
    this.trace = { value: 0.3 }; this.m = [e.add(g, material(VS, FS, { ...this.u, uK: { value: 1 } }, o), { order: 19, cull: false }), e.add(g, material(VS, FS, { ...this.u, uK: this.trace }, { ...o, depthFunc: THREE.GreaterDepth }), { order: 24, cull: false })];
  }
  write() { const A = this.A.array, B = this.B.array; let n = 0; for (const q of this.show) for (const [uv, x, h] of q.text.out) { if (n >= LETTERS) break; A.set([x, h, +(q.T.rank === 4), q.slot], n * 4); B.set(uv, n * 4); n++; } this.g.instanceCount = n; for (const a of [this.A, this.B]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
}
void U;
