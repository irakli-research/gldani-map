// The small map while riding, as in a video game: a square whose edges melt into the picture. It turns so that the way
// ahead is always up, shows the rider in it and where the rider looks, and widens with the speed.
import { el, clamp, lerp, smooth } from '../util.js';

/** Side of a painted sheet in pixels; metres across the map at a crawl and at full speed; how far below the middle the rider is, as a share of the side */
export const SHEET = 512, SPAN = [150, 250], LOW = 0.1;
/** The melting edge, as shares of the side: from here inwards the map is sharp, from there outwards it is gone */
export const EDGE = { sharp: 0.2, clear: 0.17 };
const TAU = Math.PI * 2, ROAD = [[13, 0], [11, 0], [9, 0], [7, 1], [4.4, 1]] /* metres at least, and whether it is a side street, by class of street */, PATH = 1.7;
const LAND = { garden: 'green', grassland: 'green', scrub: 'green', wood: 'green', park: 'park', cemetery: 'green', wetland: 'green', pitch: 'pitch', playground: 'pitch', water: 'water' };
/** Dark at every hour, so that it stands out from a bright street as well; by night a shade deeper */
const DAY = { land: '#23292e', green: '#2b3a33', park: '#304638', pitch: '#3c5a47', water: '#2b6283', path: '#434c52', house: '#4a535a', wall: '#626d75', rim: '#191e22', side: '#8d989f', main: '#dfe4e6', me: '#ff8a3d', ring: '#ffffff', stop: '#2fbf8f', metro: '#e0323d', ink: '#ffffff', halo: 'rgb(10 13 16 / .8)' };
const NIGHT = { ...DAY, land: '#14181b', green: '#19231f', park: '#1c2c24', pitch: '#26392f', water: '#1c4259', path: '#2b3236', house: '#2f363b', wall: '#434c52', rim: '#0d1012', side: '#66717a', main: '#aeb8be' };

/** Where a spot of the map is seen from the rider: metres to the right and ahead. yaw 0 looks along +y and grows to the right */
export const seen = (dx, dy, yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw); return [dx * c - dy * s, dx * s + dy * c]; };
/** How much of the map is left at a share of the side: 1 inside, 0 at the edge itself, without a visible beginning or end */
export const melt = (u, from, to = 0) => smooth(to, from, Math.min(u, 1 - u));
/** The sheets that a circle touches, the nearest first */
export function around(x, y, r, side) { const o = []; for (let j = Math.floor((y - r) / side); j * side < y + r; j++) for (let i = Math.floor((x - r) / side); i * side < x + r; i++) { const d = Math.hypot(x - clamp(x, i * side, (i + 1) * side), y - clamp(y, j * side, (j + 1) * side)); if (d < r) o.push([i, j, d]); } return o.sort((a, b) => a[2] - b[2]); }

/** Everything the map shows, each with its bounds [x0, y0, x1, y1]: land, paths, houses, streets */
export function survey(d, list) {
  const b = d.bin, box = (R) => { const o = [1e9, 1e9, -1e9, -1e9]; for (const r of R) for (const [x, y] of r) { o[0] = Math.min(o[0], x); o[1] = Math.min(o[1], y); o[2] = Math.max(o[2], x); o[3] = Math.max(o[3], y); } return o; }, take = (a, k, n) => Array.from({ length: n }, (_, i) => [a[(k + i) * 2] / 10, a[(k + i) * 2 + 1] / 10]), land = [], paths = [], roads = [];
  for (let i = 0, r = 0, k = 0; i < b.a_class.length; i++) { const R = []; for (let j = 0; j < b.a_rings[i]; j++, r++) { R.push(take(b.a_xy, k, b.a_rn[r])); k += b.a_rn[r]; } const c = LAND[d.areas[b.a_class[i]]]; if (c) land.push({ R, c, box: box(R) }); }
  const last = ['green', 'park', 'pitch', 'water']; land.sort((p, q) => last.indexOf(p.c) - last.indexOf(q.c)); for (const l of d.lakes) land.push({ R: [l.ring], c: 'water', box: box([l.ring]) });
  for (let i = 0, k = 0; i < b.r_n.length; i++) { const c = b.r_class[i] & 15, L = take(b.r_xy, k, b.r_n[i]), o = { L, c, w: ROAD[c] ? Math.max(b.r_w[i] / 10, ROAD[c][0]) : PATH, box: box([L]) }; k += b.r_n[i]; (ROAD[c] ? roads : paths).push(o); } roads.sort((p, q) => q.c - p.c);
  return { land, paths, roads, houses: list.filter((h) => h.kind !== 11).map((h) => ({ R: h.rings, yr: h.yr, box: box(h.rings) })) };
}

