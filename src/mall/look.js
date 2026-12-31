// Surfaces and light of the buildings by the mall: metal panels with their joints, coated glass, rubble stone, tiles, wood, lit letters.
import { GRAIN } from '../gfx/grainGL.js';
import * as THREE from 'three';
import { once, tier } from '../gfx/common.js';
import { GLASS } from '../world/facadeGL.js';
import { S } from './front.js';
import { paint } from './sheet.js';

export const DEPTH = /* glsl */ `precision mediump float; flat in vec4 vC; out vec4 o; void main(){ if (mod(floor(vC.a+.5),64.) == ${S.letter}.) discard; o = vec4(1.); }`;
/** The shader of these surfaces. A picture is a sign with a light of its own (white corners) or paint on a wall, which only the lamps of the street light up (black corners). A building may bring its own: head (functions), first (surfaces with light of their own), more (surfaces lit like the rest), glow (light added at the end) */
export const surfaces = ({ head = '', first = '', more = '', glow = '', lit = '1.15', shown = '.55' } = {}) => /* glsl */ `in vec3 vP, vN, vL; in vec2 vUv; flat in vec4 vC, vB, vE; out vec4 o; uniform float uSel, uMe, uDim; uniform vec3 uSelCol; uniform vec4 uTint; uniform sampler2D uSheet;
${GLASS}${head}
/** 1 on the joints of a grid with cells s and joints 2w wide; far away it fades to their share of the surface */
float grid(vec2 q, vec2 s, float w){ vec2 b = s*.5-abs(fract(q/s)-.5)*s, e = fwidth(q)+1e-4; vec2 j = (1.-smoothstep(vec2(w),w+e,b))*min(vec2(1.),2.*w/e+.12); return max(j.x,j.y); }
vec3 mark(vec3 c, vec3 v, vec3 n){ if (uDim > 0.) c = mix(c, vec3(dot(c,vec3(.3,.6,.1)))*.6, uDim*(1.-uTint.a)); float hi = uMe == uSel ? .34 : 0.; if (hi > 0.) { float e = pow(clamp(1.-abs(dot(v,n)),0.,1.),2.), am = flat_()*1.3; c = mix(c, uSelCol*(dot(c,vec3(.33))*1.5+.04*am), hi)+uSelCol*e*hi*.25*am; } return c; }
void main(){ int k = int(vC.a+.5), m = k&63; float ao = pow(.62,float(k>>6)); vec3 n = normalize(vN), v = normalize(vP-uCam), alb = srgb(vC.rgb); if (dot(n,v) > 0.) n = -n; float d = length(vP-uCam), near = 1.-smoothstep(30.,140.,d), rough = .85, metal = 0., on = smoothstep(.1,.4,uNight); vec2 q = vUv;
  if (m == ${S.letter}) { float a = texture(uSheet,q).a; if (a < mix(.5,.3,smoothstep(60.,300.,d))) discard; float sun = sunShadow(vP,n); vec3 c = shade(alb,n,vP,.5,0.,1.,sun)+(alb*1.5+.03)*on*${lit}*ao; o = vec4(fog(mark(c,v,n),vP),soft_); return; }
  if (m == ${S.lamp}) { o = vec4(fog(alb*(uSunCol*.10+irradiance(vec3(0,0,1))*.9)*ao+vec3(1.,.86,.66)*on*4.,vP),1.); return; }
  ${first}
  float sun = sunShadow(vP,n); float base = mix(groundAO(vP.xy+n.xy*1.6),1.,smoothstep(0.,14.,vL.z)*.8); ao *= base;
  if (m == ${S.glass} || m == ${S.glassDark} || m == ${S.shop} || m == ${S.coated}) {
    bool shop = m == ${S.shop}; vec2 s = m == ${S.glass} ? vec2(1.1,1.95) : shop ? vec2(1.6,2.7) : vec2(1.5,2.2), c = floor(q), f = fract(q), fw = fwidth(q), w = vec2(shop ? .05 : .035)/s; vec3 id = vec3(hash2(c+uMe*.37),hash2(c+5.3),hash2(c+9.1)), T = vec3(-n.y,n.x,0.), tint = srgb(vC.rgb);
    float bar = max(1.-smoothstep(w.x,w.x+fw.x,min(f.x,1.-f.x)), 1.-smoothstep(w.y,w.y+fw.y,min(f.y,1.-f.y))); bar = mix(bar, min(2.*(w.x+w.y),1.), smoothstep(.3,.8,max(fw.x,fw.y))); float lit = shop ? on*(uLit > .1 ? 1. : .25) : on*step(1.-uLit*.9,id.y);
    vec3 r = reflect(v,normalize(n+(id-.5)*vec3(.025,.025,.03)+(noise(vP.xz*.35+vP.y*.2).rgb-.5)*.02)); vec3 e = mix(uGroundCol*1.2+irradiance(vec3(r.xy,0.))*.10, skyOver(r,vP,1.2), smoothstep(-.05,.14,r.z+.05*noise(r.xy*.35).r)); float mir = shop ? .30-.24*on : m == ${S.coated} ? .46 : .36;
    vec3 g = glass(vP,n,v,(f-.5)*s,s,T,shop ? id : id*vec3(.6,1.,1.),lit,shop ? 1. : 0.,sun,ao); g = mix(g*(shop ? vec3(1.) : mix(vec3(1.),tint*2.2,.75)), e*mix(vec3(1.),tint*2.4,.8)*(.45+.55*ao), mir); if (!shop && sun > 0.) g += glint(reflect(v,normalize(n+T*((id.x-.5)*.05+(f.x-.5)*.03)+vec3(0.,0.,(id.z-.5)*.02))),sun)*.35;
    vec3 fr = m == ${S.glass} ? vec3(.72,.74,.74) : vec3(.045,.048,.052); o = vec4(fog(mark(mix(g,shade(fr,n,vP,.45,0.,ao,sun),bar),v,n),vP),soft_); return; }
  if (m == ${S.long} || m == ${S.tall}) { vec2 s = m == ${S.long} ? vec2(3.2,1.02) : vec2(1.02,3.4), c = floor(q/s); float h = hash2(c+3.), j = grid(q,s,.014); vec4 a = noise(q*.045+.2); alb *= (.965+.07*h)*(.93+.14*a.g); alb *= 1.-.10*smoothstep(.5,.9,noise(vec2(q.x*.5,q.y*.03)).g); alb *= 1.-.62*j; n = normalize(n+(vec3(h,hash1(h*91.),hash1(h*37.))-.5)*.022); rough = .36; metal = .12; }
  else if (m == ${S.wood}) { float g = noise(vec2(q.x*.35,q.y*6.)+floor(q.y/.2)*.37).b; alb *= (.72+.5*g)*(.9+.2*noise(q*.4).g); rough = .7; }
  else if (m == ${S.stone}) { vec2 p = q/vec2(.62,.5); p += (noise(q*.23).rg-.5)*.7; vec2 c = floor(p), f = p-c; float a = 9., b = 9.; vec2 w = vec2(0.); for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 z = vec2(i,j), h = vec2(hash2(c+z),hash2(c+z+17.3)); float e = length(z+h*.86-f); if (e < a) { b = a; a = e; w = c+z; } else b = min(b,e); }
    float h = hash2(w+4.1), t = hash2(w+8.7), g = noise(q*1.3+h*5.).b, e = b-a, fw = fwidth(p.x)+fwidth(p.y); vec3 st = h < .15 ? vec3(.36,.30,.18) : h < .24 ? vec3(.31,.22,.15) : mix(vec3(.20,.20,.195),vec3(.36,.355,.34),t); alb = st*(.75+.5*g)*mix(1.,.34,(1.-smoothstep(.03,.09+fw,e))*(1.-smoothstep(.3,.9,fw))); vec3 tl = vec3(h-.5,t-.5,fract(h*7.7)-.5); n = normalize(n+tl*.32*near); rough = .9; }
  else if (m == ${S.tile}) { vec2 p = q/vec2(.24,.36); float r = floor(p.y), fx = fract(p.x), w = fwidth(p.x)+fwidth(p.y), far = smoothstep(.35,1.1,w); vec3 a = normalize(cross(vec3(0,0,1),n)+vec3(1e-4,0.,0.)); float t = hash2(vec2(floor(p.x),r)); alb *= (.72+.5*t)*(.8+.4*noise(q*.12).g)*mix(mix(.55,1.,smoothstep(.0,.35,fract(p.y)))*(.62+.5*sin(fx*3.14159)),.86,far); n = normalize(n+a*cos(fx*3.14159)*.5*(1.-far)); rough = .82; }
  else if (m == ${S.brick}) { vec2 p = q/vec2(.26,.078); float r = floor(p.y); p.x += .5*mod(r,2.); vec2 f = abs(fract(p)-.5), e = fwidth(p); float g = min(smoothstep(0.,.04+e.x,.5-f.x),smoothstep(0.,.10+e.y,.5-f.y)); alb *= mix(.66,1.,mix(g,.85,smoothstep(.3,.9,max(e.x,e.y))))*(.8+.4*hash2(vec2(floor(p.x),r))); }
  else if (m == ${S.roof}) { alb *= (.80+.32*noise(q*.021).g)*(.92+.16*noise(q*.23).b); alb *= 1.-.16*grid(q*mat2(.55,-.835,.835,.55),vec2(2.1,24.),.03); alb *= coarse(n, vP, ${GRAIN.asphalt}., 3., .7, .4); rough = .8; }
  else if (m == ${S.metal}) { rough = .42; metal = .35; alb *= .9+.2*noise(q*.6).b; }
  else if (m == ${S.picture}) { vec4 t = texture(uSheet,q); if (t.a < .5) discard; alb = srgb(t.rgb); rough = mix(.92,.45,vC.r); }
  else if (m == ${S.pave}) { vec2 s = vec2(.9,.45), p = q; p.x += .45*mod(floor(q.y/.45),2.); float j = grid(p,s,.006), h = hash2(floor(p/s)); alb *= (.84+.28*h)*(.86+.28*noise(q*2.9).b)*(1.-.5*j)*coarse(n, vP, ${GRAIN.concrete}., 2.1, .9, .6); rough = .75; }
  else if (m == ${S.hedge}) { bool top = n.z > .8; float a = noise(top ? vP.xy*.8 : vP.xz*.9+vP.y*.7).g, b = noise(vP.xy*2.3+(top ? 0. : vP.z*1.7)).b; alb *= (.35+.9*a)*(.6+.8*b); n = normalize(n+(noise(vP.xy*3.1+vP.z).rgb-.5)*1.2); }
  else if (m == ${S.slat}) { float p = abs(fract(q.y/.16)-.5)*2.; alb *= mix(mix(.35,1.,smoothstep(.0,.25,p)),.85,smoothstep(.3,.9,fwidth(q.y/.16))); rough = .6; }
  else if (m == ${S.stripe}) { alb = mix(alb,vec3(.62,.61,.55),smoothstep(.45,.55,abs(fract(q.x/.34)-.5)*2.)); }
  else if (m == ${S.concrete}) { alb *= (.72+.45*noise(q*.11).g)*(.88+.24*noise(q*.9).b)*(1.-.35*grid(q,vec2(2.4,1.2),.012)); alb *= coarse(n, vP, ${GRAIN.concrete}., 2.3, .9, .55); }
  else if (m == ${S.sand}) { // slabs of sandstone in courses, each with its own veins
    vec2 s = vec2(1.18,.59), p = q; float r = floor(q.y/s.y); p.x += s.x*(.5*mod(r,2.)+.31*hash1(r*3.1)); vec2 c = floor(p/s); float h = hash2(c+2.7), t = hash2(c+9.4), j = grid(p,s,.004), a = (h-.5)*2.4, far = smoothstep(25.,120.,d); vec2 w = mat2(cos(a),sin(a),-sin(a),cos(a))*(q+t*7.); float v = noise(vec2(w.x*.3,w.y*1.25)+(noise(w*.4).rg-.5)*.9).g, f = noise(vec2(w.x*.9,w.y*6.)).b;
    vec3 st = mix(vec3(1.05,.97,.90), vec3(.97,1.0,1.02), h)*mix(.86,1.10,t); st *= mix(1., .80+.34*v+.14*(f-.5), 1.-far*.6); st = mix(st, st*vec3(1.10,.93,.78), smoothstep(.62,.85,noise(w*.31+3.).g)*.7); alb *= st*(1.-.27*j)*(.90+.18*noise(q*.07).g); alb *= 1.-.10*smoothstep(.55,.9,noise(vec2(q.x*.6,q.y*.06)).g); n = normalize(n+(vec3(h,t,fract(h*7.))-.5)*.02*near); rough = .88; }
  ${more}
  else alb *= (.93+.14*noise(q*.37).g)*coarse(n, vP, ${GRAIN.plaster}., 2., .6, .35);
  alb *= 1.-.18*uWet; if (ao > .5) alb = snowy(alb,n.z,vP.xy,rough); if (uTint.a > 0.) alb = mix(alb, srgb(uTint.rgb)*(.75+dot(alb,vec3(.5))), uTint.a);
  vec3 c = shade(alb,n,vP,rough,metal,ao,sun); if (m == ${S.picture}) { float w = dot(alb,vec3(.3,.6,.1)); c += alb*on*${shown}*vC.r*min(.22+2.9*w,1.)/(1.+w); } /* dark letters let little light through, white grounds do not dazzle */ ${glow} o = vec4(fog(mark(c,v,n),vP),soft_); }`;
export const FS = surfaces();

/** The sheet of names and drawings, painted when someone comes near */
export class Sheet {
  constructor(fine, draw = paint) { this.draw = draw; this.k = fine ? 1 : 0.5; const t = new THREE.DataTexture(new Uint8Array([120, 110, 100, 0]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; this.u = { uSheet: { value: t } }; this.ready = !globalThis.document?.fonts?.load; globalThis.document?.fonts?.load?.('800 40px "Noto Sans Georgian"', 'დAa').catch(() => 0).then(() => { this.ready = true; }); }
  near(d) { if (this.done || !this.ready || d > (tier.lean ? 500 : 1600)) return; this.done = true; const t = new THREE.CanvasTexture(this.draw((w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), this.k)); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; once(t); const old = this.u.uSheet.value; this.u.uSheet.value = t; old.dispose(); }
}
