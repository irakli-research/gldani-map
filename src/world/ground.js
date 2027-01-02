// The ground: real street surfaces painted into a stack of nested maps that follow the camera (5 cm per pixel close by),
// draped over the terrain, with the grain of asphalt, slabs, soil and grass added in the shader.
import { beds } from './graves.js';
import { strokes } from './written.js';
import { SQUARE } from '../circle/place.js';
import * as THREE from 'three';
import { ShapeUtils, Vector2 } from 'three';
import { U, material, plain, HEAD, LIGHT, geometry, copy, tier } from '../gfx/common.js';
import { GRAIN } from '../gfx/grainGL.js';
import { WIDE, mirrored } from '../gfx/mirror.js';
import { batch, joins } from '../gfx/batch.js';
import { hex, clamp, smooth } from '../util.js';
import { EARTH } from '../yard/place.js';
import { FIELD_FS, STRIP_FS, field, strip as lane } from '../lane/place.js';
import { CAST_FS, SURFACES, marks } from '../hall/place.js';
import { ODD, PITCH_FS, PITCH_VS, sheets } from '../sport/place.js';
import { LIP, PIT } from '../under/place.js';
import { covered } from '../vekua/ground.js';
import { curve } from './curve.js';
import { LINES, SURFACES as BLOCK } from '../vekua/place.js';
import { SURFACES as SOLO } from '../solo/place.js';
import { CROSS as JABIDZE } from '../rows/jabidzeplace.js';
import { PLAIN } from '../rows/crestplace.js';
import { CROSS as KETS } from '../rows/ketsplace.js';
import { CROSS as TEMKA } from '../rows/temkaplace.js';
import { SURFACES as ROWS } from '../rows/place.js';
import { WHITE } from '../rows/street.js'; import { paint as laneArrows } from '../rows/arrows.js';
import { earth } from '../banks/form.js';
import { BANKS, foot, form } from '../banks/place.js';
import { onMain } from './festive.js';
import { lanePaint } from './lanes.js';
import { OPEN, TRACK_FS, TRACK_VS, lanesOf } from './tracks.js';
import { WET } from '../gfx/wet.js';
import { Mirror } from '../gfx/mirror.js';

// surface colour (display values) and class: 0 asphalt (its first 15 of 255 steps say where wheels run, see tracks.js), .33 concrete and slabs, .66 soil, 1 grass
const SURF = { dirt: ['#8f8371', 0.62], trail: ['#94886f', 0.64], walk: ['#a9a6a0', 0.33], parking: ['#6b6b6d', OPEN / 255], service: ['#6d6c6b', OPEN / 255], sidewalk: ['#8b8a88', 0.22], road: ['#58595c', 0], buslane: ['#625f5c', 0.01], cycle: ['#6b6762', OPEN / 255] /* dust gathers where no cars drive */ };
/** Yellow of the double line beside the bus lane, and of the marks inside that lane */
const AMBER = '#cf9330', LEMON = '#ccb541';
const AREA = { yard: null, garden: ['#686f48', 0.95], grassland: null, industrial: ['#8b8780', 0.5], commercial: ['#98948d', 0.36], bare: ['#9a8c76', 0.66], campus: ['#7f8560', 0.86], scrub: ['#667046', 0.97], wood: ['#5b6440', 0.93], park: ['#58693d', 1], cemetery: ['#7a7658', 0.95], wetland: ['#7a7a4d', 0.95], parking: null, playground: ['#5a4d46', 0.3], pitch: ['#3f7a4a', 0.28], water: null };

const F32 = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
/** Polyline -> strip with mitred bends and round joins and caps. aDir is an offset direction, so one mesh serves any width. */
function ribbon(lines, round = true) {
  const p = [], d = [], q = [], ix = [];
  for (const { pts, w } of lines) {
    let s = 0, last = 0; const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(i - 1, 0)], b = pts[i], c = pts[Math.min(i + 1, n - 1)]; if (i) s += Math.hypot(b[0] - a[0], b[1] - a[1]);
      const u = i ? unit(a, b) : unit(b, c), v = i < n - 1 ? unit(b, c) : u, k = 1 / Math.max(1 + u[0] * v[0] + u[1] * v[1], 0.45), m = [-(u[1] + v[1]) * k, (u[0] + v[0]) * k];
      const j = p.length / 2; p.push(b[0], b[1], b[0], b[1]); d.push(m[0], m[1], -m[0], -m[1]); q.push(w / 2, s, w / 2, s); if (i) ix.push(last, last + 1, j, last + 1, j + 1, j); last = j;
      if (round && (i === 0 || i === n - 1 || u[0] * v[0] + u[1] * v[1] < 0.96)) { const o = p.length / 2; p.push(b[0], b[1]); d.push(0, 0); q.push(w / 2, s); for (let t = 0; t < 12; t++) { p.push(b[0], b[1]); d.push(Math.cos((t / 12) * 6.2832), Math.sin((t / 12) * 6.2832)); q.push(w / 2, s); ix.push(o, o + 1 + t, o + 1 + ((t + 1) % 12)); } }
    }
  }
  const g = new THREE.BufferGeometry(); g.boundingSphere = new THREE.Sphere(); /* flat, never culled */ g.setAttribute('position', F32(p, 2)); g.setAttribute('aDir', F32(d, 2)); g.setAttribute('aInfo', F32(q, 2)); g.setIndex(ix); return g;
}
const unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

const fill = (polys) => { // [{rings: [[x, y]...], col, a}]
  const p = [], c = [], ix = [];
  for (const { rings, col, a } of polys) { const o = p.length / 2, V = (r) => r.map((q) => new Vector2(q[0], q[1])); for (const r of rings) for (const q of r) { p.push(q[0], q[1]); c.push(col[0], col[1], col[2], a); } for (const t of ShapeUtils.triangulateShape(V(rings[0]), rings.slice(1).map(V))) ix.push(o + t[0], o + t[1], o + t[2]); }
  return geometry({ position: [new Float32Array(p), 2], aCol: [new Float32Array(c), 4] }, new Uint32Array(ix));
};

/** Where the three nested maps lie: [centre as metres from the eye along the view, side in metres], or null where the picture of the whole board is as sharp.
 *  high: height of the eye, low: angle below the horizon of the lowest line of sight, px: size of a pixel at one metre, n: pixels of a map, whole: metres per pixel of the board's picture.
 *  Each map starts where the ground comes into view. It is as large as it can be while one of its pixels is no larger than one on the screen, so that the change from one map to the next is not seen */
export const SIDES = [100, 360, 1250], STEP = [1, 2.1, 4.6];
export function nest(high, low, px, n, whole) {
  high = Math.max(high, 0.5); const a = Math.max(low, 0.05), r = high / Math.tan(a), D = a > Math.PI / 2 ? high : high / Math.sin(a), s0 = 1.05 * n * px * D;
  return SIDES.map((m, i) => { const s = Math.max(m, s0 * STEP[i]); return s / n > whole * 0.85 ? null : [s > m ? r + s * 0.42 : Math.min(Math.max(r + s * 0.42, s * 0.36), Math.max(high * 1.5, s * 0.36)), s]; });
}

/** The land with the beds of the lakes no deeper than 6 m: along the shore they are dug to more than 10, and the steep walls of that shone through the water as dots from afar */
function shallow({ z, D, lakes = [], datum, meta: { nx, ny, x0, y0 } }) {
  const o = z.slice(); for (const l of lakes) { const low = l.level - datum - 6, xs = l.ring.map((p) => p[0]), ys = l.ring.map((p) => p[1]), u = (v, a, n) => clamp(Math.round((v - a) / D), 0, n - 1); for (let j = u(Math.min(...ys), y0, ny); j <= u(Math.max(...ys), y0, ny); j++) for (let i = u(Math.min(...xs), x0, nx); i <= u(Math.max(...xs), x0, nx); i++) if (o[j * nx + i] < low) o[j * nx + i] = low; } return o;
}

