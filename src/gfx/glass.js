// Liquid glass for the marks. The finished picture is taken once more, small and strongly blurred, and shows through rounded plates that lie on the
// screen. All sizes are in CSS pixels, so the frost looks the same on every display. The writing on the plates is drawn by ui/marks.js.
import * as THREE from 'three';
import { pass, plain, geometry } from './common.js';

/** Most plates at once; numbers that describe one: x, y, width, height; four corner radii (from the top left, clockwise); how solid, how bright */
const MOST = 160, SOFT = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const VS = `precision highp float; in vec2 position; in vec4 iBox, iRad; in vec2 iLook; out vec2 vP; flat out vec2 vB; flat out vec4 vR; flat out vec2 vL; uniform vec2 uView; void main(){ vec2 h = iBox.zw*.5, p = position*(h+18.); vP = p; vB = h; vR = iRad; vL = iLook; vec2 s = (iBox.xy+h+p)/uView; gl_Position = vec4(s.x*2.-1., 1.-s.y*2., 0., 1.); }`;
/** The plate is a drop of glass, thick in the middle and round at the rim. In the middle the picture behind it is only frost; towards the rim it is
    clearer and bent, as a lens bends it, each colour a little differently. uTurn: where the light comes from, so its gleam slides along the rim as the map turns */
const FS = `precision highp float; in vec2 vP; flat in vec2 vB; flat in vec4 vR; flat in vec2 vL; out vec4 o; uniform sampler2D uTex, uMid; uniform vec2 uPix, uView; uniform float uNight, uTurn;
float plate(vec2 p, vec2 b, vec4 r){ r.xy = p.x < 0. ? r.xw : r.yz; float k = p.y < 0. ? r.x : r.y; vec2 q = abs(p)-b+k; return min(max(q.x,q.y),0.)+length(max(q,0.))-k; }
vec3 bent(sampler2D t, vec2 u, vec2 by){ return vec3(texture(t,u+by*.86).r, texture(t,u+by).g, texture(t,u+by*1.16).b); }
void main(){ float d = plate(vP,vB,vR), px = fwidth(vP.x), in1 = clamp(.5-d/px,0.,1.)*vL.x, s = plate(vP-vec2(0.,3.),vB,vR), sh = .30*exp(-max(s,0.)*.24)*(1.-smoothstep(9.,15.,s))*vL.x; if (in1 < .002) { o = vec4(0.,0.,0.,sh); return; }
  vec4 q = vec4(6.); vec2 n = vec2(plate(vP+vec2(.6,0.),vB,q)-plate(vP-vec2(.6,0.),vB,q), plate(vP+vec2(0.,.6),vB,q)-plate(vP-vec2(0.,.6),vB,q)); n /= max(length(n),1e-3);
  float band = min(12., vB.y*.8), t = clamp(1.+d/band,0.,1.), lens = t*t*t, near = smoothstep(.15,.95,t); vec2 u = gl_FragCoord.xy*uPix, by = (-n*lens*min(46.,vB.y*2.3)-vP*.16*(1.-t))/uView*vec2(1.,-1.);
  vec3 c = mix(bent(uTex,u,by), bent(uMid,u,by), .30+.62*near); float l = dot(c,vec3(.2126,.7152,.0722)); c = max(mix(vec3(l), c, 1.6), 0.);
  vec3 day = mix(c, vec3(1.,.998,.99), mix(.47,.15,near)), night = c*1.15/(1.+1.05*l); night = mix(night, vec3(.74,.84,.94), mix(.11,.05,near)); c = mix(day, night, uNight); // by night bright windows behind the glass are held back, so that white writing stays clear
  vec2 L = vec2(cos(uTurn),sin(uTurn)); float f = dot(n,L), up = 1.-(vP.y+vB.y)/(2.*vB.y); c += (up-.5)*mix(.06,.05,uNight)+vL.y*mix(.10,.09,uNight); // a little more light at the top
  c += t*t*max(f,0.)*mix(.20,.14,uNight)-t*t*max(-f,0.)*mix(.12,.05,uNight); c += smoothstep(2.4,.4,-d)*pow(abs(f),2.5)*mix(.30,.42,uNight); // the round rim: light on one side, shade on the other, a gleam on both
  c += (fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.02; float a = 1.-(1.-in1)*(1.-sh); o = vec4(clamp(c,0.,1.)*in1, a); }`;

