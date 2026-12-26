// Frosted glass for the marks. The finished picture is taken once more, small and strongly blurred, and shows through rounded plates that lie on the
// screen. All sizes are in CSS pixels, so the frost looks the same on every display. The writing on the plates is drawn by ui/marks.js.
import * as THREE from 'three';
import { pass, plain, geometry } from './common.js';

/** Most plates at once; numbers that describe one: x, y, width, height; four corner radii (from the top left, clockwise); how solid, how bright */
const MOST = 160, SOFT = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const VS = `precision highp float; in vec2 position; in vec4 iBox, iRad; in vec2 iLook; out vec2 vP; flat out vec2 vB; flat out vec4 vR; flat out vec2 vL; uniform vec2 uView; void main(){ vec2 h = iBox.zw*.5, p = position*(h+18.); vP = p; vB = h; vR = iRad; vL = iLook; vec2 s = (iBox.xy+h+p)/uView; gl_Position = vec4(s.x*2.-1., 1.-s.y*2., 0., 1.); }`;
const FS = `precision highp float; in vec2 vP; flat in vec2 vB; flat in vec4 vR; flat in vec2 vL; out vec4 o; uniform sampler2D uTex; uniform vec2 uPix; uniform float uNight;
float plate(vec2 p, vec2 b, vec4 r){ r.xy = p.x < 0. ? r.xw : r.yz; float k = p.y < 0. ? r.x : r.y; vec2 q = abs(p)-b+k; return min(max(q.x,q.y),0.)+length(max(q,0.))-k; }
void main(){ float d = plate(vP,vB,vR), px = fwidth(vP.x), in1 = clamp(.5-d/px,0.,1.)*vL.x, s = plate(vP-vec2(0.,3.),vB,vR), sh = .30*exp(-max(s,0.)*.24)*(1.-smoothstep(9.,15.,s))*vL.x;
  vec3 c = texture(uTex, gl_FragCoord.xy*uPix).rgb; float l = dot(c,vec3(.2126,.7152,.0722)); c = max(mix(vec3(l), c, 1.3), 0.);
  vec3 day = mix(c, vec3(1.,.998,.99), .64), night = c*1.12/(1.+1.05*l); night = mix(night, vec3(.78,.85,.92), .17); c = mix(day, night, uNight); // by night bright windows behind the glass are held back, so that white writing stays clear
  float up = 1.-(vP.y+vB.y)/(2.*vB.y); c += (up-.5)*mix(.05,.035,uNight)+vL.y*mix(.10,.09,uNight); // a little more light at the top
  c += smoothstep(2.6,0.,-d)*mix(.10,.07,uNight); c += (fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.022; // the lit edge, and the grain of the frost
  float a = 1.-(1.-in1)*(1.-sh); o = vec4(clamp(c,0.,1.)*in1, a); }`;

export class Glass {
  constructor(e) { this.e = e; }
  make() {
    const n = MOST, at = (this.at = { iBox: new Float32Array(n * 4), iRad: new Float32Array(n * 4), iLook: new Float32Array(n * 2) }); this.u = { uTex: { value: null }, uPix: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2() }, uNight: { value: 0 } };
    this.geo = geometry({ position: [new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2], iBox: [at.iBox, 4, false, true], iRad: [at.iRad, 4, false, true], iLook: [at.iLook, 2, false, true] }, new Uint16Array([0, 1, 2, 0, 2, 3]), null, 1); for (const k in at) this.geo.attributes[k].setUsage(THREE.DynamicDrawUsage);
    const m = new THREE.Mesh(this.geo, plain(VS, FS, this.u, { depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(m); this.cam = new THREE.Camera();
  }
  /** The finished picture at half, a quarter and an eighth of the screen's size, then blurred at the smallest size */
  frost() {
    const { r, post, W, H } = this.e; if (this.W !== W || this.H !== H) { this.W = W; this.H = H; this.t?.forEach((t) => t.dispose()); this.t = [2, 4, 8, 8].map((k) => new THREE.WebGLRenderTarget(Math.max(Math.ceil(W / k), 2), Math.max(Math.ceil(H / k), 2), SOFT)); }
    const [a, b, c, d] = this.t; post.again(a); post.soft(a, b); post.soft(b, c); post.soft(c, d, 1 / c.width, 0); post.soft(d, c, 0, 1 / c.height); this.u.uTex.value = c.texture;
  }
  /** plates: [x, y, w, h, [radii], solid, bright], from the far ones to the near ones. Drawn over the picture that is on the screen */
  draw(plates, night) {
    if (!plates.length && this.at) return; if (!this.at) this.make(); const { r, W, H } = this.e, n = Math.min(plates.length, MOST), { iBox, iRad, iLook } = this.at; plates.slice(-n || 0).forEach(([x, y, w, h, q, a, b], i) => { iBox.set([x, y, w, h], i * 4); iRad.set(q, i * 4); iLook.set([a, b], i * 2); }); if (!n) iLook.fill(0);
    for (const k in this.at) this.geo.attributes[k].needsUpdate = true; this.geo.instanceCount = Math.max(n, 1); this.frost(); const c = r.domElement; this.u.uPix.value.set(1 / c.width, 1 / c.height); this.u.uView.value.set(W, H); this.u.uNight.value = +!!night; r.setRenderTarget(null); r.render(this.scene, this.cam);
  }
}