/** The same for one tile of a render: where the maps lie so that the ground in the tile is as sharp as the picture. hits: where the tile's corners meet the ground, [x, y, metres from the eye]; the first two are the nearer ones */
export function under(hits, px, n, whole) {
  const D = Math.min(...hits.map((h) => h[2])), [a, b, c, d] = hits, p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v = [(c[0] + d[0]) / 2 - p[0], (c[1] + d[1]) / 2 - p[1]], L = Math.hypot(...v) || 1; return STEP.map((k) => { const s = Math.max(1.05 * n * px * D * k, 20), t = Math.min(s * 0.42, L / 2) / L; return s / n > whole * 0.85 ? null : [p[0] + v[0] * t, p[1] + v[1] * t, s]; });
}

export class Ground {
  constructor(engine, d, st, ctx, tex) {
    this.e = engine; this.d = d; this.st = st; const { meta } = d, u = (this.u = { uVP: { value: new THREE.Matrix4() }, uNdvi: { value: null }, uCtx: { value: tex.near }, uCtxR: { value: new THREE.Vector4(ctx.tex.c[0] - ctx.tex.near, ctx.tex.c[1] - ctx.tex.near, ctx.tex.near * 2, ctx.tex.near * 2) }, uBoard: U.uBoard, uNoise: U.uNoise, uSummer: U.uSummer, uTint: { value: 0 }, uPxm: { value: 1 } }); this.tex = tex;
    U.uBoard.value.set(meta.x0, meta.y0, meta.x1 - meta.x0, meta.y1 - meta.y0); const nd = new THREE.DataTexture(d.bin.ndvi, meta.nx, meta.ny, THREE.RedFormat); nd.minFilter = nd.magFilter = THREE.LinearFilter; nd.unpackAlignment = 1; nd.needsUpdate = true; u.uNdvi.value = nd;
    this.scene = new THREE.Scene(); this.paint(); const n = engine.q.map, opt = (w, h, samples = 0) => new THREE.WebGLRenderTarget(w, h, { samples, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: Math.min(8, engine.r.capabilities.getMaxAnisotropy()) });
    this.lv = SIDES.map((s) => ({ s, x: 1e9, y: 1e9, rt: opt(n, n), rect: new THREE.Vector4() })); const W = meta.x1 - meta.x0, H = meta.y1 - meta.y0, tall = tier.lean || engine.level < 2 ? Math.round(n * 1.5) : 5120; this.whole = H / tall; this.lv.push({ s: 0, x: 1e9, y: 0, rt: opt(Math.round((tall * W) / H), tall), rect: new THREE.Vector4(meta.x0, meta.y0, W, H) }); this.cam = new THREE.Camera(); this.version = 0; if (engine.q.msaa) this.fine = new THREE.WebGLRenderTarget(n, n, { samples: engine.q.msaa, depthBuffer: false }); /* one sheet with smooth edges on which all maps are painted in turn */ this.build(ctx);
  }

