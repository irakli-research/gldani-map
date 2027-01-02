// Light between the buildings. Once per change of sun or weather it works out, on a coarse grid over the whole board, how
// much sky each place sees and from which side, and what the sunlit ground and walls around it throw back. Drawing a frame
// then only reads the result, so the light is directional everywhere and costs a few texture reads.
import * as THREE from 'three';
import { U, HEAD, LIGHT, pass, plain, QUAD, tier } from './common.js';

const T0 = '#define TIER 0\n';
const FLAT = { depthTest: false, depthWrite: false }, H16 = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const TILES = 14;
/** Height above which the sun is seen, for every place: the outline of shadows without a shadow map */
const REACH = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uH; uniform vec3 uL; uniform vec2 uSz; uniform float uC;
void main(){ vec2 d = normalize(uL.xy+1e-5); float sl = uL.z/max(length(uL.xy),1e-4), m = -1e3; for (int i = 1; i < 44; i++) { float r = float(i)*uC*(.55+float(i)*.012); vec2 q = vUv+d*r/uSz; if (max(abs(q.x-.5),abs(q.y-.5)) > .5) break; m = max(m, textureLod(uH,q,0.).g-sl*r); if (sl*r > 95.) break; } o = vec4(m,0.,0.,1.); }`;
/** Light leaving the ground and the roofs */
const GLOW = `${T0}${HEAD}${LIGHT} in vec2 vUv; out vec4 o; uniform sampler2D uTop, uReach, uMapG; void main(){ vec2 h = texture(uHgt,vUv).rg; float z = h.g, roof = smoothstep(1.5,3.,h.g-h.r), lit = smoothstep(-1.2,1.2,z-texture(uReach,vUv).r); vec4 g = texture(uMapG,vUv); vec3 alb = mix(lawn(srgb(g.rgb),smoothstep(.72,.95,g.a)), vec3(.27,.26,.25), roof); alb = mix(alb, vec3(.8,.83,.87), uSnow*.9);
  vec2 p = uBoard.xy+vUv*uBoard.zw; vec3 e = uSunCol*max(uSunDir.z,0.)*lit+irradiance(vec3(0,0,1))*mix(texture(uAO,vUv).r,1.,roof); vec4 L = texture(uLampT,vUv); e += lampCol(L)*L.r*sqrt(max(1.-dot(L.gb,L.gb)/max(L.r*L.r,1e-5),0.05))*uNight*(1.-roof); o = vec4(alb*e,1.); }`;
/** What surrounds a place at two heights: light from the walls (rgb) and its side, share of the sky and its side */
const ROUND = `${T0}${HEAD}${LIGHT} in vec2 vUv; layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; uniform sampler2D uReach, uCrown; uniform float uC; uniform int uN;
float F(float e){ return .5*e+.25*sin(2.*e); }
void main(){ float lay = step(.5,vUv.y); vec2 q = vec2(vUv.x, vUv.y*2.-lay), h = texture(uHgt,q).rg; float z = h.r+mix(GI0,GI1,lay); bool inside = h.g > z && h.g-h.r > 2.5; vec3 A = vec3(0.); vec2 v = vec2(0.), sv = vec2(0.); float al = 1e-5, sk = 1e-5;
  for (int i = 0; i < uN; i++) { float f = (float(i)+.37)*6.2831853/float(uN); vec2 d = vec2(cos(f),sin(f)); float m = 0., e0 = 0., r = uC*.8, mt = 0., op = 0.; bool in_ = inside;
    for (int k = 0; k < 10; k++, r *= 1.42) { vec2 p = q+d*r/uBoard.zw; if (max(abs(p.x-.5),abs(p.y-.5)) > .5) break; vec2 t = textureLod(uHgt,p,0.).rg; bool wall = t.g-t.r > 2.; if (k < 7) { vec4 cr = textureLod(uCrown,p,0.); float st = (t.r+cr.r*32.-z)/r; if (cr.g > .04 && st > mt) { mt = st; op = cr.g*mix(mix(.2,.5,uSummer),.6,cr.b); } /* a crown is no wall of leaves from the ground up: light passes below it and through its gaps */ } if (in_) { if (!wall || t.g < z) in_ = false; else continue; } float s = (t.g-z)/r; if (s <= m) continue;
      float e1 = atan(s), w = F(e1)-F(e0); vec2 pq = p-d*uC*.9/uBoard.zw; float zb = max(z+r*m,t.r), lit = clamp((t.g-max(zb,textureLod(uReach,pq,0.).r))/max(t.g-zb,.5),0.,1.); vec3 gl = textureLod(uGiG,pq,1.).rgb, L = wall ? vec3(.47,.425,.36)*(uSunCol*max(dot(-d,uSunDir.xy),0.)*lit+irradiance(vec3(-d,0.))*.55+gl*.5) : gl; A += L*w; float l = dot(L,vec3(.3,.59,.11))*w; v += d*l; al += l; m = s; e0 = e1; }
    float w = .785398-F(e0); if (mt > m) { float wt = (F(atan(mt))-F(e0))*op; w -= wt; vec3 Lt = mix(vec3(.13,.11,.09),vec3(.082,.112,.052),uSummer)*(uSunCol*(.25+.55*max(dot(-d,uSunDir.xy),0.))*step(.02,uSunDir.z)+irradiance(vec3(-d,.4))); A += Lt*wt; float l = dot(Lt,vec3(.3,.59,.11))*wt; v += d*l; al += l; } sk += w; sv += d*w; } // crowns of trees hide the sky above the roofs by as much as their leaves are dense, and send the light that falls on their leaves
  float open = clamp(sk/(float(uN)*.785398),0.,1.); open = pow(open,1.06)*(.94+.06*smoothstep(.93,1.,open)); /* ten looks along each line miss houses farther off, as in the sky map (world/fields.js) */ oA = vec4(A*2./float(uN), open); oB = vec4(v/al, sv/sk); }`;

const lum = (c) => 0.3 * c.x + 0.59 * c.y + 0.11 * c.z;
export class Bounce {
  /** hgt: heights (ground, top); map: picture of the whole ground */
  constructor(e, fields, map) {
    this.e = e; const low = !tier.fine, C = (this.C = low ? 6 : 4), [bw, bh] = [U.uBoard.value.z, U.uBoard.value.w], W = (this.W = Math.round(bw / C)), H = (this.H = Math.round(bh / C)), rt = (o) => new THREE.WebGLRenderTarget(W, H * 2, { ...H16, count: 2, ...o });
    this.a = rt(); this.b = rt(); this.reach = new THREE.WebGLRenderTarget(W, H, { ...H16, format: THREE.RedFormat }); this.glow = new THREE.WebGLRenderTarget(W, H, { ...H16, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }); U.uGiG.value = this.glow.texture; U.uGiR.value = this.reach.texture; U.uGiS.value.set(C, H, bw, bh);
    const u = { uH: { value: fields.height }, uL: U.uSunDir, uSz: { value: new THREE.Vector2(bw, bh) }, uC: { value: C }, uReach: { value: this.reach.texture }, uMapG: { value: map }, uCrown: { value: fields.crown }, uN: { value: low ? 12 : 16 } };
    this.mReach = plain(QUAD, REACH, u, FLAT); this.mGlow = plain(QUAD, GLOW, { ...U, ...u }, FLAT); this.mRound = plain(QUAD, ROUND, { ...U, ...u }, FLAT); this.key = ''; this.tile = -1; /* c: what was finished last while the day plays, left: in how many pictures it is fully shown */ this.c = null; this.left = 0; this.soft = this.odd = false;
  }
  /** What the result depends on, rounded so that it changes only when the picture would */
  state() { const s = U.uSunDir.value, c = U.uSunCol.value, h = U.uSH.value[0], q = (v) => (v > 1e-5 ? Math.round(Math.log(v) * 14) : -999); return [s.x * 110, s.y * 110, s.z * 110].map(Math.round).join() + [c.x, c.y, c.z, h.x, h.z].map(q).join() + Math.round(U.uSnow.value * 8) + Math.round(U.uNight.value * 12) + Math.round(U.uSummer.value * 6); }
  /** How much the sun outshines the sky: 1 on a clear day, 0 under cloud and at night, when a house casts no shadow and hides no bright sky */
  weigh() { const up = this.e.sky.up; U.uGiK.value = up ? Math.min(Math.max((lum(U.uSunCol.value) / Math.max(lum(up), 1e-4) - 0.5) / 2, 0), 1) : 0; }
  /** One picture of a day that plays. The work goes round without a pause, and what is done does not replace what is shown, it is laid over it: a little in each picture, until it is all there when the next round is done. Returns false when everything has settled */
  flow() {
    const { r } = this.e; if (this.tile < 0) { const k = this.state(); if (k !== this.key) { this.key = k; this.tile = 0; } else if (!this.left) return false; }
    if (this.tile >= 0) { this.weigh(); this.odd = !this.odd; if (this.odd) pass(r, this.mReach, this.reach); else pass(r, this.mGlow, this.glow); this.part(); }
    if (this.left) { this.a.scissorTest = false; this.mLay ??= plain(QUAD, 'precision highp float; in vec2 vUv; layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; uniform sampler2D uA, uB; void main(){ oA = texture(uA,vUv); oB = texture(uB,vUv); }', (this.lay = { uA: { value: null }, uB: { value: null } }), { ...FLAT, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor }); this.lay.uA.value = this.c.textures[0]; this.lay.uB.value = this.c.textures[1]; this.mLay.blendAlpha = 1 / this.left--; pass(r, this.mLay, this.a); }
    if (this.tile === TILES) { const t = this.b; this.b = this.c ??= this.a.clone(); this.c = t; this.tile = -1; this.left = TILES; } r.setRenderTarget(null); return true;
  }
  /** One strip of what surrounds each place */
  part() { const t = this.b, h = Math.ceil((this.H * 2) / TILES); t.scissorTest = true; t.scissor.set(0, this.tile * h, this.W, h); pass(this.e.r, this.mRound, t); this.tile++; }
  /** A little of the work per frame; all of it when `now`. Returns true while there is more to do */
  update(now) {
    if (this.e.film) this.soft = true; if (this.soft && !now) { const on = this.flow(); if (!on && !this.e.film) { this.soft = false; this.c?.dispose(); this.c = null; } return on; } this.soft = false; this.left = 0;
    const r = this.e.r; if (this.tile < 0) { const k = this.state(); if (k === this.key) return false; now ||= !this.key; this.key = k; this.weigh(); pass(r, this.mReach, this.reach); pass(r, this.mGlow, this.glow); this.tile = 0; if (!now) { r.setRenderTarget(null); return true; } }
    const t = this.b; for (; this.tile < TILES; ) { this.part(); if (!now) break; } r.setRenderTarget(null);
    if (this.tile < TILES) return true; this.tile = -1; this.b = this.a; this.a = t; U.uGiA.value = t.textures[0]; U.uGiB.value = t.textures[1]; return now ? this.state() !== this.key : true;
  }
}