/** A square of the map, north of the board up, with one pixel more all round, which hides the joints. M: from survey, P: colours, R: pixels a metre, x0, y1: its upper left corner, n: its side in pixels, past: the year it shows */
export function sheet(M, P, R, x0, y1, n, past = 1e4) {
  const side = n / R, c = document.createElement('canvas'); c.width = c.height = n + 2; const g = c.getContext('2d', { alpha: false }), on = (q, m = 0) => q.box[0] < x0 + side + m && q.box[2] > x0 - m && q.box[1] < y1 + m && q.box[3] > y1 - side - m, line = (L) => L.forEach((p, k) => g[k ? 'lineTo' : 'moveTo'](p[0], p[1]));
  g.fillStyle = P.land; g.fillRect(0, 0, n + 2, n + 2); g.setTransform(R, 0, 0, -R, 1 - x0 * R, 1 + y1 * R); g.lineCap = g.lineJoin = 'round'; const fill = (q) => { g.beginPath(); for (const r of q.R) { line(r); g.closePath(); } g.fill('evenodd'); };
  for (const q of M.land) if (on(q)) { g.fillStyle = P[q.c]; fill(q); } g.strokeStyle = P.path; for (const q of M.paths) if (on(q, 2)) { g.lineWidth = q.w; g.beginPath(); line(q.L); g.stroke(); }
  g.fillStyle = P.house; g.strokeStyle = P.wall; g.lineWidth = 0.7; for (const q of M.houses) if (on(q, 1) && !(q.yr > past)) { fill(q); g.stroke(); }
  const near = M.roads.filter((q) => on(q, 12)); for (const rim of [true, false]) for (const q of near) { g.strokeStyle = rim ? P.rim : ROAD[q.c][1] ? P.side : P.main; g.lineWidth = q.w + (rim ? 1.8 : 0); g.beginPath(); line(q.L); g.stroke(); }
  return c;
}

