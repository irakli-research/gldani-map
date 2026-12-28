// Pitches and courts between the blocks: where they lie, what stands on them and how their surface is painted.
// The rectangles come from pipeline/sport.py. Blue courts, green cages, goals, hoops and seats follow three photographs of such places in the district;
// fences, goals, seats and floodlights of a single pitch are assumed, as nothing records them.
import { clamp, hash, hex } from '../util.js';

/** Surfaces: colour (display values), second colour, how it is drawn (see PITCH_FS), class of ground: .53 smooth coating, .58 artificial grass, .465 concrete, .64 sand, 1 grass */
export const KINDS = {
  court: ['#184d85', '#921f25', 1, 0.53], half: ['#7c332e', '#62282a', 2, 0.53], duo: ['#214a7a', '#3c70a4', 3, 0.53], cream: ['#b9af86', '#c29a92', 4, 0.53], rubber: ['#96502f', '#3d5f3b', 5, 0.53], clay: ['#874a36', '#874a36', 6, 0.53], hard: ['#a19c91', '#a19c91', 7, 0.465], sand: ['#bcab84', '#27507f', 8, 0.64],
  lime: ['#586932', '#586932', 9, 0.58], green: ['#365f28', '#365f28', 9, 0.58], dark: ['#264a29', '#264a29', 9, 0.58], pale: ['#7d8054', '#978b71', 10, 1], lawn: ['#6f8045', '#93896a', 10, 1],
};
/** Surfaces that are no rectangles: colour and class; a loop is the garden inside a running track, whose rubber src/rows/ovalplace.js lays */
export const ODD = { loop: ['#626b45', 0.95], skate: ['#a9a59b', 0.465], play: ['#a88a30', 0.53], tables: ['#234f7d', 0.53], run: ['#6d6d6f', 0.016], worn: ['#83845a', 0.95], paved: ['#aeaaa0', 0.33] };
export const turf = (k) => k === 'lime' || k === 'green' || k === 'dark';
/** Strip outside the lines of a court */
export const border = (W) => (W < 12 ? 0.9 : 1.1);

/** The rectangles with what follows from their kind and size. a: turn of the long side, L: length, W: width, tall: height of the fence, 0 for none */
export function pitches({ rects }) {
  return rects.map(([id, k, x, y, a, L, W, f], i) => {
    const q = (a * Math.PI) / 180, big = L > 80, field = f.includes('f'), o = { id, i, k, x, y, a: q, c: Math.cos(q), s: Math.sin(q), L, W, lines: f.includes('l') || field, field, bands: f.includes('s'), hoops: k === 'court' ? 'ends' : k === 'half' ? 'one' : f.includes('b') ? (k === 'cream' || k === 'hard' ? 'ends' : 'sides') : null, goals: turf(k) || k === 'cream' || k === 'pale' || k === 'lawn' || k === 'rubber' || (k === 'hard' && !f.includes('b')) ? (big ? [7.32, 2.44, 1.9] : field && W > 30 ? [5, 2.1, 1.4] : W < 9 ? [2.4, 1.7, 0.8] : [3, 2, 0.95]) : null, net: k === 'clay' || k === 'sand', masts: f.includes('m'), bare: f.includes('n') };
    o.tall = f.includes('o') ? 0 : k === 'half' || k === 'sand' ? 3 : k === 'court' ? 4.2 : k === 'hard' || k === 'duo' || k === 'cream' ? 3.4 : field ? 5 : 4.6 + 0.9 * hash(i * 7 + 2); o.rail = big && k !== 'lawn' ? 1.1 : 0; o.plinth = o.tall && turf(k) ? 0.22 + 0.16 * hash(i * 3 + 1) : 0; return o;
  });
}
/** From the pitch's own axes (u along, v across) to the board */
export const out = (p, u, v) => [p.x + u * p.c - v * p.s, p.y + u * p.s + v * p.c];
/** The other way round */
export const into = (p, x, y) => { const dx = x - p.x, dy = y - p.y; return [dx * p.c + dy * p.s, dy * p.c - dx * p.s]; };
export const on = (p, x, y, m = 0) => { const [u, v] = into(p, x, y); return Math.abs(u) < p.L / 2 + m && Math.abs(v) < p.W / 2 + m; };

