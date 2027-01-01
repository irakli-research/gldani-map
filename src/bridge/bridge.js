// Surfaces and light of the bridge building: painted plaster, bare concrete, windows, the gallery's lamps, the letters on the roof.
import { GRAIN } from '../gfx/grainGL.js';
import * as THREE from 'three';
import { once, tier } from '../gfx/common.js';
import { S } from './form.js';
import { SHEET, paint } from './mural.js';

const box = ({ at: [l, t, w, h], of: [x0, x1, z0, z1] }) => [w / (x1 - x0) / SHEET.w, h / (z1 - z0) / SHEET.h, (l - (x0 * w) / (x1 - x0)) / SHEET.w, (t + (z1 * h) / (z1 - z0)) / SHEET.h].map((v) => v.toFixed(7)).join(), W = box(SHEET.wall), O = box(SHEET.owl), o = SHEET.owl.of;
export const DEPTH = /* glsl */ `precision mediump float; flat in vec4 vC; in vec2 vUv; in vec3 vL; out vec4 o; uniform highp float uSummer; void main(){ int m = int(vC.a+.5); if (m == ${S.neon}) discard; if (m == ${S.leaf}) { vec2 q = abs(vUv*2.-1.); if (q.x+q.y > 1. || uSummer < .3) discard; } o = vec4(1.); }`;
export const FS = /* glsl */ `in vec3 vP, vN, vL; in vec2 vUv; flat in vec4 vC, vB, vE; out vec4 o; uniform float uSel, uMe, uDim; uniform vec3 uSelCol; uniform vec4 uTint; uniform sampler2D uArt;
const vec4 WALL = vec4(${W}), NEAR = vec4(${O});
void main(){ int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam), alb = srgb(vC.rgb), em = vec3(0.); if (dot(n,v) > 0.) n = -n; float d = length(vP-uCam), rough = .92, metal = 0., ao = 1., in1 = 0., on = smoothstep(.1,.4,uNight), lit = on*smoothstep(.03,.12,uLit); vec2 w = abs(n.y) > .5 ? vL.xz : abs(n.x) > .5 ? vL.yz : vL.xy;
  bool wall = m == ${S.plaster} || m == ${S.concrete} || m == ${S.brick} || m == ${S.felt} || m == ${S.dark}; if (wall) { ao = vUv.x; in1 = vUv.y; }
  if (m == ${S.mural}) { vec2 a = dFdx(vUv), b = dFdy(vUv), q = vUv; bool c = q.x > ${(o[0] + 0.1).toFixed(2)} && q.x < ${(o[1] - 0.1).toFixed(2)} && q.y > ${(o[2] + 0.05).toFixed(2)} && q.y < ${(o[3] - 0.05).toFixed(2)}; vec4 K = c ? NEAR : WALL; vec2 k = vec2(K.x,-K.y); alb = srgb(textureGrad(uArt, q*k+K.zw, a*k, b*k).rgb); alb *= .92+.16*noise(q*.31).g; ao = q.y < 7.4 ? .92 : 1.; rough = .88; }
  else if (m == ${S.plaster}) { float a = noise(w*.13+.3).g, b = noise(vec2(w.x*.9,w.y*.045)).b; alb *= (.80+.34*a)*(.90+.18*b)*(.94+.12*noise(w*1.7).b)*coarse(n, vP, ${GRAIN.plaster}., 2., .85, .5); }
  else if (m == ${S.concrete}) { float a = noise(w*.11).g, b = noise(vec2(w.x*.7,w.y*.04)+.4).b, e = noise(w*.9).b, f = abs(n.z) > .5 ? 1. : smoothstep(0.,.03+fwidth(w.y),abs(fract(w.y/1.21+.13)-.5)*1.21); alb *= (.70+.5*a)*(.82+.3*b)*coarse(n, vP, ${GRAIN.concrete}., 2.3, .9, .6)*(.88+.24*e)*mix(.86,1.,f); }
  else if (m == ${S.brick}) { vec2 q = w/vec2(.42,.2); float r = floor(q.y); q.x += .5*mod(r,2.); vec2 f = abs(fract(q)-.5), e = fwidth(q); float g = min(smoothstep(0.,.08+e.x,.5-f.x),smoothstep(0.,.12+e.y,.5-f.y)); alb *= mix(.62,1.,g)*(.78+.4*hash2(vec2(floor(q.x),r)))*(.75+.4*noise(w*.13).g); }
  else if (m == ${S.felt}) { float a = noise(vL.xy*.07).g, b = noise(vL.xy*.6).b, s = smoothstep(.02,.05+fwidth(vL.y),abs(fract(vL.y)-.5)); alb *= (.7+.5*a)*(.85+.25*b)*mix(.85,1.,s); }
  else if (m == ${S.grass}) { float a = noise(vP.xy*.17).g, b = noise(vP.xy*1.3).b; alb = mix(srgb(vec3(142.,128.,88.)/255.), alb, uSummer)*(.6+.55*a)*(.7+.6*b); }
  else if (m == ${S.metal}) { rough = .5; metal = .1; }
  else if (m == ${S.picture}) { alb = srgb(texture(uArt,vUv).rgb); rough = .5; }
  else if (m == ${S.dark}) { alb = vec3(.012); ao = .3; in1 = 0.; }
  else if (m == ${S.cloth}) rough = .8;
  else if (m == ${S.leaf}) { vec2 q = abs(vUv*2.-1.); if (q.x+q.y > 1. || hash2(floor(vL.xy*9.)) > uSummer*1.6-.1) discard; alb *= .7+.6*hash1(floor(vL.z*7.)+vC.r); rough = .6; }
  if (m == ${S.neon}) { float k = texture(uArt,vUv).r; if (k < .45) discard; o = vec4(fog(alb*(irradiance(n)+uSunCol*max(dot(n,uSunDir),0.)*sunShadow(vP,n))*k*.9+vec3(1.,.09,.07)*on*2.6*k,vP),1.); return; }
  if (m == ${S.lamp}) { o = vec4(fog(alb*irradiance(vec3(0,0,1))*.25*ao+vec3(1.,.78,.48)*on*4.5,vP),1.); return; }
  float sun = sunShadow(vP,n);
  if (m == ${S.grid}) { // frames, and behind them glass, a curtain or a dark room, at night some with the light on
    float id = floor(vUv.x/8.+.001), h = hash1(id*1.7+uMe), h2 = hash1(id*3.1+7.); vec2 c = vec2(vUv.x-id*8.,vUv.y), f = fract(c), e = min(f,1.-f), fw = fwidth(vUv); float bar = min(smoothstep(.055+fw.x,.055-fw.x*.2,e.x)+smoothstep(.05+fw.y,.05-fw.y*.2,e.y),1.); bar = mix(bar, .22, smoothstep(.25,.7,max(fw.x,fw.y))); vec2 cell = floor(c); float k = hash2(cell+id*5.3);
    vec3 r = reflect(v,n); float fr = .05+.95*pow(1.-min(max(-dot(v,n),0.),1.),5.); vec3 sky = mix(uGroundCol*.6, skyAt(vec3(r.xy,abs(r.z)+.02),1.), smoothstep(-.06,.12,r.z)); bool round_ = vL.z > 13. && vL.z < 14.4 && vC.b > .84; vec3 cur = round_ ? srgb(vec3(.30,.42,.68)) : mix(srgb(vec3(.78,.75,.68)), srgb(vec3(.55,.60,.62)), step(.5,h2)); float drawn = round_ ? step(k,.72) : step(h,.45)*step(.25,abs(f.x-.5)+.3*k); drawn *= .75+.25*sin(vUv.x*46.); vec3 in_ = irradiance(n);
    vec3 g = mix(in_*.016, cur*in_*.30, drawn), hot = mix(vec3(1.,.72,.42), vec3(.86,.94,1.), step(.72,h2)); bool open_ = hash1(id*9.7+uMe*3.) < .12+.55*uLit; if (open_) g += hot*lit*mix(.55,.30,drawn)*(.65+.5*k)*(.7+.4*f.y); g += sky*fr+uSunCol*sun*pow(max(dot(n,normalize(uSunDir-v)),0.),500.)*3.;
    vec3 a = shade(alb,n,vP,.55,0.,.9,sun); o = vec4(fog(mix(g,a,bar),vP),soft_); vec3 q = o.rgb; float hi = uMe == uSel ? .34 : 0.; if (hi > 0.) o.rgb = mix(q, uSelCol*(dot(q,vec3(.33))*1.5+.04*flat_()), hi); return; }
  alb *= 1.-.2*uWet*step(.5,ao); if (ao > .6) alb = snowy(alb,n.z,vP.xy,rough); if (uTint.a > 0.) alb = mix(alb, srgb(uTint.rgb)*(.75+dot(alb,vec3(.5))), uTint.a);
  vec3 c = shade(alb,n,vP,rough,metal,ao,sun)+em; if (in1 > 0.) c += alb*vec3(1.,.74,.44)*on*in1*(.10+.30*pow(.5+.5*cos((vL.x-.6)*1.0579),2.)); if (m == ${S.leaf} || m == ${S.cloth}) c += alb*uSunCol*sun*max(-dot(n,uSunDir),0.)*.5;
  if (uDim > 0.) c = mix(c, vec3(dot(c,vec3(.3,.6,.1)))*.6, uDim*(1.-uTint.a)); float hi = uMe == uSel ? .34 : 0.; if (hi > 0.) { float e = pow(1.-abs(dot(v,n)),2.), am = flat_()*1.3; c = mix(c, uSelCol*(dot(c,vec3(.33))*1.5+.04*am), hi)+uSelCol*e*hi*.25*am; }
  o = vec4(fog(c,vP),soft_); }`;

/** The sheet of drawings: plain at first, painted when someone comes near */
export class Art {
  constructor(fine) { this.k = fine ? 1 : 0.5; const t = new THREE.DataTexture(new Uint8Array([150, 190, 170, 255]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; this.u = { uArt: { value: t } }; this.ready = !globalThis.document?.fonts?.load; globalThis.document?.fonts?.load?.('700 40px "Noto Sans Georgian"', 'დAa').catch(() => 0).then(() => { this.ready = true; }); }
  near(d) { if (this.done || !this.ready || d > (tier.lean ? 500 : 1500)) return false; this.draw(); return true; }
  draw() { this.done = true; const c = paint((w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), this.k), t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; once(t); const old = this.u.uArt.value; this.u.uArt.value = t; old.dispose(); }
}
