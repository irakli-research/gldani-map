// Street furniture, parked cars, kerbs, plot walls and playgrounds, placed from the street data.
import { curve } from './curve.js';
import { GRAIN } from '../gfx/grainGL.js';
import { GRAVES, tile } from './graves.js';
import * as THREE from 'three';
import { U, material, plain, HEAD, geometry, reach, tier } from '../gfx/common.js';
import { Scatter } from './kit.js';
import { skip } from './gear.js';
import { FURNITURE, farLamp, machine } from './models.js';
import { FORMS } from './machines.js';
import { BODY, BUS } from '../cars/form.js'; import { drawCar, drawVan } from '../cars/sheet.js'; import { Model, Parked, Specks } from '../cars/cars.js';
import { hang, festive, onMain } from './festive.js';
import { LIGHTS, onLanes } from '../rows/avenueplace.js';
import { Stops } from '../stops/stops.js';
import { lights } from '../traffic/net.js';
import { CARS, mine } from '../lane/place.js';
import { PARKED } from '../rows/policeplace.js';
import { RIGS } from '../rows/bridgeyardplace.js'; import { LORRY, drawBox, drawCab } from '../cars/lorry.js';
import { OWNPLAY } from '../rows/gardensplace.js';
import { OWNPLAY as SQUAREPLAY } from '../rows/squareplace.js';
import { ours } from '../under/place.js';
import { FORM, reachOf } from '../porches/place.js';
import { hash } from '../util.js';

const PAINT = [['#e9eaea', 24], ['#b9bdc0', 20], ['#191a1c', 19], ['#5a5e63', 11], ['#7d8286', 6], ['#24344f', 6], ['#6e1a1c', 5], ['#8f1f1f', 3], ['#2c4a3b', 2], ['#8a7a60', 2], ['#3d6ea0', 2]], SUM = PAINT.reduce((a, p) => a + p[1], 0);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
/** Colour of a car for a number from 0 to 1, in about the shares seen on the streets */
export const paint = (h) => { let v = h * SUM; for (const [c, w] of PAINT) if ((v -= w) < 0) return rgb(c); return [0.8, 0.8, 0.8]; };

