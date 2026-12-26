// Four dogs on the corner by the block, and their name on the grass beside them. Loaded when the camera comes near.
import * as THREE from 'three';
import { BREEDS } from './form.js';
import { Body } from './body.js';
import { Coat } from './coat.js';
import { Pack } from './mind.js';
import { Voice } from './sound.js';
import { HOME, NAME, AREA, BEND, LAP, SIGN, posts } from './place.js';
import { loadDogs } from '../data.js';
import { material, geometry, once } from '../gfx/common.js';

const FAR = 520;

export class Dogs {
  constructor(e, d, st) {
    this.e = e; this.d = d; this.list = []; this.voice = new Voice('./data/bark.mp3', 0.16); this.named = true; this.posts = posts(st); this.sign();
  }
  load() { return (this.p ??= loadDogs(BREEDS).then((M) => {
    this.list = BREEDS.map((b, i) => ({ b, coat: new Coat(this.e, M[b.id], [0, 10, 14, 18][this.e.level] || 6), body: new Body(b, [778.5, 784, 794.5, 787.5][i], [677.9, 677.6, 682.5, 678.2][i], [-1.2, 0.3, 2.4, -2][i], i * 0.37) })); this.pack = new Pack(this.list, AREA, this.posts, BEND, LAP); this.pack.heard = (g) => this.hear(g); this.e.dirty = true;
  }).catch(() => { this.p = null; this.retry = performance.now() + 2e4; })); }
  hear(g) { const e = this.e, B = g.body, c = e.cam, dx = B.x - c.position.x, dy = B.y - c.position.y, D = Math.hypot(dx, dy, (g.z || 0) - c.position.z), m = c.matrixWorld.elements; this.voice.bark(D, (dx * m[0] + dy * m[1]) / Math.max(D, 3), g.b.voice ** 0.8 * (g.b.id === 'pied' || g.b.id === 'fox' ? 0.95 : 1), g.b.id === 'pied' || g.b.id === 'fox'); }
  /** The dog under a screen position */
  at([px, py]) { let best = null, bd = 1e9; for (const g of this.list) { const p = this.e.project(g.body.x, g.body.y, (g.z || 0) + 0.4 * g.b.s); if (!p) continue; const r = Math.max(12, (0.62 * g.b.s * this.e.H) / (2 * Math.tan((this.e.cam.fov * Math.PI) / 360) * p[2])), D = Math.hypot(p[0] - px, p[1] - py); if (D < r && D < bd && p[2] < 240) { bd = D; best = g; } } return best; }
  setTime(date) { this.hour = (((date.getTime() / 36e5 + 4) % 24) + 24) % 24; }
  greet(g) { if (this.pack.game?.a !== g && this.pack.game?.b !== g) this.pack.begin(g, 'greet'); this.voice.load(); }
  update(w, t) {
    const G = (this.G ??= (x, y) => w.gz(x, y)), e = w.eye, D = Math.hypot(e[0] - HOME[0], e[1] - HOME[1], e[2] - G(...HOME)); this.near = D; this.e.show(this.name, this.named && D < 900); if (this.name.visible) { const m = this.e.cam.matrixWorld.elements; this.nu.uFlip.value = m[0] * Math.cos(SIGN.a) + m[1] * Math.sin(SIGN.a) < 0 ? -1 : 1; }
    if (D < 420 && (this.p || this.e.quiet) && !(performance.now() < this.retry)) this.load(); if (!this.pack) return; const on = D < FAR; if (!on) { if (this.on) for (const g of this.list) g.coat.show(false, 1e9); this.on = false; return; } this.on = true; if (D < 220) this.voice.load();
    let dt = Math.min(Math.max((t - (this.t ?? t)) / 1000, 0), 0.25); this.t = t; for (; dt > 0; dt -= 1 / 30) this.pack.step(Math.min(dt, 1 / 30), e, w.fleet?.drawn, this.hour); for (const g of this.list) this.draw(g, G, e);
  }
  draw(g, G, e) { const { body: B, coat: c } = g, f = B.foot, z = (g.z = (G(...f.FL.p) + G(...f.FR.p) + G(...f.HL.p) + G(...f.HR.p)) / 4); B.pose(G, z); B.bones(c.B); c.u.uAt.value.set(B.x, B.y, z, B.a); c.u.uLife.value.set(Math.sin(B.breath * 6.283) * 0.0045 * g.b.s, B.blink, 0, 0); c.show(true, Math.hypot(e[0] - B.x, e[1] - B.y, e[2] - z)); }
  /** The name, painted flat on the grass */
  sign() {
    const c = document.createElement('canvas'), W = (c.width = 1536), H = (c.height = 224), g = c.getContext('2d'), font = (s) => `condensed 700 ${s}px "Noto Sans Georgian", system-ui, sans-serif`; g.font = font(150); const k = Math.min(1, (W - 60) / g.measureText(NAME).width); g.font = font(Math.floor(150 * k)); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const m = g.measureText(NAME), y = H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; g.lineJoin = 'round'; g.strokeStyle = '#0f0'; g.lineWidth = 26; g.shadowColor = '#0f0'; g.shadowBlur = 16; g.strokeText(NAME, W / 2, y); g.shadowBlur = 0; g.fillStyle = '#ff0'; g.fillText(NAME, W / 2, y); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; once(t);
    const P = [], V = [], I = [], nx = 28, ny = 5, w = SIGN.w, h = (w * H) / W, C = Math.cos(SIGN.a), S = Math.sin(SIGN.a); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, a = (u - 0.5) * w, b = (v - 0.5) * h, x = SIGN.x + a * C - b * S, y2 = SIGN.y + a * S + b * C; P.push(x, y2, this.d.ground(x, y2) + 0.05); V.push(u, v); if (i < nx && j < ny) { const o = j * (nx + 1) + i; I.push(o, o + 1, o + nx + 2, o, o + nx + 2, o + nx + 1); } }
    this.nu = { uT: { value: t }, uFlip: { value: 1 } }; this.name = this.e.add(geometry({ position: [new Float32Array(P), 3], aU: [new Float32Array(V), 2] }, new Uint16Array(I)), material(`in vec3 position; in vec2 aU; out vec2 vU; out vec3 vP; uniform float uFlip; void main(){ vP = position+vec3(0.,0.,length(uCam-position)*.0009); vU = uFlip > 0. ? aU : 1.-aU; gl_Position = uVP*vec4(vP,1.); }`, `in vec2 vU; in vec3 vP; out vec4 o; uniform sampler2D uT; void main(){ vec2 t = texture(uT,vU).rg; float near = 1.-smoothstep(12.,60.,length(uCam-vP)), g = noise(vP.xy*1.7).b*.6+noise(vP.xy*.6).g*.4, wear = mix(1., smoothstep(.12,.5,g+t.r*.12), .55*near); vec3 c = mix(vec3(.02,.03,.03), vec3(1.,.985,.94)*1.25, t.r)*flat_(); float a = max(t.r*wear, t.g*.42*(1.-.6*near)); if (a < .01) discard; o = vec4(fog(c,vP),a); }`, this.nu, { transparent: true, depthWrite: false }), { order: 19, cull: false });
  }
}