  paint() {
    this.thin = []; const { d, st, u, scene } = this, N = { depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor, transparent: true }, lin = (h) => hex(h);
    const add = (g, m) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = scene.children.length; scene.add(q); return q; }, M = (vs, fs, uni, o = {}) => plain(`precision highp float; uniform mat4 uVP; ${vs}`, `precision highp float; uniform sampler2D uNoise; ${fs}`, { ...u, ...uni }, { ...N, ...o });
    const { x0, y0, x1, y1 } = d.meta, board = geometry({ position: [new Float32Array([x0, y0, x1, y0, x1, y1, x0, y1]), 2] }, new Uint32Array([0, 1, 2, 0, 2, 3]));
    // open land: satellite colour and greenness, broken up by noise
    add(board, M(`in vec2 position; out vec2 vP; void main(){ vP = position; gl_Position = uVP*vec4(position,0.,1.); }`, `in vec2 vP; out vec4 o; uniform sampler2D uNdvi, uCtx; uniform vec4 uBoard, uCtxR; uniform float uSummer; void main(){ float n = texture(uNoise,vP*.013).r, m = texture(uNoise,vP*.07).g, g = texture(uNdvi,(vP-uBoard.xy)/uBoard.zw+(vec2(m,n)-.5)*.004).r; float gr = smoothstep(.16,.42,g+(n-.5)*.16+(m-.5)*.12); vec3 s = texture(uCtx,(vP-uCtxR.xy)/uCtxR.zw).rgb;
      vec3 grass = mix(mix(vec3(.47,.44,.33),vec3(.41,.41,.29),n), mix(vec3(.33,.37,.23),vec3(.44,.43,.29),n), uSummer), soil = mix(vec3(.55,.51,.44),vec3(.63,.58,.50),m); vec3 c = mix(soil,grass,gr); float l = dot(s,vec3(.3,.5,.2)); c = mix(c, c*(.6+l*1.25), .5); o = vec4(c, mix(.64,1.,gr)); }`, {}, { blending: THREE.NoBlending }));
    const area = M(`in vec2 position; in vec4 aCol; out vec4 vC; out vec2 vP; void main(){ vC = aCol; vP = position; gl_Position = uVP*vec4(position,0.,1.); }`, `in vec4 vC; in vec2 vP; layout(location=0) out vec4 o; uniform float uSummer; void main(){ vec3 c = vC.rgb; if (vC.a > .8) { float n = texture(uNoise,vP*.021).r, m = texture(uNoise,vP*.11).g; float f = texture(uNoise,mat2(.8,.6,-.6,.8)*vP*.043+.31).b, h = texture(uNoise,mat2(.39,-.92,.92,.39)*vP*.29+.7).r; c *= .86+.28*n; c = mix(c, vec3(.45,.43,.27), (1.-uSummer)*clamp(.30+.75*f,0.,1.)*.72); /* dry in autumn, in patches of every size */ c = mix(c, vec3(.47,.42,.33), smoothstep(.50,.78,m*.46+f*.30+h*.24)*.42); } /* trodden earth shows through, with no edge to it */ else c *= .93+.14*texture(uNoise,vP*.05).g; o = vec4(c, vC.a); }`, {}, { blending: THREE.NoBlending });
    const b = d.bin, polys = [], edge = { water: [], park: [] }; for (let i = 0, r = 0, k = 0; i < b.a_class.length; i++) { const name = d.areas[b.a_class[i]], rings = []; for (let j = 0; j < b.a_rings[i]; j++, r++) { const o = []; for (let n = 0; n < b.a_rn[r]; n++, k++) o.push([b.a_xy[k * 2] / 10, b.a_xy[k * 2 + 1] / 10]); rings.push(curve(o, true, 0.5)); } const mid = name === 'pitch' ? [0, 1].map((e) => { const v = rings[0].map((p) => p[e]); return (Math.min(...v) + Math.max(...v)) / 2; }) : null, near = (l) => l?.find((o) => Math.hypot(o.at(-2) - mid[0], o.at(-1) - mid[1]) < 4), odd = mid && near(d.sport?.odd), s = odd ? ODD[odd[1]] : mid && near(d.sport?.gone) ? null : AREA[name]; if (s) polys.push({ rings, col: lin(s[0]), a: s[1] }); if (edge[name]) for (const q of rings) edge[name].push({ pts: [...q, q[0]], w: 0.12 }); }
    add(fill(polys), area);
    // worn soil and shade along walls
    const skirts = []; let k = 0, r = 0; for (let i = 0; i < b.b_rings.length; i++) for (let j = 0; j < b.b_rings[i]; j++, r++) { const o = []; for (let n = 0; n < b.b_rn[r]; n++, k++) o.push([b.b_xy[k * 2] / 10, b.b_xy[k * 2 + 1] / 10]); if (b.b_kind[i] !== 11) skirts.push({ pts: [...o, o[0]], w: b.b_kind[i] === 1 ? 3.2 : 2 }); }
    /** Lines never get narrower than a pixel of the map; what they are wider than in truth (w), they are painted fainter, so that from afar they do not swell */
    const strip = (g, w, col, a, extra = '', uni = {}) => { const q = add(g, M(`in vec2 position, aDir, aInfo; uniform float uPxm; out vec3 vI; out vec2 vP; void main(){ float h = max(aInfo.x, ${extra === 'soft' ? '0.' : 'uPxm*.55'}); vI = vec3(sign(aDir.x+aDir.y*.001)*0.+length(aDir) > 0. ? 1. : 0., aInfo.y, h); vP = position+aDir*h; gl_Position = uVP*vec4(vP,0.,1.); }`, `in vec3 vI; in vec2 vP; layout(location=0) out vec4 o; uniform vec4 uC; uniform vec2 uDash; void main(){ float n = texture(uNoise,vP*.31).g; ${extra === 'dash' ? 'if (mod(vI.y,uDash.x+uDash.y) > uDash.x) discard;' : ''} ${extra === 'paint' || extra === 'dash' ? 'if (n > .80) discard;' : ''} o = vec4(uC.rgb*(.92+.16*n), uC.a); }`, { uC: { value: new THREE.Vector4(...lin(col), a) }, uDash: { value: new THREE.Vector2(3, 5) }, ...uni }, { blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendSrcAlpha: THREE.ConstantAlphaFactor, blendDstAlpha: THREE.OneMinusConstantAlphaFactor })); this.thin.push([q.material, w]); return q; };
    strip(ribbon(skirts, false), 2, '#8d8576', 0.6);
    // grass on the banks beside the avenues: yellow and dry on the slopes that face the sun all day, greener on the others
    add(fill(BANKS.map((b) => { const n = Math.round((b.y[1] - b.y[0]) / 10), ys = Array.from({ length: n + 1 }, (_, i) => b.y[0] + ((b.y[1] - b.y[0]) * i) / n), at = (t) => (y, i) => [foot(b, y) + b.s * (t && t + 2.5 * Math.sin(i * 2.1 + y)), y]; return { rings: [[...ys.map(at(0)), ...ys.map((y, i) => at(form(b, y).run + 3)(y, i)).reverse()]], col: [b.dry, 0, 0], a: 0.95 }; })), M(`in vec2 position; in vec4 aCol; out vec4 vC; out vec2 vP; void main(){ vC = aCol; vP = position; gl_Position = uVP*vec4(position,0.,1.); }`, `in vec4 vC; in vec2 vP; layout(location=0) out vec4 o; uniform float uSummer; void main(){ float n = texture(uNoise,vP*.019).r, m = texture(uNoise,vP*.083+.4).g, f = texture(uNoise,vP*.41+.2).b, dry = clamp(vC.r*.86+(n-.5)*1.3+(m-.5)*1.5,0.,1.);
      vec3 c = mix(vec3(.35,.40,.24), vec3(.55,.50,.335), dry); c = mix(c, vec3(.53,.47,.37), smoothstep(.60,.80,m)*.6)*(.72+.56*f); o = vec4(mix(c, vec3(.50,.46,.32), .5*(1.-uSummer)), vC.a); }`, {}, { blending: THREE.NoBlending }));
    // surfaces
    const by = Object.fromEntries(st.surf.map((n) => [n, []])); { const B = st.bin; let q = 0, v = 0; for (let i = 0; i < B.s_c.length; i++) { const name = st.surf[B.s_c[i]], rings = []; for (let j = 0; j < B.s_r[i]; j++, q++) { const o = []; for (let n = 0; n < B.s_rn[q]; n++, v++) o.push([st.s_xy[v * 2], st.s_xy[v * 2 + 1]]); rings.push(curve(o, true)); } by[name].push({ rings, col: lin(SURF[name][0]), a: SURF[name][1] }); } }
    const hard = M(`in vec2 position; in vec4 aCol; out vec4 vC; out vec2 vP; void main(){ vC = aCol; vP = position; gl_Position = uVP*vec4(position,0.,1.); }`, `in vec4 vC; in vec2 vP; layout(location=0) out vec4 o; void main(){ float n = texture(uNoise,vP*.017).r, m = texture(uNoise,vP*.083+.3).g; vec3 c = vC.rgb*(.86+.28*n)*(.94+.12*m); if (vC.a < .1) { float q = texture(uNoise,vP*.006+.7).a; c *= .93+.12*smoothstep(.2,.5,q); } o = vec4(c, vC.a); }`, {}, { blending: THREE.NoBlending });
    strip(ribbon(strokes(), false), 0.5, '#dcd8cc', 0.12); // white words on the slope over the lake
    if (st.graves?.length) add(fill(beds(st.graves).map(({ ring, col }) => ({ rings: [ring], col: lin(col), a: 0.5 }))), hard); // plots of the cemeteries
    // a kind that is a colour stands for smooth rubber or paint; neighbours in the list that look alike are one mesh
    // the ground of the shopping centre, the college and the swimming pool lies under the pavements of the two avenues; bare earth and grass that reach the kerb lie over them
    // turf and shingle of the park round the small lake lie under all ways; what has a ~ before its name comes over the pavements too
    const own = (late) => { const look = { turf: ['#435a31', 0.95, hard], shingle: ['#7d7a71', 0.6, hard], paving: ['#aea591', 0.4, hard], asphalt: [...SURF.parking, hard], slabs: ['#a39e95', SURF.sidewalk[1], hard], cobble: ['#7a777a', SURF.sidewalk[1], hard], concrete: ['#aaa69c', 0.465, hard], grass: ['#66733f', 0.95, area], lawn: ['#55663a', 0.95, area], earth: [...SURF.dirt, hard], verge: ['#5e6841', 0.95, area] }; let run = [], last; const flush = () => { if (run.length) add(fill(run), last); run = []; }; for (const [k, ring] of [...BLOCK, ...SOLO, ...ROWS]) if ((k === 'turf' || k === 'shingle' ? 0 : k === 'earth' || k === 'verge' || k[0] === '~' ? 2 : 1) === late) { const n = k.replace('~', ''), [col, al, mat] = look[n] ?? [n, 0.53, hard]; if (mat !== last) flush(); last = mat; run.push({ rings: [ring], col: lin(col), a: al }); } flush(); };
    for (const n of ['dirt', 'trail', 'walk', 'parking', 'service', 'sidewalk', 'road', 'buslane', 'cycle']) { if (n === 'dirt') own(0); if (n === 'sidewalk') own(1); if (n === 'road') own(2); if (by[n].length) add(fill(by[n]), hard); }
    if (st.lanes?.length) strip(ribbon(st.lanes.map((l) => ({ ...l, pts: curve(l.pts, false, 0.4) }))), 6, '#716e68', SURF.service[1]); // worn and dusty asphalt between the private houses (homes.js)
    add(fill([{ rings: [SQUARE], col: lin(SURF.service[0]), a: SURF.service[1] }]), hard); // the square round the traffic circle
    { const h = Object.values(d.models || {}).find((m) => m.form === 'aframe'); if (h) for (const [ring, col, a] of EARTH) add(fill([{ rings: [ring.map(([x, y]) => [h.x + x * Math.cos(h.a) - y * Math.sin(h.a), h.y + x * Math.sin(h.a) + y * Math.cos(h.a)])], col: lin(col), a }]), hard); }
    { const f = field(); add(geometry({ position: [new Float32Array(f.P), 2], aT: [new Float32Array(f.T), 1] }, new Uint32Array(f.I)), M(`in vec2 position; in float aT; out float vT; out vec2 vP; void main(){ vT = aT; vP = position; gl_Position = uVP*vec4(position,0.,1.); }`, FIELD_FS, {}, { blending: THREE.NoBlending })); }
    { const s = lane(); add(geometry({ position: [new Float32Array(s.P), 2], aT: [new Float32Array(s.T), 3] }, new Uint32Array(s.I)), M(`in vec2 position; in vec3 aT; out vec3 vT; out vec2 vP; void main(){ vT = aT; vP = position; gl_Position = uVP*vec4(position,0.,1.); }`, STRIP_FS, {}, { blending: THREE.NoBlending })); }
    // the corner at the Public Service Hall: lawns, poured concrete, the bus parking with its yellow marks
    { const cast = M(`in vec2 position; in vec4 aCol; out vec4 vC; out vec2 vP; void main(){ vC = aCol; vP = position; gl_Position = uVP*vec4(position,0.,1.); }`, CAST_FS, {}, { blending: THREE.NoBlending }); for (const { ring, col, kind } of SURFACES) add(fill([{ rings: [ring], col: lin(col), a: kind || 0.95 }]), kind ? cast : area); strip(ribbon(marks()), 0.18, '#f0b023', 0.465); }
    strip(ribbon(LINES.map((pts) => ({ pts, w: 0.11 }))), 0.11, '#d2d2cc', 0.02, 'paint'); // bays by the shopping centre, the college and the swimming pool
    add(fill([{ rings: [LIP], col: lin('#a39d92'), a: 0.465 }]), hard); // poured concrete along the top of the stairs to the underground passage
    // pitches and courts, each with its lines
    if (d.sport) { const s = sheets(d.sport.list), f = (a, n) => [new Float32Array(a), n]; add(geometry({ position: f(s.P, 2), aU: f(s.U, 2), aH: f(s.H, 2), aK: f(s.K, 4), aA: f(s.A, 3), aB: f(s.B, 3) }, new Uint16Array(s.I)), M(PITCH_VS, PITCH_FS, {}, { blending: THREE.NoBlending })); }
    if (st.bays?.length) add(fill(st.bays.map((r) => ({ rings: [r], col: lin('#636362'), a: SURF.service[1] }))), hard); // floors of the recesses for waste containers
    // paint and kerbs
    const L = st.lines.map(() => []); { const B = st.bin; let v = 0; for (let i = 0; i < B.l_k.length; i++) { const o = []; for (let n = 0; n < B.l_n[i]; n++, v++) o.push([st.l_xy[v * 2], st.l_xy[v * 2 + 1]]); L[B.l_k[i]].push(curve(o)); } } this.kerbs = L[0]; const W = (l, w) => l.map((pts) => ({ pts, w }));
    strip(ribbon(W(L[0], 0.62), false), 0.62, '#79776f', 0.2); strip(ribbon(W(L[0], 0.2), false), 0.2, '#b4b2ac', 0.3); strip(ribbon(W(L[1], 0.14), false), 0.14, '#d9d9d4', 0.02, 'paint'); strip(ribbon(W(L[2], 0.14), false), 0.14, '#d9d9d4', 0.02, 'dash'); strip(ribbon(W(L[3], 0.15), false), 0.15, AMBER, 0.02, 'paint'); strip(ribbon(W(L[4], 0.4), false), 0.4, '#d9d9d4', 0.02, 'paint');
    // bus lane and bicycle lane: yellow lines broken where cars turn across, two white lines, white blocks where cars cross the bicycle lane; then arrows, zigzags and words
    strip(ribbon(W(L[5], 0.15), false), 0.15, AMBER, 0.02, 'dash', { uDash: { value: new THREE.Vector2(0.9, 0.6) } }); strip(ribbon(W(L[6], 0.15), false), 0.15, '#c6bfae', 0.02, 'paint'); strip(ribbon(W(L[7], 0.45), false), 0.45, '#d9d9d4', 0.02, 'dash', { uDash: { value: new THREE.Vector2(0.45, 0.5) } });
    { const { arrows, zigzags, words } = lanePaint(st.marks); add(fill([...arrows.map((r) => ({ rings: [r], col: lin(LEMON), a: 0.02 })), ...WHITE.map((r) => ({ rings: [r], col: lin('#d9d9d4'), a: 0.02 })), ...laneArrows().map((r) => ({ rings: [r], col: lin('#c2c1ba'), a: 0.02 }))]), hard); strip(ribbon(W(zigzags, 0.12), false), 0.12, LEMON, 0.02, 'paint'); strip(ribbon(W(words, 0.2), false), 0.2, LEMON, 0.02, 'paint'); }
    const zebra = [], red = []; for (const [x, y, a, w, plain] of [...d.cross.map((q) => { const p = PLAIN.find((p) => p[0] === q[0] && p[1] === q[1]); return p ? [...p.slice(2), true] : q; }), ...JABIDZE, ...KETS, ...TEMKA]) { const c = Math.cos(a), s = Math.sin(a), n = Math.max(3, Math.round(w / 1.0)), bar = (i) => { const t = ((i + 0.5) / n - 0.5) * (w - 0.6), q = [x - s * t, y + c * t]; return { pts: [[q[0] - c * 1.6, q[1] - s * 1.6], [q[0] + c * 1.6, q[1] + s * 1.6]], w: 0.48 }; }; for (let i = 0; i < n; i++) { zebra.push(bar(i)); if (i && !plain && onMain(x, y)) red.push(bar(i - 0.5)); } } strip(ribbon(red, false), 0.48, '#a8615c', 0.02, 'paint'); /* on the two avenues the gaps are painted red */ strip(ribbon(zebra, false), 0.48, '#d6d6d1', 0.02, 'paint');
    strip(ribbon(d.streams.map((s) => ({ pts: Array.from({ length: s.length / 2 }, (_, i) => [s[i * 2] / 10, s[i * 2 + 1] / 10]), w: 2.2 }))), 2.2, '#5a6256', 0.4);
    // microdistrict colours, shown on demand
    this.tints = d.md.map((m, i) => { const q = add(fill([{ rings: [m.ring], col: [1, 1, 1], a: 0 }]), M(`in vec2 position; void main(){ gl_Position = uVP*vec4(position,0.,1.); }`, `out vec4 o; uniform vec3 uC; uniform float uTint; void main(){ o = vec4(uC, uTint); }`, { uC: { value: new THREE.Vector3(0.5, 0.5, 0.5) } }, { blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); q.visible = false; return q; });
  }
  setTint(cols, k) { this.tints.forEach((q, i) => { q.visible = k > 0; if (cols) q.material.uniforms.uC.value.set(...hex(cols[i])); }); if (this.u.uTint.value !== k) { this.u.uTint.value = k; this.refresh(); } }
  /** Wheel tracks in the class of the maps, from the first rain or snow on; until then nothing asks for them */
  roll() {
    if (this.rolled) return; this.rolled = true; const { P, U: V, I } = lanesOf(this.d, this.st), q = new THREE.Mesh(geometry({ position: [P, 2], aU: [V, 3] }, I), plain(`precision highp float; uniform mat4 uVP; ${TRACK_VS}`, `precision highp float; uniform sampler2D uNoise; ${TRACK_FS}`, this.u, { depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendEquationAlpha: THREE.MaxEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }));
    q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = this.scene.children.length; this.scene.add(q); this.refresh();
  }
  /** Water on the streets for this picture: where their mirror lies, how much of it is needed. at: the place looked at, high: height of the eye over it, down: angle of the view below the horizon */
  wet(wx, at, high, down) {
    const { e, gu: g, d } = this, on = U.uWet.value > 0.003 || U.uSnow.value > 0, s = g.uStreet.value; if (g.uHeatK.value === 0) g.uHeat.value = U.uHgt.value; if (!on) { e.street?.lay(null); s.set(0, 0, 0, 0); return; } this.roll();
    const deg = (down * 180) / Math.PI, K = !tier.level || tier.lean || g.uWaterK.value ? 0 : smooth(0.03, 0.09, U.uWet.value) * (1 - smooth(38, 50, deg)) * (1 - smooth(260, 420, high));
    if (K > 0.004) {
      if (!e.street) { const m = (e.street = new Mirror(tier.level > 1 ? 0.5 : 0.4, true)), none = (this.none = new THREE.DataTexture(new Uint8Array(4), 1, 1)); none.needsUpdate = true; g.uMir.value = m.vp; let keep; /* while it is drawn nothing may read it */ m.begin = () => { keep = [s.w, g.uWater.value]; s.w = 0; g.uWater.value = none; U.uGleam.value = 1 + 15 * U.uNight.value; }; m.end = () => { s.w = keep[0]; g.uWater.value = keep[1]; U.uGleam.value = 1; }; m.shown = (t) => { g.uWater.value = t; }; }
      const r = clamp(high * 0.5 + 14, 14, 60), z = (x, y) => d.ground(clamp(x, d.meta.x0 + 1, d.meta.x1 - 1), clamp(y, d.meta.y0 + 1, d.meta.y1 - 1)), [x, y] = at, a = z(x + r, y), b = z(x - r, y), c = z(x, y + r), f = z(x, y - r), dx = clamp((a - b) / (2 * r), -0.09, 0.09), dy = clamp((c - f) / (2 * r), -0.09, 0.09), l = Math.hypot(dx, dy, 1); e.street.lay([x, y, z(x, y)], [-dx / l, -dy / l, 1 / l]); g.uWater.value = e.street.rt.texture;
    } else e.street?.lay(null);
    s.set(K > 0.004 ? K : 0, +(g.uHeatK.value === 0), clamp((wx?.rain || 0) / 3), (WIDE * (tier.level > 1 ? 0.5 : 0.4)) / U.uPx.value);
  }
  refresh() { for (const l of this.lv) l.x = 1e9; this.e.dirty = true; }

  build(ctx) {
    const { d, e } = this, { nx, ny, x0, y0 } = d.meta, D = d.D, z = shallow(d), { on, flat } = d.banks, node = (i, j) => clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1), T = 26, tex = (this.gu = { uL0: { value: this.lv[0].rt.texture }, uL1: { value: this.lv[1].rt.texture }, uL2: { value: this.lv[2].rt.texture }, uL3: { value: this.lv[3].rt.texture }, uR: { value: this.lv.map((l) => l.rect) }, uContour: { value: 0 }, uHeat: { value: null }, uHeatK: { value: 0 }, uHeatP: { value: 0 }, uWaterM: { value: 0 }, uWater: { value: null }, uWaterK: { value: 0 }, uWaterR: { value: new THREE.Vector4() }, uCut: { value: new THREE.Vector4(0, 0, 0, 0) }, uStreet: { value: new THREE.Vector4() }, uMir: { value: new THREE.Matrix4() } });
    const mat = material(`in vec3 position, normal; out vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = uVP*vec4(position,1.); }`, GROUND_FS, tex), dep = plain(`${HEAD} in vec3 position; out vec2 vQ; void main(){ vQ = position.xy; gl_Position = uVP*vec4(position-vec3(0.,0.,.25),1.); }`, `precision highp float; in vec2 vQ; out vec4 o; ${PIT} void main(){ if (pit(vQ)) discard; o = vec4(1.); }`, e.depthUniforms(), { side: THREE.DoubleSide });
    const parts = [];
    for (let tj = 0; tj < ny - 1; tj += T) for (let ti = 0; ti < nx - 1; ti += T) { // tiles, so that only what is in view is drawn
      const w = Math.min(T, nx - 1 - ti) + 1, h = Math.min(T, ny - 1 - tj) + 1, p = new Float32Array(w * h * 3), n = new Float32Array(w * h * 3), ix = []; let lo = 1e9, hi = -1e9;
      for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 3) { const I = ti + i, J = tj + j, v = z[node(I, J)], q = d.z[node(I, J)] === flat[node(I, J)] ? flat : d.z /* the street below a bank does not lean towards it */, dx = (q[node(I + 1, J)] - q[node(I - 1, J)]) / (2 * D), dy = (q[node(I, J + 1)] - q[node(I, J - 1)]) / (2 * D), l = Math.hypot(dx, dy, 1); p.set([x0 + I * D, y0 + J * D, v], k); n.set([-dx / l, -dy / l, 1 / l], k); lo = Math.min(lo, v); hi = Math.max(hi, v); if (i < w - 1 && j < h - 1 && !on[J * nx + I] && !covered(d, I, J)) { const a = j * w + i; ix.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); } }
      const cx = x0 + (ti + w / 2) * D, cy = y0 + (tj + h / 2) * D; parts.push({ a: { position: [p, 3], normal: [n, 3] }, ix, sphere: [cx, cy, (lo + hi) / 2, Math.hypot(w * D, h * D, hi - lo) / 2 + 5] });
    }
    { const { x0: X, y0: Y, D: F, nx: w, ny: h, z: f } = d.fine, p = new Float32Array(w * h * 3), n = new Float32Array(w * h * 3), ix = []; let lo = 1e9, hi = -1e9; // the part with the finer grid
      for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 3) { const x = X + i * F, y = Y + j * F, v = f[k / 3], dx = (d.ground(x + F, y) - d.ground(x - F, y)) / (2 * F), dy = (d.ground(x, y + F) - d.ground(x, y - F)) / (2 * F), l = Math.hypot(dx, dy, 1); p.set([x, y, v], k); n.set([-dx / l, -dy / l, 1 / l], k); lo = Math.min(lo, v); hi = Math.max(hi, v); if (i < w - 1 && j < h - 1) { const a = j * w + i; ix.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); } }
      parts.push({ a: { position: [p, 3], normal: [n, 3] }, ix, sphere: [X + (w * F) / 2, Y + (h * F) / 2, (lo + hi) / 2, Math.hypot(w * F, h * F, hi - lo) / 2 + 5] }); }
    { const { P, N, I } = earth(d.banks), by = new Map(); /* the finer ground beside the avenues, in stretches of 200 m */ for (let i = 0; i < I.length; i += 3) { const k = `${Math.floor(P[I[i] * 3] / 60)},${Math.floor(P[I[i] * 3 + 1] / 200)}`; by.has(k) || by.set(k, []); by.get(k).push(I[i], I[i + 1], I[i + 2]); }
      for (const ix of by.values()) { const at = new Map(), p = [], n = [], jx = ix.map((v) => { let o = at.get(v); if (o == null) { at.set(v, (o = p.length / 3)); p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); n.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); } return o; }), c = [0, 1, 2].map((e) => { let lo = 1e9, hi = -1e9; for (let i = e; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); } return [(lo + hi) / 2, (hi - lo) / 2]; }); parts.push({ a: { position: [new Float32Array(p), 3], normal: [new Float32Array(n), 3] }, ix: jx, sphere: [c[0][0], c[1][0], c[2][0], Math.hypot(c[0][1], c[1][1], c[2][1]) + 5] }); } }
    for (const [g, chunks] of joins(parts)) mirrored(batch(e, g, chunks, mat, { depth: dep, maps: [true, true, true], order: 5 }).mesh); // some 150 tiles and stretches in three or four draws; this material and its shadow material draw nothing else
    this.mat = mat; void ctx;
  }
  /** Repaints the maps whose window no longer fits: `dir` is where the camera looks, the rest see nest(). One per frame while moving, all when `force` */
  update(eye, dir, high, low, px, force) { return this.lay(nest(high, low, px, this.lv[0].rt.width, this.whole).map((f) => f && [eye[0] + dir[0] * f[0], eye[1] + dir[1] * f[0], f[1]]), force); }
  /** fit: middle and side of each map, or null for one that is not needed. While fingers move the map on a phone the old maps serve longer; `more` says that something is still to be painted */
  lay(fit, force) {
    let done = 0; this.more = false; const slack = tier.lean && !force && !this.e.quiet ? 2.6 : 1; for (let i = this.lv.length - 1; i >= 0; i--) {
      const l = this.lv[i], n = l.rt.width; if (i === 3) { if (l.x < 1e8) continue; l.x = 0; }
      else { const f = fit[i]; if (!f) { l.x = 1e9; l.rect.set(1e7, 1e7, 1, 1); continue; } const k = f[2] / l.s, s = k > 1 + 0.3 * slack || k < 1 / (1 + 0.25 * slack) || force ? f[2] : l.s, [x, y] = f; const off = Math.max(Math.abs(x - l.x), Math.abs(y - l.y)) / l.s; if (Math.abs(s / l.s - 1) < 0.02 && off < 0.07 * slack) { this.more ||= slack > 1 && (off > 0.07 || k > 1.3 || k < 0.8); continue; } if (!force && done) { this.more = true; continue; } l.s = s; const t = (s / n) * 16; l.x = Math.round(x / t) * t; l.y = Math.round(y / t) * t; l.rect.set(l.x - s / 2, l.y - s / 2, s, s); }
      this.draw(l); done++;
    } if (done) { this.e.r.setRenderTarget(null); this.version++; } return done;
  }
  /** Paints one map; a large one piece by piece on the sheet with smooth edges */
  draw(l) {
    const r = this.e.r, R = l.rect, { width: w, height: h } = l.rt, to = this.fine, n = to ? to.width : 0, m = (this.u.uPxm.value = R.z / w); for (const [q, wide] of this.thin) q.blendAlpha = Math.min(wide / (m * 1.1), 1);
    for (let y = 0; y < h; y += n || h) for (let x = 0; x < w; x += n || w) { const [a, b, c, d] = to ? [x / w, y / h, n / w, n / h] : [0, 0, 1, 1], X = R.x + a * R.z, Y = R.y + b * R.w, W = c * R.z, H = d * R.w; this.u.uVP.value.set(2 / W, 0, 0, (-2 * X) / W - 1, 0, 2 / H, 0, (-2 * Y) / H - 1, 0, 0, 0, 0, 0, 0, 0, 1); r.setRenderTarget(to || l.rt); r.render(this.scene, this.cam); if (to) { l.rt.viewport.set(x, y, n, n); copy(r, to.texture, l.rt, x, y); } }
    l.rt.viewport.set(0, 0, w, h);
  }
}