export class MiniMap {
  constructor(app, label) { this.app = app; this.c = document.createElement('canvas'); this.g = this.c.getContext('2d'); this.el = el('div', { class: 'mini', role: 'img', 'aria-label': label }, this.c); this.sheets = new Map(); this.span = SPAN[0]; this.W = 0; }
  /** The part of the screen it takes: marks in the scene keep out of it */
  get box() { const r = this.el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }
  /** Gives the memory back at once: a phone counts pictures until they are swept up */
  free() { this.clear(); for (const c of [this.c, this.far, this.soft, this.core, this.all]) if (c) c.width = c.height = 0; this.W = 0; }
  clear() { for (const c of this.sheets.values()) c.width = c.height = 0; this.sheets.clear(); }
  /** After a change of size: pixels, and the two masks of the edge */
  size() {
    const w = this.el.clientWidth, W = Math.round(w * clamp(devicePixelRatio || 1, 1, 2)); if (!W || W === this.W) return !!W; this.W = W; this.k = W / w; this.c.width = this.c.height = W; const R = clamp(W / SPAN[0], 1.5, 3); if (R !== this.R) { this.R = R; this.clear(); }
    const mask = (from, to) => { const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), q = g.createImageData(W, W), f = Float32Array.from({ length: W }, (_, i) => melt((i + 0.5) / W, from, to)); for (let j = 0, k = 3; j < W; j++) for (let i = 0; i < W; i++, k += 4) q.data[k] = Math.round(255 * f[i] * f[j]); g.putImageData(q, 0, 0); return c; }, small = (n) => { const c = document.createElement('canvas'); c.width = c.height = Math.max(Math.round(W / n), 8); return c; };
    this.core = mask(EDGE.sharp + 0.1, EDGE.sharp - 0.12); this.all = mask(EDGE.clear); this.far = small(4); this.soft = small(14); return true;
  }
  /** One sheet of the map, painted once and kept */
  paint(i, j) { const side = SHEET / this.R; return sheet((this.map ??= survey(this.app.d, this.app.w.model.list)), this.P, this.R, i * side, (j + 1) * side, SHEET, this.app.past ? this.app.s.year : 1e4); }
  /** r: the ride; look: where the head is turned, degrees from straight ahead; t: milliseconds */
  draw(r, look, t) {
    if (!this.size()) return; const { app, g, W, R } = this, dt = clamp((t - (this.t ?? t)) / 1000, 0, 0.1), key = `${app.dark}${app.past ? app.s.year : ''}`; this.t = t; if (key !== this.key) { this.key = key; this.P = app.dark ? NIGHT : DAY; this.clear(); } const { P } = this;
    this.span = lerp(this.span, lerp(...SPAN, smooth(3, 11, Math.abs(r.v))), 1 - Math.exp(-dt * 1.1)); const s = W / this.span, cx = W / 2, cy = W * (0.5 + LOW), side = SHEET / R, need = around(r.x, r.y, (Math.hypot(0.5, 0.5 + LOW) * W) / s, side), S = Math.sin(r.yaw), C = Math.cos(r.yaw), u = this.k;
    const at = (x, y) => { const [a, b] = seen(x - r.x, y - r.y, r.yaw); return [cx + a * s, cy - b * s]; }, disc = (x, y, q, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); };
    // sheets still missing are painted a few milliseconds at a time, the nearest first, so that the ride never stops for them
    const t0 = performance.now(); for (const [i, j] of need) { const k = `${i},${j}`; let c = this.sheets.get(k); if (c) this.sheets.delete(k); else if (performance.now() - t0 < 5) c = this.paint(i, j); if (c) this.sheets.set(k, c); } for (const k of this.sheets.keys()) { if (this.sheets.size <= need.length + 6) break; const c = this.sheets.get(k); c.width = c.height = 0; this.sheets.delete(k); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = P.land; g.fillRect(0, 0, W, W); g.imageSmoothingQuality = 'medium'; const q = s / R; g.setTransform(q * C, -q * S, q * S, q * C, cx, cy); for (const [i, j] of need) { const c = this.sheets.get(`${i},${j}`); if (c) g.drawImage(c, (i * side - r.x) * R - 1, (r.y - (j + 1) * side) * R - 1); } g.setTransform(1, 0, 0, 1, 0, 0);
    for (const p of app.d.stops) { const [x, y] = at(p[3], p[4]); if (x > 0 && x < W && y > 0 && y < W) { disc(x, y, 4.2 * u, P.ring); disc(x, y, 2.9 * u, P.stop); } } { const [x, y] = at(...app.d.metroAt); if (x > -20 && x < W + 20 && y > -20 && y < W + 20) { disc(x, y, 9 * u, P.ring); disc(x, y, 7.8 * u, P.metro); g.fillStyle = '#fff'; g.font = `700 ${10 * u}px 'Google Sans', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', x, y + 0.6 * u); } }
    // where the rider looks
    { const a = (look * Math.PI) / 180 - Math.PI / 2, l = W * 0.3, f = g.createRadialGradient(cx, cy, 0, cx, cy, l); f.addColorStop(0, P.me + '8c'); f.addColorStop(1, P.me + '00'); g.fillStyle = f; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, l, a - 0.56, a + 0.56); g.fill(); }
    // the edge: the sharp map gives way to a blurred one, and that to nothing
    const down = (c, from) => { const h = c.getContext('2d'); h.imageSmoothingQuality = 'medium'; h.globalCompositeOperation = 'copy'; h.drawImage(from, 0, 0, c.width, c.height); }; down(this.far, this.c); down(this.soft, this.far); down(this.far, this.soft); g.globalCompositeOperation = 'destination-in'; g.drawImage(this.core, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(this.far, 0, 0, W, W); g.globalCompositeOperation = 'destination-in'; g.drawImage(this.all, 0, 0); g.globalCompositeOperation = 'source-over';
    // the rider, and north on the rim
    g.save(); g.translate(cx, cy); g.scale(u, u); g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4.6); g.lineTo(-8, 9); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 4.5; g.strokeStyle = P.ring; g.stroke(); g.fillStyle = P.me; g.fill(); g.restore();
    { const a = -r.yaw - (app.d.meta.bearing * Math.PI) / 180, x = Math.sin(a), y = -Math.cos(a), e = W * (0.5 - EDGE.clear * 0.8), l = Math.min(e / Math.max(Math.abs(x), 1e-6), (y < 0 ? e + cy - W / 2 : e - cy + W / 2) / Math.max(Math.abs(y), 1e-6)); g.font = `600 ${13 * u}px 'Google Sans', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4 * u; g.strokeStyle = P.halo; g.fillStyle = P.ink; const n = app.t.bike.north; g.strokeText(n, cx + x * l, cy + y * l); g.fillText(n, cx + x * l, cy + y * l); }
  }
}
