// The picture that comes down from the drone: through a fisheye lens, over a radio link, off an old tape. One pass over the finished picture of the engine.
import * as THREE from 'three';
import { QUAD, U, pass, plain } from '../gfx/common.js';
import { GLYPH, MOST, Osd, SHEET } from './osd.js';

/** Half the angle from corner to corner that the lens takes in, and how far it opens at full speed */
export const WIDE = (67 * Math.PI) / 180, RUSH = (2.5 * Math.PI) / 180;
/** Most pixels of the picture behind the lens: tape is soft, so a large screen gets its speed from here */
export const PIXELS = 2.8e6;
/** The camera's upright angle in degrees for half an angle to the corner, by the shape of the screen */
export const upright = (half, aspect) => (2 * Math.atan(Math.tan(half) / Math.hypot(1, aspect)) * 180) / Math.PI;
/** Where in the flat picture the lens takes a point from. r: 0 in the middle, 1 in the corner. Equal steps outwards on the screen are equal angles, as in a fisheye */
export const lens = (r, half) => Math.tan(r * half) / Math.tan(half);

const FS = /* glsl */ `precision highp float; precision highp int; in vec2 vUv; out vec4 o; uniform sampler2D uPic, uNoise, uFont, uText;
uniform vec4 uLens; // half the angle to the corner, its tangent, width by height of the screen, colour fringes
uniform vec4 uTape; // seconds, how bad the signal is, how much of all this is seen, lines of the tape
uniform vec4 uGrid; // columns, rows, pixels of a letter
uniform vec2 uRoll; // a slipping picture, the place of the tracking band
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 yiq(vec3 c){ return vec3(dot(c,vec3(.299,.587,.114)), dot(c,vec3(.596,-.274,-.322)), dot(c,vec3(.211,-.523,.312))); }
vec3 rgb(vec3 y){ return vec3(y.x+.956*y.y+.621*y.z, y.x-.272*y.y-.647*y.z, y.x-1.106*y.y+1.703*y.z); }
/** p: from the middle, 1 in the corner */
vec2 bend(vec2 p){ float r = length(p), t = tan(min(r*uLens.x,1.5))/uLens.y; return p*(r > 1e-4 ? t/r : uLens.x/uLens.y); }
/** The letters at a place in pixels from the top left: x the letter, y its dark line, z in colour */
vec3 type(vec2 p){ p -= .5*(vec2(textureSize(uPic,0))-uGrid.xy*uGrid.zw); vec2 c = floor(p/uGrid.zw); if (any(lessThan(c,vec2(0.))) || any(greaterThanEqual(c,uGrid.xy))) return vec3(0.); vec2 t = texelFetch(uText,ivec2(c),0).rg; float i = floor(t.x*255.+.5); if (i < .5) return vec3(0.);
  vec2 g = vec2(${GLYPH.map((v) => v.toFixed(1)).join()}), f = clamp((p/uGrid.zw-c)*g,vec2(.5),g-.5); return vec3(textureLod(uFont,(vec2(mod(i,${SHEET[0]}.),floor(i/${SHEET[0]}.))*g+f)/(g*vec2(${SHEET[0]}.,${SHEET[1]}.)),0.).rg, t.y); }
void main(){ vec2 S = vec2(textureSize(uPic,0)), v = vUv; float bad = uTape.y, k = uTape.z, T = floor(uTape.x*30.), line = floor(v.y*uTape.w), px = 1./S.x;
  // the tape: every line starts a little early or late, a band of bad tracking wanders up, the foot of the picture is torn where the heads change over
  float jit = (h1(vec2(line,T))-.5)*.0009+sin(v.y*9.+uTape.x*2.3)*.0005, band = exp(-pow((v.y-uRoll.y)*26.,2.)), foot = smoothstep(.022,.0,v.y), n0 = texture(uNoise,vec2(T*.137,v.y*.35+T*.31)).b-.5, n1 = texture(uNoise,vec2(T*.071+.3,v.y*3.1)).g-.5;
  float slip = jit+band*(n1*.030+.004)+foot*(.05*n0+.03)+bad*bad*(n0*.34+n1*.10)+bad*jit*9.; v.x += slip*k; v.y = fract(v.y+uRoll.x*k);
  vec2 A = vec2(uLens.z,1.)/length(vec2(uLens.z,1.)), p = (v*2.-1.)*A; float r = length(p), fr = uLens.w*r*r*(1.+3.*bad);
  // each colour takes its own way through the glass
  vec2 ur = .5+.5*bend(p*(1.+fr))/A, ug = .5+.5*bend(p)/A, ub = .5+.5*bend(p*(1.-fr))/A; vec3 m = texture(uPic,ug).rgb, c = vec3(texture(uPic,ur).r, m.g, texture(uPic,ub).b);
  // tape keeps outlines well and colour badly: colour is taken from a wide strip and comes late
  vec2 w = vec2(S.y*.0052*px*uLens.x/uLens.y*1.6,0.); vec3 s = (texture(uPic,ug-w*.4,2.2).rgb+texture(uPic,ug-w*1.5,2.2).rgb+texture(uPic,ug-w*2.7,2.4).rgb)/3., Y = yiq(c), W = yiq(s); vec3 q = Y; m = yiq(m); q.yz = mix(m.yz,W.yz,.74*k)+(Y.yz-m.yz)*.9; /* the fringes of the lens stay as they are */ q.x += clamp((Y.x-W.x)*.42,-.10,.12)*k;
  float dark = 1.-q.x; vec3 clean = c; q.x = .045+.93*q.x; q.yz = q.yz*1.06+vec2(.006,.010)*dark; q.x *= 1.-.50*smoothstep(.42,1.05,r);
  // letters are laid over the picture before it goes on the tape: not bent by the lens, but smeared with everything else
  vec2 at = vec2(v.x,1.-v.y)*S; vec3 L = type(at); float late = type(at-vec2(uGrid.z*.16,0.)).x; q.x = mix(q.x,q.x*.22,L.y); q.yz *= 1.-.8*L.y; float rim = smoothstep(1.,.955,r); q *= rim; q.x = mix(q.x+late*.10,L.z > .5 ? .40 : .93,L.x); q.yz = mix(q.yz,L.z > .5 ? vec2(.52,.20) : vec2(0.),L.x);
  // grain, lines, short white streaks where the tape has lost its coat
  vec2 g = gl_FragCoord.xy/max(S.y/620.,1.); float n = texture(uNoise,(floor(g*vec2(.55,1.))+vec2(h1(vec2(T,1.)),h1(vec2(T,2.)))*256.)/256.).b-.5, hue = texture(uNoise,vec2(g.x*.0016+T*.23,line*.031+T*.61)).g-.5; q.x += n*(.06+.07*dark)*(1.+6.*bad+7.*band); q.yz += hue*vec2(.024,.030)*(1.+9.*bad);
  float d = h1(vec2(line*1.7,T+9.)), x0 = h1(vec2(line,T+3.)), on = step(.9988-.03*bad-.12*band,d); q.x += on*step(x0,v.x)*exp(-(v.x-x0)*24.)*.55; float per = max(floor(S.y/360.+.5),2.); q.x *= 1.-.075*(.5+.5*cos(6.28318*gl_FragCoord.y/per))*step(2.5,per)-.05*step(per,2.5)*mod(gl_FragCoord.y,2.);
  // static: what is left when the signal is gone
  float snow = h1(floor(g*vec2(.5,1.))+T*17.3), lost = clamp(bad*1.35-.35+(texture(uNoise,vec2(T*.19,v.y*1.3)).r-.5)*bad*1.6,0.,1.); q.x = mix(q.x,snow*snow*.85,lost); q.yz *= 1.-lost; q.x += foot*.10*snow;
  c = clamp(rgb(q),0.,1.); o = vec4(mix(clean,c,k),1.); }`;