export class Props {
  constructor(e, d, st, model, places, objects) {
    this.e = e; this.sets = []; const g = d.ground, B = st.bin, F = (n) => { const k = st.furn.indexOf(n), o = []; for (let i = 0; i < B.f_k.length; i++) if (B.f_k[i] === k) o.push([st.f_xy[i * 2], st.f_xy[i * 2 + 1], st.f_a[i], B.f_h[i] / 10]); return o; }, at = ([x, y, a], w = 0) => [x, y, g(x, y), a, 1, 1, 1, w], put = (n, rows, far, o, kit) => { if (rows.length) this.sets.push(new Scatter(e, [[kit || FURNITURE[n](), far]], rows, o)); };
    const L = F('lamp'); for (const [h, n, arm, tall = h, col] of [[11, 'post84', 0.8, 8.6, '#8f897d'], [9.5, 'lamp95', 2.3, 8.2], [8, 'lamp8', 1.6], [6.5, 'lamp65', 1.1]]) { const r = L.filter((l) => Math.abs(l[3] - h) < 0.6).map((l) => at(l)); if (r.length) this.sets.push(new Scatter(e, [[FURNITURE[n](), 190], [farLamp(tall, arm, col), reach(750, 1300)]], r, { size: 260 })); const M = h === 9.5 ? r.filter((l) => onMain(l[0], l[1])) : []; if (M.length) this.sets.push((this.angels = hang(e, M.filter((_, i) => i % 2 === 0).map((l, i) => [...l.slice(0, 7), hash(i * 5 + 1)])))); } for (const [n, a, b] of [['lamp36', 0, 4.1], ['lamp42', 4.1, 5]]) put(n, L.filter((l) => l[3] >= a && l[3] < b).map((l) => at(l)), reach(420, 750));
    put('bollard', F('bollard').map((l) => at(l)), reach(170, 450), { shadow: false }); put('ball', F('ball').map((l) => at(l)), reach(150, 400)); put('rail', F('rail').map((l) => at(l)), reach(260, 600)); for (const [n, far] of [['bin', reach(160, 450)], ['gate', reach(220, 700)], ['gym', reach(260, 650)], ['liftgate', reach(220, 700)], ['swing', reach(260, 700)], ['tap', reach(140, 320)]]) put(n, F(n).map((l) => at(l)), far); for (const s of 'godbrc') put(null, (st.skips || []).filter((c) => c[3] === s).map(([x, y, a]) => { const t = 0.86 + 0.24 * hash(x * 7 + y); return [x, y, g(x, y), a, t, t, t, 0]; }), reach(260, 800), {}, skip(s)); for (const f of FORMS) { const r = (st.machines || []).filter((m) => m.form === f).map((m) => at([m.x, m.y, m.a])); if (r.length) this.sets.push(new Scatter(e, [[machine(f), reach(200, 550)]], r)); }
    this.halts = new Stops(e, d, places?.stops); this.stops = this.halts.list;
    // traffic lights stand on the right before the crossing and face the traffic; those of the two avenues where the photographs show them
    const sg = { signal: [], stand: [], boom: [], boomleft: [] }, phase = lights(d.signals); d.signals.forEach(([x, y, a, w], i) => {
      const own = LIGHTS.find((l) => Math.hypot(l[0] - x, l[1] - y) < 1), add = (n, px, py, q) => sg[n].push([px, py, g(px, py), q + Math.PI, 1, 1, 1, phase[i] / 7]); if (own) { const q = x > -60 === Math.sin(a) > 0 ? a : a + Math.PI; for (const [n, px, py, h = q] of own.slice(2)) add(n, px, py, h); return; } // one way: north on Vekua street, south on Khizanishvili street
      for (const k of [0, 1]) { const q = a + k * Math.PI, c = Math.cos(q), s = Math.sin(q), r = w / 2 + 0.7, px = x + s * r - c * 2.4, py = y - c * r - s * 2.4; if (!onLanes(d.signals, i, px, py)) add('signal', px, py, q); } // where the side street ends in the main one, none stands on the lanes of the main one
    }); for (const n in sg) put(n, sg[n], reach(420, 950));
    put('kiosk', (objects?.kiosk || []).map((p) => at(p)), reach(420, 1600));
    // benches by the entrances, playgrounds where they are mapped
    const be = []; for (const p of model.inst.porch) if (p.form !== FORM.back && hash(p.x * 13 + p.y) < 0.55) for (const s of [1, -1]) { const c = Math.cos(p.a), n = Math.sin(p.a), v = reachOf(p) + 0.9, u = p.half + 0.95, x = p.x + n * v + c * u * s, y = p.y - c * v + n * u * s; be.push([x, y, g(x, y), p.a + (s > 0 ? Math.PI : 0), 1, 1, 1, 0]); } this.sets.push(new Scatter(e, [[FURNITURE.bench(), 40], [FURNITURE.bench2(), reach(170, 520)]], be, { size: 90 })); this.benches = be; const pg = d.poi.filter((p) => p[0] === 'playground' && ![...OWNPLAY, ...SQUAREPLAY].some(([a, b, c, e]) => p[1] > a && p[1] < c && p[2] > b && p[2] < e)); put('slide', pg.map((p) => at([p[1], p[2], hash(p[1]) * 6])), reach(420, 900)); put('swing', pg.map((p) => at([p[1] + 5, p[2] + 1.5, hash(p[1]) * 6])), reach(420, 900));
    for (let f = 0; f < GRAVES; f++) put(null, (st.graves || []).filter((t) => t[2] === f).map(([x, y, , back, a]) => [x, y, g(x, y), a + (back ? Math.PI : 0), 1, 1, 1, 0]), reach(300, 620), {}, tile(f)); // cemeteries
    this.cars(st, g); this.walls(st, g); this.kerbs(st, g);
  }
  cars(st, g) {
    const xy = st.c_xy, by = { sedan: [], hatch: [], suv: [], van: [] }; for (let i = 0; i < st.c_a.length; i++) { const h = hash(i * 11), k = h < 0.42 ? 'sedan' : h < 0.72 ? 'hatch' : h < 0.93 ? 'suv' : 'van', x = xy[i * 2], y = xy[i * 2 + 1]; by[k].push([x, y, g(x, y), st.c_a[i] + (hash(i * 3) < 0.5 ? Math.PI : 0), ...paint(k === 'van' ? hash(i * 17) * 0.42 : hash(i * 17)), hash(i * 23)]); }
    for (const [kind, x, y, a, c] of [...CARS, ...PARKED]) by[kind].push([x, y, g(x, y), a, ...rgb(c), hash(x)]);
    // they stand on their wheels where the street climbs
    for (const L of Object.values(by)) for (const r of L) { const c = Math.cos(r[3]) * 1.35, s = Math.sin(r[3]) * 1.35, f = g(r[0] + c, r[1] + s), b = g(r[0] - c, r[1] - s); if (Math.abs(f - b) < 0.9) { r[8] = (f - b) / 2.7; r[2] = (f + b) / 2; } }
    const from = this.sets.length; for (const k of ['sedan', 'hatch', 'suv']) this.sets.push(new Parked(this.e, new Model(this.e, BODY[k], drawCar), by[k])); this.sets.push(new Parked(this.e, new Model(this.e, BUS.van, drawVan, { cover: 9, see: 0.5 }), by.van, { cap: 16 }));
    // lorries with their trailers: far away a cab is a box over its front axle, so its place moves forward
    const rig = [], tilt = []; for (const [x, y, a, cab, cover] of RIGS) { const c = Math.cos(a), s = Math.sin(a); rig.push([x, y, g(x, y) + 0.02, a, ...rgb(cab), hash(x + y)]); if (cover) tilt.push([x - c * 6.65, y - s * 6.65, g(x - c * 6.65, y - s * 6.65) + 0.02, a, ...rgb(cover), hash(y)]); } for (const [n, draw, rows] of [['rig', drawCab, rig], ['tilt', drawBox, tilt]]) this.sets.push(new Parked(this.e, new Model(this.e, LORRY[n], draw, { cover: 9, see: 0.25 }), rows, { cap: 8 }));
    if (!tier.lean) this.sets.push(new Specks(this.e, { ...by, tilt, rig: rig.map(([x, y, z, a, ...q]) => [x + Math.cos(a) * 1.95, y + Math.sin(a) * 1.95, z, a, ...q]) })); this.parked = this.sets.slice(from);
  }
  /** Plot walls and fences: block, concrete, sheet and railings in one mesh */
  walls(st, g) {
    const B = st.bin, by = new Map(); let v = 0; for (let i = 0; i < B.w_k.length; i++) { const n = B.w_n[i], k = B.w_k[i], H = k === 3 ? 1.6 : 1.75 + hash(i * 5) * 0.55, p = Array.from({ length: n }, (_, j) => [st.w_xy[(v + j) * 2], st.w_xy[(v + j) * 2 + 1]]); v += n; if (mine(...[0, 1].map((e) => p.reduce((a, q) => a + q[e], 0) / n)) || ours(p)) continue; const key = `${Math.floor(p[0][0] / 380)},${Math.floor(p[0][1] / 380)}`; by.has(key) || by.set(key, { P: [], N: [], X: [], I: [], b: [1e9, 1e9, -1e9, -1e9, 0] }); const m = by.get(key); let s = 0, t = k === 3 ? 0.03 : 0.1;
      for (let j = 0; j + 1 < n; j++) { const [ax, ay] = p[j], [bx, by_] = p[j + 1], L = Math.hypot(bx - ax, by_ - ay); if (L < 0.2) continue; const nx = -(by_ - ay) / L, ny = (bx - ax) / L, q = Math.max(1, Math.round(L / 9)); for (let e = 0; e < q; e++) { const f = e / q, h = (e + 1) / q, x0 = ax + (bx - ax) * f, y0 = ay + (by_ - ay) * f, x1 = ax + (bx - ax) * h, y1 = ay + (by_ - ay) * h, z0 = g(x0, y0), z1 = g(x1, y1), S0 = s + L * f, S1 = s + L * h; for (const [mat_, lo, hi, d_] of k === 4 ? [[1, -0.3, 0.42, 0.12], [3, 0.42, 1.4, 0.03]] : [[k, -0.3, H, t]]) { // a retaining wall: a low edge of concrete with a railing
        const face = (pts, nn) => { const o = m.P.length / 3; for (const [x, y, z, u, w] of pts) { m.P.push(x, y, z); m.N.push(...nn); m.X.push(u, w, mat_, hash(i * 3)); } m.I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
        for (const d of [d_, -d_]) face([[x0 + nx * d, y0 + ny * d, z0 + lo, S0, lo], [x1 + nx * d, y1 + ny * d, z1 + lo, S1, lo], [x1 + nx * d, y1 + ny * d, z1 + hi, S1, hi], [x0 + nx * d, y0 + ny * d, z0 + hi, S0, hi]], [Math.sign(d) * nx, Math.sign(d) * ny, 0]);
        if (mat_ !== 3) face([[x0 + nx * d_, y0 + ny * d_, z0 + hi, S0, 9], [x1 + nx * d_, y1 + ny * d_, z1 + hi, S1, 9], [x1 - nx * d_, y1 - ny * d_, z1 + hi, S1, 9], [x0 - nx * d_, y0 - ny * d_, z0 + hi, S0, 9]], [0, 0, 1]); }
      m.b[0] = Math.min(m.b[0], x0, x1); m.b[1] = Math.min(m.b[1], y0, y1); m.b[2] = Math.max(m.b[2], x0, x1); m.b[3] = Math.max(m.b[3], y0, y1); m.b[4] = z0; } s += L; } }
    const mat = material(`in vec3 position, normal; in vec4 aX; out vec3 vP, vN; out vec4 vX; void main(){ vP = position; vN = normal; vX = aX; gl_Position = uVP*vec4(position,1.); }`, WALL, {}, { side: THREE.DoubleSide }), dep = plain(`${HEAD} in vec3 position; in vec4 aX; out vec4 vX; void main(){ vX = aX; gl_Position = uVP*vec4(position,1.); }`, `precision highp float; in vec4 vX; out vec4 o; void main(){ if (vX.z > 2.5 && fract(vX.x/.12) > .3) discard; o = vec4(1.); }`, this.e.depthUniforms(), { side: THREE.DoubleSide });
    this.wallMeshes = [...by.values()].map((m) => { const c = [(m.b[0] + m.b[2]) / 2, (m.b[1] + m.b[3]) / 2, m.b[4]], R = Math.hypot(m.b[2] - m.b[0], m.b[3] - m.b[1]) / 2 + 12; return { c, R, m: this.e.add(geometry({ position: [new Float32Array(m.P), 3], normal: [new Float32Array(m.N), 3], aX: [new Float32Array(m.X), 4] }, new Uint32Array(m.I), [...c, R]), mat, { depth: dep, maps: [true, true, false], order: 2 }) }; });
  }
  /** Raised kerb stones */
  kerbs(st, g) {
    const B = st.bin, P = [], N = [], I = []; let v = 0; const h = 0.13, w = 0.08; for (let i = 0; i < B.l_k.length; i++) { const n = B.l_n[i]; if (B.l_k[i] === 0) { const p = []; for (const a of curve(Array.from({ length: n }, (_, j) => [st.l_xy[(v + j) * 2], st.l_xy[(v + j) * 2 + 1]]))) { const q = p.at(-1); if (q) { const L = Math.hypot(a[0] - q[0], a[1] - q[1]), m = Math.floor(L / 6); for (let e = 1; e <= m; e++) p.push([q[0] + ((a[0] - q[0]) * e) / (m + 1), q[1] + ((a[1] - q[1]) * e) / (m + 1)]); } p.push(a); } const nn = p.map((a, j) => { const q = p[Math.max(j - 1, 0)], r = p[Math.min(j + 1, p.length - 1)], L = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / L, (r[0] - q[0]) / L]; }); p.forEach(([x, y], j) => { const [nx, ny] = nn[j], z = g(x, y), o = P.length / 3; for (const [s, zz, m] of [[w, -0.05, [nx, ny, 0]], [w, h, [nx, ny, 0]], [w, h, [0, 0, 1]], [-w, h, [0, 0, 1]], [-w, h, [-nx, -ny, 0]], [-w, -0.05, [-nx, -ny, 0]]]) { P.push(x + nx * s, y + ny * s, z + zz); N.push(...m); } if (j) for (const e of [0, 2, 4]) I.push(o - 6 + e, o + e, o + e + 1, o - 6 + e, o + e + 1, o - 6 + e + 1); }); } v += n; }
    const mat = material(`in vec3 position, normal; out vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = uVP*vec4(position,1.); }`, `in vec3 vP, vN; out vec4 o; void main(){ vec3 n = normalize(vN); float a = vP.x*.8+vP.y*.6, j = abs(fract(a)-.5); vec3 alb = vec3(.46,.455,.44)*(.78+.4*noise(vP.xy*.7).g)*(1.-.45*smoothstep(.485,.5,j)); alb *= coarse(n, vP, ${GRAIN.concrete}., 1.9, 1., .6); float rough = .9; alb = snowy(alb,n.z,vP.xy,rough); o = vec4(fog(shade(alb,n,vP,rough,0.,groundAO(vP.xy)*.95,sunShadow(vP,n)),vP),soft_); }`, {}, { side: THREE.DoubleSide }); this.kerb = this.e.add(geometry({ position: [new Float32Array(P), 3], normal: [new Float32Array(N), 3] }, new Uint32Array(I)), mat, { order: 4, cull: false });
  }
  setDate(date) { if (this.angels) this.angels.off = !festive(date); this.halts.setDate(date); }
  update(w, t) { this.halts.update(w, t); const eye = w.eye, k = w.e.q.near, h = eye[2] - w.gz(eye[0], eye[1]); for (const s of this.sets) s.update(eye, k); w.e.show(this.kerb, h < reach(260, 420)); for (const m of this.wallMeshes) w.e.show(m.m, Math.hypot(eye[0] - m.c[0], eye[1] - m.c[1], h) - m.R < reach(900, 2000) * k); }
}
const WALL = /* glsl */ `in vec3 vP, vN; in vec4 vX; out vec4 o; void main(){ int k = int(vX.z+.5); vec3 n = normalize(vN), v = normalize(vP-uCam), alb; if (dot(v,n) > 0.) n = -n; float rough = .9, u = vX.x, y = vX.y, near = 1.-smoothstep(20.,90.,length(uCam-vP)); vec4 a = noise(vec2(u*.11,y*.13)+vX.w*7.);
  if (k == 3) { float px = fwidth(u), b = abs(fract(u/.12)-.5)*.12, c = abs(dot(v,n)), g = 1.+.35*sqrt(max(1.-c*c,0.))/max(c,.02), f = min(.2*g,1.); /* seen along the fence the square bars stand closer and closer until they cover everything */ if (abs(y-1.45) > .03 && abs(y-.15) > .03 && fract(u/2.4)*2.4 > .06 && (px > .05 ? fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) > max(f,.3) : b > .012*min(g,5.)+px*.25)) discard; alb = mix(vec3(.05,.10,.08), vec3(.10), step(.5,vX.w)); rough = .5; }
  else if (k == 0) { vec2 b = vec2(u/.4,y/.2); b.x += .5*mod(floor(b.y),2.); vec2 w = fwidth(b)+.06, j = smoothstep(vec2(0.),w,fract(b))*smoothstep(vec2(0.),w,1.-fract(b)); alb = mix(vec3(.40,.385,.36), vec3(.46,.42,.36), vX.w)*(.85+.3*a.g)*mix(1.,(.68+.32*j.x*j.y)*(.9+.2*hash2(floor(b))),near); }
  else if (k == 1) { alb = mix(vec3(.52,.50,.45), vec3(.44,.42,.39), vX.w)*(.75+.45*a.g); alb *= 1.-.3*smoothstep(.55,.85,noise(vec2(u*.5,y*.08+vX.w)).g); alb *= 1.-.25*(1.-smoothstep(.0,.04,abs(fract(u/3.)-.5)-.0))*0.; }
  else { float r = abs(fract(u/.2)-.5)*2.; alb = (vX.w < .3 ? vec3(.16,.25,.20) : vX.w < .5 ? vec3(.30,.10,.09) : vX.w < .7 ? vec3(.13,.22,.33) : vec3(.40,.41,.42))*(.8+.35*a.r)*mix(1.,.72+.42*r,near); rough = .5; }
  if (y > 5.) alb = vec3(.42,.41,.39)*(.8+.4*a.g); else alb *= .7+.3*smoothstep(0.,.5,y); if (k < 2 || y > 5.) alb *= coarse(n, vP, k == 0 ? ${GRAIN.concrete}. : ${GRAIN.plaster}., 2., .95, .7); alb = snowy(alb,n.z,vP.xy,rough); o = vec4(fog(shade(alb,n,vP,rough,0.,groundAO(vP.xy+n.xy)*.95,sunShadow(vP,n)),vP),soft_); }`;

/** Destination signs: one row per route, amber dots on black */