const GROUND_FS = PIT + /* glsl */ `in vec3 vP, vN; out vec4 o; uniform sampler2D uL0, uL1, uL2, uL3, uHeat, uWater; uniform vec4 uR[4], uWaterR, uCut; uniform float uContour, uHeatK, uHeatP, uWaterK, uWaterM;
${WET}vec4 lv(sampler2D t, int i, vec2 p, vec2 X, vec2 Y, float a, out float k){ vec2 s = 1./uR[i].zw, q = (p-uR[i].xy)*s, e = abs(q-.5); k = smoothstep(a,.495,max(e.x,e.y)); return k < 1. ? textureGrad(t,q,X*s,Y*s) : vec4(0.); }
/** The sharpest map that covers a place, mixed into the next one at its edge; maps that do not reach it are not read */
vec4 layer(vec2 p){ vec2 X = dFdx(p), Y = dFdy(p); float k0, k1, k2; vec4 c0 = lv(uL0,0,p,X,Y,.42,k0); if (k0 <= 0.) return c0; vec4 c1 = lv(uL1,1,p,X,Y,.44,k1); if (k1 <= 0.) return mix(c0,c1,k0); vec4 c2 = lv(uL2,2,p,X,Y,.44,k2); if (k2 > 0.) c2 = mix(c2,textureGrad(uL3,(p-uR[3].xy)/uR[3].zw,X/uR[3].zw,Y/uR[3].zw),k2); return mix(c0,mix(c1,c2,k1),k0); }
uniform vec4 uSeason;
/** Leaves (or petals) lying on the ground: one turned oval in each cell of two grids. cover: share of the cells that hold one */
vec3 strewn(vec2 p, float cover, float leaf, out float a){ a = 0.; vec3 col = vec3(0.); for (int i = 0; i < 3; i++) { vec2 g = p*(8.5+float(i)*2.3)+float(i)*vec2(3.7,9.1), c = floor(g); vec2 h = hash22(c+float(i)*17.), f = fract(g)-.5-(h-.5)*.5; float t = hash2(c*1.7+float(i)*5.); if (t > cover*1.1) continue; float an = h.x*6.283, s = sin(an), k = cos(an); f = vec2(f.x*k-f.y*s,f.x*s+f.y*k); float r = length(f*vec2(1.,1.75)), e = smoothstep(.42,.34,r); if (e <= 0.) continue; float q = fract(t*37.+h.y); vec3 l = leaf > .5 ? (q < .35 ? vec3(.58,.36,.06) : q < .6 ? vec3(.48,.22,.045) : q < .8 ? vec3(.28,.14,.06) : vec3(.44,.10,.03))*(uSeason.z > .5 ? 1. : .62) : vec3(.90,.74,.79); l *= .72+.45*h.y+.18*smoothstep(.06,.0,abs(f.y)); col = mix(col,l,e); a = max(a,e); } return col; }
bool inside(vec2 p){ return p.x>-1000.&&p.x<1290.&&p.y>-1760.&&p.y<2130.&&!(p.x>110.&&p.y<-1480.+(p.x-110.)*.724576); }
vec4 wat(vec2 q){ vec2 i = floor(q-.5), f = q-.5-i; ivec2 p = ivec2(i), m = textureSize(uWater,0)-1; return mix(mix(texelFetch(uWater,clamp(p,ivec2(0),m),0),texelFetch(uWater,clamp(p+ivec2(1,0),ivec2(0),m),0),f.x), mix(texelFetch(uWater,clamp(p+ivec2(0,1),ivec2(0),m),0),texelFetch(uWater,clamp(p+ivec2(1,1),ivec2(0),m),0),f.x), f.y); }
vec3 leaf(float t){ t = clamp(t,0.,1.); vec3 a = vec3(.62,.52,.42), b = vec3(.86,.80,.52), c = vec3(.35,.62,.28), d = vec3(.03,.28,.12); return t < .33 ? mix(a,b,t*3.) : t < .66 ? mix(b,c,(t-.33)*3.) : mix(c,d,(t-.66)*2.95); }
vec3 deep_(float d){ vec3 a = vec3(.52,.76,.86), b = vec3(.19,.55,.76), c = vec3(.06,.30,.58), e = vec3(.015,.10,.30); return d < .15 ? mix(a,b,d/.15) : d < .5 ? mix(b,c,(d-.15)/.35) : mix(c,e,clamp((d-.5)/.8,0.,1.)); }
vec3 heat(float t){ t = clamp(t,0.,1.); vec3 a = vec3(.10,.09,.22), b = vec3(.45,.16,.42), c = vec3(.90,.42,.28), d = vec3(1.,.86,.47); return t < .33 ? mix(a,b,t*3.) : t < .66 ? mix(b,c,(t-.33)*3.) : mix(c,d,(t-.66)*2.95); }
void main(){ if (!inside(vP.xy) || pit(vP.xy)) discard; vec4 m = layer(vP.xy); vec3 alb = srgb(m.rgb); float k = m.a, dist = length(uCam-vP), nearK = 1.-smoothstep(25.,160.,dist), rough = .93; vec3 n = normalize(vN);
  float grass = smoothstep(.72,.95,k), slab = smoothstep(.15,.27,k)*(1.-smoothstep(.36,.45,k)), asph = 1.-smoothstep(.06,.2,k), pour = 1.-smoothstep(.008,.022,abs(k-.465)), court = 1.-smoothstep(.008,.022,abs(k-.53)), turf = 1.-smoothstep(.008,.022,abs(k-.58)), soil = clamp(1.-grass-slab-asph-pour-court-turf,0.,1.);
  if (nearK > .001) { vec4 a = noise(vP.xy*.9), b = noise(vP.xy*.21), f = noise(vP.xy*3.7); vec2 g = vec2(f.g-noise(vP.xy*3.7+vec2(.012,0.)).g, f.g-noise(vP.xy*3.7+vec2(0.,.012)).g);
    vec3 t = vec3(1.); t *= mix(1., .80+.42*f.b, asph*.9); float crack = 1.-smoothstep(.0035,.0085, abs(noise(vP.xy*.0137+.2).r+(b.r-.5)*.09+(a.g-.5)*.012-.47)); t *= 1.-.32*crack*asph; float patch_ = step(.74, noise(vP.xy*.011+.4).r); t *= 1.-.10*patch_*asph;
    vec2 sl = vec2(0.), X = dFdx(vP.xy), Y = dFdy(vP.xy); /* slope of the photographed grain (gfx/grain.js) */
    if (slab > .01) { vec2 u = vP.xy/.5, c = floor(u), q = u-c, w = max(fwidth(u),.008), e = min(q,1.-q), h = hash22(c); float far = smoothstep(.10,.45,max(w.x,w.y)), id = hash2(c), r = .016+.012*noise(vP.xy*.9).b; vec2 j = smoothstep(r*.5-w*.5,r*.5+w*.7,e); float gap = j.x*j.y; /* every slab is a cast of its own, some paler, a few sunk or tilted */
      vec4 k = grainTap(vP.xy/2.1+h*7.,X/2.1,Y/2.1,${GRAIN.concrete}.), d = grainAt(vP.xy,X,Y,${GRAIN.plaster}.,2.9); t *= mix(1., (.88+.24*id)*(4.*k.x*k.x)*mix(1.,d.x,.32)*mix(1.,mix(.42,1.,gap),1.-.72*far), slab); t *= mix(vec3(1.), vec3(1.03,1.,.95)+(h.x-.5)*vec3(.05,0.,-.05), slab);
      vec2 bev = (smoothstep(r*2.6,r*.4,e)*sign(.5-q))*-.35*(1.-far); sl += ((k.yz*2.-1.)*.8+d.yz*.6+bev+(h-.5)*.035)*slab; }
    if (pour > .01) { float br = noise(vec2(vP.x*.7,vP.y*9.)).b, gr = noise(vP.xy*2.3).g; t *= mix(1., (.90+.20*br)*(.91+.18*gr)*(1.-.18*smoothstep(.72,.80,f.g)), pour); }
    if (turf > .01) { float q = noise(mat2(.8,.6,-.6,.8)*vP.xy*.57).b, r = noise(mat2(.6,-.8,.8,.6)*vP.xy*.83+.3).b, h = noise(mat2(.92,.39,-.39,.92)*vP.xy*.19).g; t *= mix(1., (.62+.76*q)*(.74+.52*r)*(.88+.24*h), turf*(1.-smoothstep(14.,55.,dist))); } /* short pile, trodden here and there */ t *= mix(1., .95+.10*f.b, court);
    t *= mix(1., .80+.40*a.g, grass); t *= mix(1., .84+.32*a.g, soil);
    if (asph > .01) { vec4 q = grainAt(vP.xy,X,Y,${GRAIN.asphalt}.,3.); t *= mix(1., q.x, asph*.85); sl += q.yz*asph*.75; }
    if (pour > .01) { vec4 q = grainAt(vP.xy,X,Y,${GRAIN.concrete}.,1.9), d = grainAt(vP.xy+7.3,X,Y,${GRAIN.plaster}.,2.6); t *= mix(1., q.x*mix(1.,d.x,.5), pour); sl += (q.yz*.7+d.yz)*pour; }
    if (court > .01) { vec4 q = grainAt(vP.xy,X,Y,${GRAIN.asphalt}.,1.7); t *= mix(1., mix(1.,q.x,.4), court); sl += q.yz*court*.4; }
    if (soil > .01) { vec4 q = grainAt(vP.xy,X,Y,${GRAIN.soil}.,1.5); float gr = smoothstep(.50,.62,b.g+(a.b-.5)*.2); if (gr > .01) q = mix(q, grainAt(vP.xy,X,Y,${GRAIN.gravel}.,3.), gr); t *= mix(1., q.x, soil*.95); sl += q.yz*soil*1.1; }
    if (grass > .01) { vec4 q = grainAt(vP.xy,X,Y,${GRAIN.grass}.,2.); t *= mix(vec3(1.), q.x*(1.+q.w*vec3(-.55,.42,-.45)), grass); sl += q.yz*grass*1.1; }
    alb *= mix(vec3(1.-.08*grass), t, nearK); /* from afar the mean of what the grain does */ n = normalize(n+vec3((g*(.3*grass+.15*asph+.2*soil+.1*slab+.5*turf)+sl)*nearK, 0.)); }
  { vec4 b = noise(vP.xy*.0061+.13); float w = (b.r-.5)*.34+(b.g-.5)*.46+(b.b-.5)*.36; alb *= 1.+w*(.95*soil+.85*grass+.42*asph+.40*slab); alb = mix(alb, alb*vec3(1.10,.98,.80), clamp((b.g-.45)*1.6,0.,1.)*grass*.8); alb = mix(alb, alb*vec3(.80,.82,.78), smoothstep(.52,.80,b.g)*soil*.8); } // worn, dry and damp patches
  if (grass > .01) { vec4 q = noise(mat2(.8,.6,-.6,.8)*vP.xy*.047+.21), r = noise(vP.xy*.23+.6); float w = (q.r-.5)*.46+(r.g-.5)*.40+(q.b-.5)*(r.b-.5)*1.1; alb *= 1.+w*grass*1.3; alb = mix(alb, alb*vec3(1.22,1.03,.62), clamp((q.g-.42)*2.4,0.,1.)*(.4+1.2*r.r)*grass*.62); alb = lawn(alb, grass); } // tufts and thin places of a few metres, some of them dry
  if (grass > .01 && uSeason.y > 0.) alb = mix(alb, alb*vec3(.80,1.16,.50), grass*uSeason.y*.62);
  { vec4 T = texture(uAO,(vP.xy-uBoard.xy)/uBoard.zw); float dn = uSeason.w, open_ = 1.-asph*.55; if (dn > 0. && T.g > .02) { float far = smoothstep(14.,60.,dist), m = clamp(T.g*1.3,0.,1.)*dn*open_*(.45+.75*noise(vP.xy*.13).g); vec3 L = vec3(0.); float a = 0.; if (far < 1.) L = strewn(vP.xy, m*.92, 1., a); vec3 mean = mix(vec3(.36,.20,.055),vec3(.24,.14,.06),step(uSeason.z,.5)); alb = mix(alb, mix(L,mean*(.8+.4*noise(vP.xy*.6).g),far), mix(a,m*.62,far)); rough = mix(rough,.9,m); }
    if (dn < 0. && T.a > .02) { float far = smoothstep(9.,40.,dist), m = clamp(T.a*1.2,0.,1.)*-dn, a = 0.; vec3 L = vec3(0.); if (far < 1.) L = strewn(vP.xy*2.6, m*.62, 0., a); alb = mix(alb, mix(L,vec3(.74,.60,.64),far), mix(a,m*.30,far)); }
    if (uSeason.y > .05 && grass > .5 && dist < 90.) { vec2 g = vP.xy*7., c = floor(g); float h = hash2(c), z = smoothstep(.50,.72,noise(vP.xy*.045+.6).g); if (h < .16*z*uSeason.y) { vec2 f = fract(g)-.5-(hash22(c)-.5)*.6; float r = length(f); alb = mix(alb, h < .10*z ? vec3(.86,.58,.03) : h < .14*z ? vec3(.85,.84,.80) : vec3(.62,.04,.03), smoothstep(.24,.15,r)*(1.-smoothstep(35.,90.,dist))); } } } // flowers in the grass
  rough = mix(mix(rough,.97,grass),.62,court); float K = k*255., tr = clamp((K-4.5)/10.,0.,1.)*(1.-smoothstep(16.,20.,K))*(1.-smoothstep(1.,1.6,fwidth(K)/(1.5+50.*uPx*dist))) /* not on the way from asphalt to another class */, edge = 1.-smoothstep(.5,3.4,K), dry = 1.-max(grass,turf), W = uWet;
  if (uSnow > 0.) { // snow: patches of every size, thinner on the warmer asphalt; wheels melt two tracks in every lane, with grey slush beside them
    float a = patchy(vP.xy), c = noise(vP.xy*.37+.2).g, f = noise(vP.xy*1.7+.3).b, drive = asph*smoothstep(3.,4.2,K), h = uSnow*1.5-.55+(a-.5)*1.5+.12*grass-asph*(.24-.20*edge)-(1.-n.z)*1.2, cut = tr*asph*(.95+.9*(c-.5)+.5*(a-.5)); h += ((c-.5)*.30+(f-.5)*.14)*(1.-.6*dry*(1.-asph)); h -= cut;
    float s = smoothstep(.0,.20,h), thick = smoothstep(.05,.62,h), dirt = drive*(.45+.55*smoothstep(.0,.16,tr))*(.65+.7*c); vec3 snow = mix(vec3(.86,.89,.93)*(.93+.14*noise(vP.xy*.043+.5).g), vec3(.40,.385,.37)*(.8+.4*f), clamp(dirt*(1.-.35*thick)+(1.-thick)*.55*asph,0.,.92));
    W = max(uWet, clamp(uSnow*2.5,0.,1.)*asph*(1.-s)); float sl = noise(mat2(.80,.60,-.60,.80)*vP.xy*.73).r*.45+f*.30+c*.25; alb = mix(alb, vec3(.33,.32,.31), .55*smoothstep(.15,.6,tr)*asph*(1.-s)*smoothstep(.3,.9,uSnow)*mix(.35, smoothstep(.44,.60,sl), nearK)); /* slush left in the tracks */ alb = mix(alb, snow, s); rough = mix(rough,.8,s); W *= 1.-s; vec2 g = noise(vP.xy*.23).rg-noise(vP.xy*.23+.011).rg+(noise(vP.xy*1.3).rg-noise(vP.xy*1.3+.015).rg)*.35; n = normalize(n+vec3(g*1.1*s*nearK,0.)); }
  float film = 0., pud = 0., slope = .1, grain = 0.;
  if (W > .003) { // rain: a film that the stones of the asphalt pierce, less of it where wheels press it out; standing water along the kerbs and in old dents
    vec4 a = noise(vP.xy*.0193+.6), b = noise(mat2(.80,.60,-.60,.80)*vP.xy*.0071), c = noise(vP.xy*.117+.3), f = noise(vP.xy*2.9); float low = a.r*.50+b.r*.30+c.g*.20, h = low+(c.b-.5)*.10+(f.b-.5)*.06*nearK+edge*asph*.15-tr*asph*.09-soil*.05, top = mix(.86,.65,sqrt(W));
    pud = smoothstep(top, top+.035, h)*dry*(1.-.4*slab)*smoothstep(.985,.999,vN.z/length(vN)); film = smoothstep(.05,.75,W)*(asph*.80+slab*.62+pour*.6+court*.85+soil*.18+turf*.12)*(.62+.76*b.g)*(1.-.38*tr*asph); grain = f.b*nearK; film = clamp(film*mix(1., .72+.56*smoothstep(.30,.66,f.b+(f.g-.5)*.3), nearK*asph),0.,1.);
    slope = (.075*asph+.07*slab+.075*pour+.06*court+.25*soil+.2*turf+.2*grass)*(.75+.5*a.g)+.02*tr*asph; alb *= 1.-W*(.47*asph+.40*slab+.38*pour+.30*court+.36*soil+.17*max(grass,turf))*(.80+.40*low); alb *= 1.-.30*pud; rough = mix(rough,.8,W*dry); n = normalize(mix(n, vec3(0.,0.,1.), pud*.8)); }
  float sun = sunShadow(vP,normalize(vN)); vec3 c = shade(alb,n,vP,rough,0.,1.,sun);
  if (grass > .01) { vec3 v = normalize(uCam-vP); float low = clamp(1.-uSunDir.z,0.,1.), az = dot(normalize(v.xy+1e-4),normalize(uSunDir.xy+1e-4)), thru = max(-az,0.), back = max(az,0.), F = low*(1.-max(v.z,0.))*(1.5*thru*thru+.5*back*back); c *= mix(vec3(1.), soft_*.78+(1.-soft_)*(1.+F*vec3(1.25,1.05,.4)), grass); } // blades: a low sun shines through them towards whoever looks against it and lights their sides for whoever has it behind; they hide part of the sky from each other if (uStreet.w > 0. && W > .003) c = gloss(c, vP, normalize(vN), film, pud, slope, grain, sun, dist);
  if (uHeatK > 0.) { float ao = skyAO(vP.xy); vec4 q = texture(uHeat,(vP.xy-uBoard.xy)/uBoard.zw); float h = q.r, lum = (.25+.75*ao)*flat_()*1.05*(.8+.4*sun); if (uHeatP > 1.5) c = c*(1.-q.a*uHeatK)+q.rgb*lum*1.12*uHeatK; else c = mix(c, (uHeatP > .5 ? leaf(h) : heat(h))*lum, uHeatK); }
  if (uContour > 0.) { float h = (vP.z+440.)/5., l = 1.-smoothstep(.5,1.6,abs(fract(h+.5)-.5)/fwidth(h)); c = mix(c, c*.35, l*uContour*.6); }
  if (uWaterK > 0.) { vec4 w = wat((vP.xy-uWaterR.xy)/uWaterR.zw); float d = uWaterM < .5 ? w.x : w.y, a = uWaterM > 1.5 ? smoothstep(.03,.08,d) : .5*smoothstep(.004,.022,d)+.5*smoothstep(.022,.09,d); if (a > 0.) { float lum = flat_()*.9; vec3 q; if (uWaterM > 1.5) { float hv = max(w.w, d < .3 ? 0. : d*.3); q = hv < .3 && d < .3 ? vec3(.90,.74,.30) : hv < .6 && d < .5 ? vec3(.88,.45,.12) : hv < 1. && d < 1.2 ? vec3(.74,.20,.08) : vec3(.42,.03,.05); q *= lum; }
    else { vec2 f = vP.xy*.13+vec2(uTime*.05,-uTime*.03); vec3 wn = normalize(vec3((noise(f).rg-noise(f+.013).rg)*2.2, 1.)), v = normalize(vP-uCam), r = reflect(v,wn); r.z = abs(r.z); float fr = .02+.6*pow(1.-max(-dot(v,wn),0.),5.); q = mix(deep_(d)*lum, skyAt(r,1.5), fr)+uSunCol*sun*pow(max(dot(r,uSunDir),0.),260.)*1.5; } float rim = 1.-smoothstep(0.,1.3,abs(d-.06)/max(fwidth(d),1e-5)); c = mix(c, q, a*.93*uWaterK); c = mix(c, vec3(.02,.09,.2)*lum*2., rim*.5*uWaterK); } }
  if (uCut.w > .5) { float l = abs(dot(vP.xy,uCut.xy)-uCut.z), w = max(uPx*dist*1.6,.16); c = mix(c, vec3(1.,.09,.04)*flat_()*1.25, 1.-smoothstep(w*.6,w*1.2,l)); }
  o = vec4(fog(c,vP),soft_); }`;