/** Takes what would stand on a pitch out of the street data: trunks, shrubs, posts, benches, parked cars and garden walls */
export function clear(st, list) {
  const B = st.bin, G = new Map(); for (const p of list) { const R = Math.hypot(p.L, p.W) / 2 + 3; for (let i = Math.floor((p.x - R) / 40); i <= Math.floor((p.x + R) / 40); i++) for (let j = Math.floor((p.y - R) / 40); j <= Math.floor((p.y + R) / 40); j++) { const k = i * 4096 + j; G.has(k) ? G.get(k).push(p) : G.set(k, [p]); } }
  const hit = (x, y, m) => (G.get(Math.floor(x / 40) * 4096 + Math.floor(y / 40)) || []).find((p) => on(p, x, y, m)), n = { trees: 0, posts: 0, cars: 0, walls: 0 };
  for (let i = 0; i < B.v_k.length; i++) if (B.v_h[i] && hit(st.v_xy[i * 2], st.v_xy[i * 2 + 1], 0.7)) { B.v_h[i] = 0; n.trees++; }
  const f = [...B.f_k.keys()].filter((i) => !hit(st.f_xy[i * 2], st.f_xy[i * 2 + 1], 0.3)); n.posts = B.f_k.length - f.length; if (n.posts) { st.f_xy = Float32Array.from(f.flatMap((i) => [st.f_xy[i * 2], st.f_xy[i * 2 + 1]])); st.f_a = Float32Array.from(f, (i) => st.f_a[i]); B.f_k = B.f_k.constructor.from(f, (i) => B.f_k[i]); B.f_h = B.f_h.constructor.from(f, (i) => B.f_h[i]); }
  const c = [...st.c_a.keys()].filter((i) => !hit(st.c_xy[i * 2], st.c_xy[i * 2 + 1], 1)); n.cars = st.c_a.length - c.length; if (n.cars) { st.c_xy = Float32Array.from(c.flatMap((i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1]])); st.c_a = Float32Array.from(c, (i) => st.c_a[i]); }
  for (let i = 0, v = 0; i < B.w_k.length; v += B.w_n[i++]) for (let j = v; j < v + B.w_n[i]; j++) if (hit(st.w_xy[j * 2], st.w_xy[j * 2 + 1], -1)) { n.walls++; break; }
  return n;
}

/** Streets, ways and parking around the pitches. near(x, y): metres to the next of them, taken(x, y): cars drive or park there */
export function ways(st, list) {
  const B = st.bin, hard = new Set(['parking', 'service', 'road', 'buslane'].map((n) => st.surf.indexOf(n))), soft = new Set(['walk', 'sidewalk'].map((n) => st.surf.indexOf(n))), R = []; let r = 0, v = 0; const box = list.map((p) => [p.x, p.y, Math.hypot(p.L, p.W) / 2 + 12]);
  for (let i = 0; i < B.s_c.length; i++) for (let j = 0; j < B.s_r[i]; j++, r++) { const n = B.s_rn[r], a = v; v += n; if (!hard.has(B.s_c[i]) && !soft.has(B.s_c[i])) continue; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = a; k < v; k++) { const x = st.s_xy[k * 2], y = st.s_xy[k * 2 + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (box.some(([x, y, m]) => x + m > x0 && x - m < x1 && y + m > y0 && y - m < y1)) R.push({ x0, y0, x1, y1, hard: hard.has(B.s_c[i]), poly: i, P: st.s_xy.subarray(a * 2, v * 2) }); }
  const edge = (P, x, y) => { let m = 1e9; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const ax = P[j], ay = P[j + 1], dx = P[i] - ax, dy = P[i + 1] - ay, k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)); m = Math.min(m, Math.hypot(x - ax - dx * k, y - ay - dy * k)); } return m; }, pip = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > y !== P[j + 1] > y && x < ((P[j] - P[i]) * (y - P[i + 1])) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
  return { near: (x, y) => { let m = 30; for (const q of R) if (x > q.x0 - m && x < q.x1 + m && y > q.y0 - m && y < q.y1 + m) m = Math.min(m, edge(q.P, x, y)); return m; }, taken: (x, y) => { const by = new Map(); for (const q of R) if (q.hard && x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1 && pip(q.P, x, y)) by.set(q.poly, !by.get(q.poly)); return [...by.values()].some(Boolean); } };
}