export class Feed {
  constructor(e) { this.e = e; this.live = false; this.k = 0; this.bad = 0; this.half = 0.5; this.band = -1; this.next = 6; this.osd = null; this.mat = null; }
  make() {
    this.osd = new Osd(); this.u = { uPic: { value: null }, uNoise: U.uNoise, uFont: { value: this.osd.font }, uText: { value: this.osd.text }, uLens: { value: new THREE.Vector4(1, 1, 1, 0.0075) }, uTape: { value: new THREE.Vector4() }, uGrid: { value: new THREE.Vector4() }, uRoll: { value: new THREE.Vector2(0, -1) } }; this.mat = plain(QUAD, FS, this.u, { depthTest: false, depthWrite: false });
    // its shader is built aside, so that the glide to the drone does not stop for it
    const s = (this.stage = new THREE.Scene()), m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 2)), this.mat); m.frustumCulled = false; s.add(m); try { this.e.r.compile(s, this.e.cam); } catch { /* it is built when first drawn */ }
  }
  get ready() { if (!this.mat) return false; const p = this.e.r.properties.get(this.mat).currentProgram; return !p || p.isReady(); }
  on() { if (!this.mat) this.make(); this.want = true; }
  /** The picture is given back to the map; the memory goes once the last of it is gone */
  off() { this.want = false; }
  /** t: milliseconds; dt: seconds; k: how much of it is seen; bad: how bad the signal is, 0 to 1 */
  set(t, dt, k, bad, calm) {
    this.k = k; this.bad = bad; const was = this.live; this.live = k > 0.001 && this.ready; if (was && !this.live) { this.rt?.dispose(); this.rt = null; } if (!this.live) return; const { u, e } = this;
    this.next -= dt; if (this.next < 0 && !calm) { this.band = -0.15; this.next = 9 + Math.random() * 14; } if (this.band > -1) { this.band += dt * 0.42; if (this.band > 1.2) this.band = -1; } u.uRoll.value.set(bad > 0.8 && !calm ? (t * 0.0011) % 1 : 0, this.band);
    const a = e.cam.aspect, half = Math.atan(Math.tan((e.cam.fov * Math.PI) / 360) * Math.hypot(1, a)); u.uLens.value.set(half, Math.tan(half), a, 0.0075); u.uTape.value.set(calm ? 1 : (t / 1000) % 600, bad, k, 486);
  }
  /** Cells for a screen of W by H: letters of about 1/36 of its height, never too small to read */
  grid(W, H) { const h = Math.min(Math.max(Math.min(H / 27, W / 24), 19), 34), w = (h * GLYPH[0]) / GLYPH[1]; this.cell = [w, h]; this.osd.size(Math.min(Math.floor((W - 24) / w), MOST[0]), Math.min(Math.floor((H - 16) / h), MOST[1])); return this.osd; }
  /** Where the engine puts its finished picture while the feed is on */
  target(w, h) { if (this.rt && this.rt.width === w && this.rt.height === h) return this.rt; this.rt?.dispose(); return (this.rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 })); }
  draw(r) { const { osd, u, e } = this; osd.send(); u.uPic.value = this.rt.texture; u.uGrid.value.set(osd.cols, osd.rows, this.cell[0] * e.dpr, this.cell[1] * e.dpr); pass(r, this.mat, null); }
}