export class Glass {
  constructor(e) { this.e = e; }
  make() {
    const n = MOST, at = (this.at = { iBox: new Float32Array(n * 4), iRad: new Float32Array(n * 4), iLook: new Float32Array(n * 2) }); this.u = { uTex: { value: null }, uMid: { value: null }, uTurn: { value: 0 }, uPix: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2() }, uNight: { value: 0 } };
    this.geo = geometry({ position: [new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2], iBox: [at.iBox, 4, false, true], iRad: [at.iRad, 4, false, true], iLook: [at.iLook, 2, false, true] }, new Uint16Array([0, 1, 2, 0, 2, 3]), null, 1); for (const k in at) this.geo.attributes[k].setUsage(THREE.DynamicDrawUsage);
    const m = new THREE.Mesh(this.geo, plain(VS, FS, this.u, { depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(m); this.cam = new THREE.Camera();
  }
  /** The finished picture at half, a quarter and an eighth of the screen's size, then blurred at the smallest size */
  frost() {
    const { r, post, W, H } = this.e; if (this.W !== W || this.H !== H) { this.W = W; this.H = H; this.t?.forEach((t) => t.dispose()); this.t = [2, 4, 8, 8].map((k) => new THREE.WebGLRenderTarget(Math.max(Math.ceil(W / k), 2), Math.max(Math.ceil(H / k), 2), SOFT)); }
    const [a, b, c, d] = this.t; post.again(a); post.soft(a, b); post.soft(b, c); post.soft(c, d, 1 / c.width, 0); post.soft(d, c, 0, 1 / c.height); this.u.uTex.value = c.texture; this.u.uMid.value = b.texture;
  }
  /** plates: [x, y, w, h, [radii], solid, bright], from the far ones to the near ones, turn: where the light comes from. Drawn over the picture that is on the screen, or in a target of any size that holds the same picture */
  draw(plates, night, turn = 0, to = null) {
    if (!plates.length && this.at) return; if (!this.at) this.make(); const { r, W, H } = this.e, n = Math.min(plates.length, MOST), { iBox, iRad, iLook } = this.at, o = plates.length - n; let moved = n !== this.n; this.n = n; const put = (A, j, v) => { const was = A[j]; A[j] = v; if (A[j] !== was) moved = true; };
    // the nearest ones if there are too many. A view at rest hands over the same plates again and again: they are sent to the graphics card only when a number has changed (this.fresh stays until they have been drawn)
    for (let i = 0; i < n; i++) { const p = plates[o + i], q = p[4], j = i * 4; put(iBox, j, p[0]); put(iBox, j + 1, p[1]); put(iBox, j + 2, p[2]); put(iBox, j + 3, p[3]); for (let k = 0; k < q.length; k++) put(iRad, j + k, q[k]); put(iLook, i * 2, p[5]); put(iLook, i * 2 + 1, p[6]); } if (!n) iLook.fill(0);
    if (moved) this.fresh = true; if (this.fresh) for (const k in this.at) this.geo.attributes[k].needsUpdate = true; this.geo.instanceCount = Math.max(n, 1); this.frost(); const c = to || r.domElement; this.u.uPix.value.set(1 / c.width, 1 / c.height); this.u.uView.value.set(W, H); this.u.uNight.value = +!!night; this.u.uTurn.value = turn; r.setRenderTarget(to); r.render(this.scene, this.cam); if (to) r.setRenderTarget(null); this.fresh = false;
  }
}