/** Corners of the sheets on which the surfaces are painted: place, spot on the pitch, half its size, how it is drawn, lines and seed, both colours */
export function sheets(list) {
  const o = { P: [], U: [], H: [], K: [], A: [], B: [], I: [] }; for (const p of list) { const [a, b, mode, cls] = KINDS[p.k], m = p.plinth ? 0.3 : 0.12, h = [p.L / 2 + m, p.W / 2 + m], n = o.P.length / 2; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { o.P.push(...out(p, i * h[0], j * h[1])); o.U.push(i * h[0], j * h[1]); o.H.push(p.L / 2, p.W / 2); o.K.push(mode, (p.lines ? 1 : 0) + (p.field ? 2 : 0) + (p.bands ? 4 : 0) + (p.hoops ? 8 : 0), hash(p.i * 13 + 5), cls); o.A.push(...hex(a)); o.B.push(...hex(b)); } o.I.push(n, n + 1, n + 2, n, n + 2, n + 3); } return o;
}
/** Paints a surface into the ground maps. A line covers as much of a map pixel as it does in truth, so it fades with the distance and never swells */
export const PITCH_VS = /* glsl */ `in vec2 position, aU, aH; in vec4 aK; in vec3 aA, aB; out vec2 vP, vU; flat out vec2 vH; flat out vec4 vK; flat out vec3 vA, vB; void main(){ vP = position; vU = aU; vH = aH; vK = aK; vA = aA; vB = aB; gl_Position = uVP*vec4(position,0.,1.); }`;
export const PITCH_FS = /* glsl */ `in vec2 vP, vU; flat in vec2 vH; flat in vec4 vK; flat in vec3 vA, vB; layout(location=0) out vec4 o; uniform float uPxm, uSummer;
float px(){ return max(uPxm,.004); }
float ln(float d, float w){ float p = px(); return clamp(min(w,(w+p)*.5-abs(d))/p,0.,1.); }
float in_(float d){ return clamp(d/px()+.5,0.,1.); }
float box(vec2 p, vec2 h, float w){ vec2 q = abs(p)-h; return ln(max(q.x,q.y), w); }
float h1(float n){ return fract(sin(n*12.9898+4.1414)*43758.5453); }
void main(){ int k = int(vK.x+.5), f = int(vK.y+.5); vec2 p = vU, a = abs(p), H = vH; vec4 n = texture(uNoise,vP*.043+vK.z), m = texture(uNoise,vP*.19+vK.z*3.), g = texture(uNoise,vP*.83); float cls = vK.w, l = 0., wear = 1.; vec3 c = vA, white = vec3(.83,.83,.80); bool names = f >= 8;
  if (k == 1 || k == 2 || k == 7 || k == 4) { // basketball: lines of the full court shortened to the ground there is
    float bd = k == 7 ? .6 : H.y < 6. ? .9 : 1.1; vec2 A = H-bd; float e = A.x-a.x, kw = min(2.45,A.y*.36), kl = min(5.8,A.x*.42), R = min(6.75,A.y-.45); if (k == 2) { e = p.y+A.y; a.x = abs(p.x); p = vec2(p.y,p.x); a = vec2(0.,abs(p.y)); A = vec2(A.y,A.x); kl = min(4.6,A.x*1.3); R = min(6.2,A.y-.4); }
    if (k == 1) { c = mix(vA, vB, in_(kw-a.y)*in_(kl-e)); c = mix(vec3(.64,.185,.125), c, in_(e)*in_(A.y-a.y)); }
    if (k == 4) { float r = length(p); c = mix(c, vB, in_(2.6-r)); l += ln(r-2.6,.08); c = mix(c, vec3(.52,.51,.48), max(ln(length(vec2(e-1.35,p.y))-R,.35), ln(r-4.2,.35))*.8); }
    if (k != 4 && (k != 7 || names)) { float r = length(vec2(e-1.35,p.y)); l = max(l, e > 1.35 ? ln(r-R,.055) : ln(a.y-R,.055)*step(0.,e)); l = max(l, max(ln(e-kl,.055)*in_(kw-a.y), ln(a.y-kw,.055)*step(0.,e)*in_(kl-e))); if (e > kl) l = max(l, ln(length(vec2(e-kl,p.y))-min(1.8,kw),.055)); if (k != 2) l = max(l, ln(length(p)-min(1.8,A.y*.3),.055)); }
    if (k != 2) { l = max(l, box(p,A,.06)); l = max(l, ln(p.x,.055)*in_(A.y-a.y)); } else l = max(l, box(p,A,.06));
    if (k == 7) { wear = .55*smoothstep(.35,.62,m.g*.6+g.g*.4); float s = smoothstep(.56,.75,n.g); c *= (.90+.20*n.r)*(1.-.12*s); }
    else { vec2 q = abs(fract(vP.x*0.+p)-.5); float j = max(ln(.5-q.x,.012), ln(.5-q.y,.012)); c *= 1.-.22*j; vec2 s = abs(fract(p/6.+.25)-.5)*6.; c *= 1.-.30*max(ln(3.-s.x,.03), ln(3.-s.y,.03)); wear = .92-.25*smoothstep(.55,.8,g.g); } }
  else if (k == 3) { c = mix(vA, vB, in_(H.x-3.2-a.x)*in_(H.y-3.-a.y)); }
  else if (k == 5) { c = mix(vB, vA, in_(H.x-2.1-a.x)*in_(H.y-1.9-a.y)); l = max(box(p,H-vec2(2.1,1.9),.06), max(ln(p.x,.06)*in_(H.y-1.9-a.y), ln(length(p)-min(2.2,H.y*.3),.06))); c = mix(c, vec3(dot(c,vec3(.33,.5,.17))), .12+.30*smoothstep(.45,.75,n.b)); wear = .6; }
  else if (k == 6) { vec2 A = min(vec2(11.885,5.485),H-.8); l = max(box(p,A,.055), max(ln(a.y-4.115,.055)*in_(A.x-a.x), max(ln(a.x-6.4,.055)*in_(4.115-a.y), ln(p.y,.055)*in_(6.4-a.x)))); c *= .92+.16*m.r; wear = .8; }
  else if (k == 8) { vec2 A = min(vec2(8.,4.),H-1.6); c *= .90+.20*m.g; float r = max(box(p,A,.07), 0.); c = mix(c, vB, r); }
  else { // grass: rolls of artificial turf four metres wide, or a worn lawn; the marks of a football pitch where they are seen from above
    if (k == 9) { c *= .965+.07*h1(floor(p.x/4.+.5)+vK.z*7.); c *= .92+.10*n.g+.06*m.b; c *= 1.-.10*ln(abs(fract(p.x/4.)-.5)*4.,.025); if ((f&4) > 0) c *= 1.+.07*sign(sin(p.x*3.14159/5.4)); float mouth = 1.-smoothstep(1.,3.6,length(vec2(H.x-1.-a.x,p.y*.7))); c = mix(c, c*vec3(1.10,1.06,1.04), mouth*.6); }
    else { float bare = smoothstep(.50,.70,m.r*.5+n.g*.5)*.8; bare = max(bare, (1.-smoothstep(1.,5.5,length(vec2(H.x-1.4-a.x,p.y*.6))+(m.g-.5)*3.))*.9); bare = max(bare,(1.-smoothstep(.5,4.5,length(p)+(m.b-.5)*4.))*.55); c = mix(mix(c, vec3(.52,.48,.33), .55*(1.-uSummer)), vB, bare); c *= .86+.28*n.r; cls = mix(1.,.64,smoothstep(.45,.75,bare)); wear = .45; }
    if ((f&1) > 0) { vec2 A = H-vec2(H.x < 25. ? 1.05 : 1.6, H.x < 25. ? .4 : 1.2); float w = H.x < 25. ? .08 : .11, e = A.x-a.x; l = max(box(p,A,w), ln(p.x,w)*in_(A.y-a.y)); if ((f&2) > 0) { float s = min(A.x/52.5,A.y/34.); l = max(l, max(ln(length(p)-9.15*s,w), 1.-step(.13+px()*.5,length(p)))); vec2 P = vec2(16.5,20.15)*s, G = vec2(5.5,9.16)*s; l = max(l, max(ln(e-P.x,w)*in_(P.y-a.y), ln(a.y-P.y,w)*in_(P.x-e)*step(0.,e))); l = max(l, max(ln(e-G.x,w)*in_(G.y-a.y), ln(a.y-G.y,w)*in_(G.x-e)*step(0.,e))); if (e > P.x) l = max(l, ln(length(vec2(e-11.*s,p.y))-9.15*s,w)); }
      else { l = max(l, ln(length(p)-min(3.,A.y*.36),w)); if (e > 0.) l = max(l, ln(length(vec2(e,p.y))-min(5.,A.y*.7),w)); } } }
  c = mix(c, white, clamp(l*wear,0.,1.)); if (k == 9 || k == 1 || k == 2) { float d = max(a.x-H.x,a.y-H.y); if (k == 9 && d > .1) { c = vec3(.62,.60,.56)*(.88+.24*m.g); cls = .465; } }
  if (k < 7) c *= (.95+.10*n.g)*(.97+.06*g.b); o = vec4(c, cls); }`;

/** Where the fence runs, as stretches between two posts: [x0, y0, x1, y1, side], and the way in: a stretch without a net where a door stands open. near(x, y): how far the next street or path is; built(x, y): a building stands there */
export function fence(p, near = () => 0, built = () => false) {
  const u = p.L / 2 + 0.06, v = p.W / 2 + 0.06, C = [[-u, -v], [u, -v], [u, v], [-u, v]], runs = []; let door = null; const step = p.tall ? 3 : 2.5;
  for (let s = 0; s < 4; s++) { const a = C[s], b = C[(s + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(Math.round(l / step), 2), q = Array.from({ length: n + 1 }, (_, i) => out(p, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)); for (let i = 0; i < n; i++) { const r = { a: q[i], b: q[i + 1], side: s, i, n, l: l / n }; r.hid = built((q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); runs.push(r); } }
  let best = 1e9; for (const r of runs) { if (r.hid || (r.i !== 1 && r.i !== r.n - 2) || r.n < 4) continue; const m = [(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2], d = near(...m) + (r.side % 2 ? 2.5 : 0); if (d < best) { best = d; door = r; } } door ??= runs.find((r) => !r.hid && r.side === 0) || null; if (door) door.door = true;
  return runs;
}
/** Stretches that stop a walker or a bicycle: [ax, ay, bx, by]; at the door the way is free for a metre and a half */
export const bars = (runs) => runs.filter((r) => !r.hid).flatMap((r) => { if (!r.door) return [[...r.a, ...r.b]]; const k = clamp(1.4 / r.l, 0, 0.8); return [[r.a[0] + (r.b[0] - r.a[0]) * k, r.a[1] + (r.b[1] - r.a[1]) * k, ...r.b]]; });

/** Floodlights: two poles at the long sides, four on a large pitch: [u, v, turn of the lamps, height] */
export function masts(p) { if (!p.masts) return []; const v = p.W / 2 + 0.45, h = p.L > 80 ? 16 : p.field ? 10 : 7.4; return (p.L > 34 ? [-0.27, 0.27] : [0]).flatMap((k) => [-1, 1].map((s) => [k * p.L + (p.L > 34 ? 0 : s * 1.5), s * v, s > 0 ? -Math.PI / 2 : Math.PI / 2, h])); }
/** What the floodlights throw on the ground, for the map of the street lamps: x, y, height, reach, strength, warmth */
export const glow = (list) => list.flatMap((p) => masts(p).map(([u, v, , h]) => [...out(p, u, v - Math.sign(v) * Math.min(p.W * 0.2, 4.5)), h, h * 2.9, p.field ? 1 : 0.85, 0.03]));
