// Plans every facade: which bay holds a window, a balcony, a stair or a shop. Patterns follow the block types seen in Gldani
// (white slabs, "castles" with joint grid and battlements, slabs with patterned concrete screens on the stairs, 16-storey towers).
// Where a door, a stair count or a series is known it is used; the rest is typical for the type.
import { hash } from '../util.js';
import { LOOKS } from './looks.js';
import { DEEP } from './garages.js';

export const CELL = { blank: 0, win: 1, small: 2, balc: 3, loggia: 4, glazed: 5, infill: 6, lattice: 7, stair: 8, door: 9, shop: 10, curtain: 11, garage: 12, wide: 13, frame: 14, siding: 15, ribbon: 16, louvre: 17, slit: 18, tall: 19, slats: 20, square: 21, niche: 22, patch: 23, bow: 24, gallery: 25 };
export const STYLE = { plaster: 0, white: 1, castle: 2, lattice: 3, tower: 4, mono: 5, modern: 6, house: 7, shop: 8, works: 9, school: 10, garage: 11, church: 12, site: 13, plaza: 14, mall: 15, kiosk: 16, unfinished: 17, frame16: 18, clad: 19, stone: 20, brick: 21, paint: 22 };
const C = CELL, S = STYLE;

/** Letters of the patterns in looks.js, and how a pattern falls on the bays of a wall: over and over, or with "=" in front once, stretched over the whole wall */
const SIGN = { x: C.blank, w: C.win, s: C.small, b: C.balc, l: C.loggia, g: C.glazed, i: C.infill, t: C.lattice, h: C.shop, c: C.curtain, W: C.wide, p: C.siding, r: C.ribbon, u: C.louvre, v: C.slit, T: C.tall, k: C.slats, q: C.square, f: C.frame, n: C.niche, P: C.patch, e: C.stair, o: C.bow, G: C.gallery };
const parsed = new Map(), read = (t) => parsed.get(t) || parsed.set(t, t.replace('=', '').trim().split(/\s+/).map((q) => [SIGN[q[0]], +(q[1] || 0)])).get(t), bay = (t, k, nb) => { const p = read(t); return p[t[0] === '=' ? Math.floor(((k + 0.5) / nb) * p.length) : k % p.length]; };
/** Pattern of one wall of a building that was seen: by the way it faces, else by its length */
const facing = (n) => (Math.abs(n[0]) > Math.abs(n[1]) ? (n[0] > 0 ? '+x' : '-x') : n[1] > 0 ? '+y' : '-y');
/** Style of a building from its researched series, its type and age */
export function styleOf(b, info, kind) {
  const s = info?.series, h = hash(b.id * 7 + 3), nm = b.name?.[1] || '';
  if (LOOKS[b.osm]?.s) return S[LOOKS[b.osm].s]; if (/Gldani Plaza/i.test(nm)) return S.plaza; if (/City Mall/i.test(nm)) return S.mall;
  if (kind === 1) { if (s === 'P9-slab') return hash(Math.round(b.cx / 260) * 31 + Math.round(b.cy / 260)) < 0.55 ? S.white : S.lattice; if (s === 'P9-stepped') return h < 0.72 ? S.castle : S.lattice; if (s === 'P9-angled') return h < 0.5 ? S.lattice : S.white; if (s === 'P9-point') return S.white; if (s === 'T16-96') return S.frame16; if (/^T16/.test(s || '')) return S.tower; if (s === 'Monolit-1') return S.mono; return b.floors >= 10 || info?.era === 'post-Soviet' || (info?.y0 || 0) > 1995 ? S.modern : h < 0.5 ? S.white : S.lattice; }
  return { 0: b.area > 260 ? S.plaster : S.kiosk, 2: h < 0.1 ? S.unfinished : S.house, 3: S.garage, 4: S.school, 5: S.school, 6: S.church, 7: S.shop, 8: S.works, 9: S.school, 10: S.school, 11: S.kiosk, 12: S.site, 13: S.works }[kind] ?? S.plaster;
}
const BAY = [3.4, 2.6, 3.1, 2.75, 3.2, 3.1, 3.3, 3.1, 4, 4.4, 3.4, 3, 9, 3.4, 4.2, 5, 2.6, 3.2, 3.2, 3.4, 3.4, 3.2, 3.2];

/**
 * Blocks of shifted sections, after an aerial photograph of 1981 that shows six of them and one of 2025 that shows the end of no. 23: sections of 19.4 m (small window, two wide balconies, small window)
 * stand before recesses of 6 m with the stairs behind lying slats; the wings have a balcony beside the corner of the end and two small windows; an end has a balcony between two wide windows.
 * That is the side that looks east or north. On the other one, after photographs of no. 23 of the eighth microdistrict (2018) and its roofs of October 2025 on all of them, the sections have six bays, window, small balcony, two windows,
 * balcony, window, and the recesses are open: a landing with a railing on every second floor, behind it a white wall between two openings.
 * Returns the pattern of every wall, [bays, letters], or null for a block of another plan. Outlines on the map often leave the recesses inside a long wall out, so a long wall counts its sections itself.
 */
export function shifted(R) {
  const n = R.length, at = (k) => R[((k % n) + n) % n], len = (k) => Math.hypot(at(k + 1)[0] - at(k)[0], at(k + 1)[1] - at(k)[1]), left = (k) => { const a = at(k - 1), p = at(k), q = at(k + 1); return (p[0] - a[0]) * (q[1] - p[1]) - (p[1] - a[1]) * (q[0] - p[0]) > 0; };
  if (n < 12) return null; const gable = (k) => len(k) > 13 && len(k) < 18.9 && left(k) && left(k + 1) && len(k - 1) > 9 && len(k - 1) < 14.9 && len(k + 1) > 9 && len(k + 1) < 14.9, out = []; let notches = 0, long = 0;
  for (let k = 0; k < n; k++) { const L = len(k), a = len(k - 1), b = len(k + 1), p = at(k), q = at(k + 1), yard = Math.min(q[1] - p[1], p[0] - q[0]) < -0.7 * L;
    if (!left(k) && !left(k + 1) && L > 3.5 && L < 8.2 && a < 6.7 && b < 6.7) { notches++; out.push([1, yard ? 'G3' : 'u0']); }
    else if (gable(k)) out.push([5, 'x0 W0 b0 W0 x0']);
    else if (L > 9 && L < 14.9 && (gable(k - 1) || gable(k + 1))) out.push([3, yard ? (gable(k - 1) ? 'b0 w0 w0' : 'w0 w0 b0') : gable(k - 1) ? 'b0 s0 s0' : 's0 s0 b0']);
    else if (L > 17 && a < 7 && b < 7) { const m = Math.max(1, Math.round((L + 6) / 25.4)), j = Math.max(1, Math.round(L / 25.4)), one = yard ? 'w0 b0 w0 w0 b0 w0 G1 G2 ' : 's0 b0 b0 s0 u0 ', c = yard ? 2 : 1, B = yard ? 8 : 5; if (L > 125) long++; out.push(Math.abs(L - 25.4 * m + 6) <= Math.abs(L - 25.4 * j) ? [B * m - c, one.repeat(m).slice(0, -3 * c - 1)] : [B * j, k < n / 2 ? one.repeat(j) : (one.slice(-3 * c - 1) + one.slice(0, -3 * c - 1)).repeat(j)]); }
    else out.push([Math.max(1, Math.round(L / 3)), 'x0']); }
  return (notches > 1 || long > 1) && out.some((o) => o[0] === 5 && o[1][0] === 'x') ? out : null;
}

/**
 * The side without entrances of a nine-storey slab, after the aerial photograph of 1981 (nos. 9, 26, 38, 46, 47, 47a, 70, 89, 90) and photographs of 2025 (nos. 82, 91, 98): sections of 15.6 m stand in twos and threes,
 * each with a balcony beside a small window and wide windows between, every group ends in a blank panel and the last one in two.
 */
const DUO = 'x0 s0 b0 s0 W0 W0 s0 b0 s0 x0 x0', TRIO = 'x0 s0 b0 s0 W0 W0 s0 b0 s0 W0 W0 s0 b0 s0 x0 x0';
/** Single nine-storey blocks with two entrances, after an aerial photograph of 1987 that shows nos. 107 and 108 and roof photographs of 2025 (82, 89, 90, 91, 98): the balconies and, on the other side, the
 * stairs stand at a quarter and at three quarters of the front; the ends are loggias from edge to edge that the families closed in their own ways */
const alone = (b) => { if (b.alone === undefined) { const R = b.rings[0], l = R.map((p, i) => Math.hypot(p[0] - R[(i + 1) % R.length][0], p[1] - R[(i + 1) % R.length][1])); b.alone = b.info?.series === 'P9-slab' && R.length === 4 && Math.max(...l) < 35 && Math.max(...l) > 27 && Math.min(...l) > 8; } return b.alone; };
export const solo = (front, end) => (end ? [4, 'P0 P0 P0 P0'] : front ? [10, 'x0 s0 e0 s0 W0 W0 s0 e0 s0 x0'] : [10, 'x0 s0 b0 s0 W0 W0 s0 b0 s0 x0']);
/** Short nine-storey blocks with one entrance, after photographs of six of them (nos. 9 and 11 in the eighth microdistrict, 2018; 74, 76, 106 and the one beside no. 22, 2025): the screen of the stairs in the middle of a long side
 * between two pairs of windows, a balcony before each corner; an end has a balcony between two windows and blank panels at the corners. The long side without the stairs is not on any photograph: balconies at its corners and rooms between are assumed */
const point = (b) => { if (b.point === undefined) { b.point = 0; const R = b.rings[0], l = R.map((p, i) => Math.hypot(p[0] - R[(i + 1) % R.length][0], p[1] - R[(i + 1) % R.length][1])); if (b.info?.series === 'P9-point' && R.length === 4 && Math.max(...l) < 29 && Math.max(...l) > 23.5 && Math.min(...l) > 13) { const g = b.info.front || b.info.gates?.[0] || R[0]; b.point = 1 + R.map((p, i) => { const q = R[(i + 1) % 4]; return Math.hypot((p[0] + q[0]) / 2 - g[0], (p[1] + q[1]) / 2 - g[1]); }).reduce((m, d, i, D) => (d < D[m] ? i : m), 0); } } return b.point; };
export const corner = (front, end) => (end ? [5, 'x0 w0 b0 w0 x0'] : [9, front ? 'x0 b0 w0 w0 t0 w0 w0 b0 x0' : 'x0 b0 w0 w0 w0 w0 w0 b0 x0']);
export function plain(L) { const m = Math.round(L / 15.6); if (m < 2) return null; const three = m > 9 ? (m % 2 ? 3 : 2) : m === 7 ? 1 : m % 2 ? 1 : m === 6 ? 2 : 0, out = []; for (let k = 0, left = m; left > 0; k++) { const q = k < three ? 3 : 2; out.push(q === 3 ? TRIO : DUO); left -= q; } const t = out.map((q, k) => (k < out.length - 1 ? q.slice(0, -5) + 'W0 x0' : q)).join(' '); return [(t.length + 1) / 3, t]; }

/**
 * One wall. Returns { nb, cells: Uint8Array(nb * F * 4), balc: [[bay, floor, variant]], props }.
 * A cell is its type and, from the sixth bit on, its paint (looks.js).
 * w: { L, i (edge index), n: outward normal, long (share of the longest edge), deep: how deep the block is, doors: [distance along the wall], street: faces a main street }
 * The end of a block is about as wide as the block is deep; a longer wall of a stepped or angled block is a piece of its front, with windows and balconies.
 */
export function planWall(b, st, w, F) {
  const L = w.L, id = b.id, r = (k) => hash(id * 131 + w.i * 977 + k), look = LOOKS[b.osm], tiny = L < 2.2, part = b.kind === 1 && b.rings && F > 7 && F < 11 && !w.round && !(look && ('#' + w.i in look || look[facing(w.n || [0, 1])] || (w.long > 0.45 ? look.long : look.end))) ? (b.parts === undefined ? (b.parts = shifted(b.rings[0])) : b.parts)?.[w.i] ?? (point(b) ? corner(w.i === b.point - 1, w.long < 0.75) : alone(b) ? solo(w.doors.length > 0 || b.doorT?.[w.i]?.length > 0, w.long < 0.6) : b.hasDoors && !w.doors.length && !b.doorT?.[w.i]?.length && w.long > 0.9 && b.info?.series === 'P9-slab' && b.rings[0].length < 6 ? plain(L) : null) : null, nb = look?.nb?.['#' + w.i] ?? part?.[0] ?? Math.max(1, Math.round(L / (w.round ? 1.65 : look?.bay || BAY[st]))), n = Math.max(F, 1), cells = new Uint8Array(nb * n * 4), balc = [], col = new Uint8Array(nb), bw = L / nb;
  const slab = st === S.white || st === S.castle || st === S.lattice, big = L > 9, end = !big || (w.long < 0.45 && !(L > 1.3 * w.deep)), seen = w.round ? look?.round || 'o0' : look && (look['#' + w.i] ?? look[facing(w.n || [0, 1])] ?? (end ? look.end : look.long)) || part?.[1]; if (tiny) { const one = cells.slice(0, n * 4), k = look?.['#' + w.i]; if (k) for (let f = 0; f < n; f++) one[f * 4] = bay(k, 0, 1)[0] + bay(k, 0, 1)[1] * 32; return { nb: 1, cells: one, balc }; }
  if (slab) {
    const doors = w.doors.map((d) => Math.min(nb - 1, Math.floor(d / bw))), sect = Math.max(4, Math.round(15.6 / bw)), stairs = new Set(doors); let front = doors.length > 0;
    if (!front && !end && st === S.lattice) { const m = Math.max(1, Math.round(L / 15.6)); for (let k = 0; k < m; k++) stairs.add(Math.floor(((k + 0.5) / m) * nb)); }
    for (let k = 0; k < nb; k++) col[k] = r(k * 3) < 0.68 ? C.win : C.small;
    if (end) { for (let k = 0; k < nb; k++) col[k] = nb < 3 ? (k === 0 && r(5) < 0.5 ? C.small : C.blank) : k === 0 || k === nb - 1 ? (r(9) < 0.45 ? C.balc : C.win) : r(k) < 0.45 ? C.small : C.blank; }
    else { for (let k = 0; k < nb; k++) { const q = ((k + Math.floor(r(1) * sect)) % sect + sect) % sect; if (st === S.castle ? q % 3 === 1 : q === 1 || (q === 4 && !front && st === S.lattice)) col[k] = C.balc; } if (nb > 5 && st !== S.white) { col[0] = C.balc; } for (const k of stairs) { col[k] = st === S.lattice ? C.lattice : C.stair; if (col[k - 1] === C.balc) col[k - 1] = C.win; if (k + 2 < nb && col[k + 1] !== C.lattice) col[k + 2] = col[k + 2] === C.lattice ? C.lattice : C.balc; }
      if (front && st !== S.white) { // the side of the stairs, after photographs of five such blocks (2025): on castles a small bathroom window beside every stair, then a balcony, then rooms; on slabs with screens a window beside every screen and one wide balcony half way
        const D = [...stairs].sort((a, b) => a - b); for (let k = 0; k < nb; k++) { if (stairs.has(k)) continue; let a = -99, b = 999; for (const d of D) if (d < k) a = d; else { b = d; break; } const l = k - a, q = b - k, near = Math.min(l, q);
          col[k] = st === S.castle ? (near === 1 ? C.square : near === 2 && (l !== q || l + q < 5) ? C.balc : near === 5 && (l > 90 || q > 90) ? C.balc : C.win) : near === 1 ? C.win : l < 90 && q < 90 ? (l === l + q >> 1 ? C.balc : C.blank) : k === 0 || k === nb - 1 ? C.blank : near === 4 ? C.balc : C.win; } } }
    w.stairBays = doors;
  } else if (st === S.tower) { // sixteen storeys and more, after photographs of nine of them (2025): one long side is all loggias that every family closed in its own way, the side of the stairs has a deep bay of open landings between pairs of them, an end is half panels with one row of windows
    const step = [C.patch, C.patch, C.win, C.small, C.loggia, C.patch], one = nb < 4; for (let k = 0; k < nb; k++) col[k] = one ? (k === 0 && L > 3 ? C.win : C.blank) : end ? (k < nb >> 1 ? C.patch : k === nb - 1 ? C.blank : C.win) : w.doors.length ? step[k % 6] : C.patch; w.landing = !end && w.doors.length > 0 && !seen; }
  else if (st === S.frame16) for (let k = 0; k < nb; k++) col[k] = L < 4 ? C.blank : end ? (k < nb >> 1 ? C.patch : k === nb >> 1 ? C.win : C.blank) : (k + 1) % 3 || !w.doors.length ? C.patch : C.win;
  else if (st === S.mono) for (let k = 0; k < nb; k++) col[k] = L < 3 ? C.blank : k % 4 === 1 || k % 4 === 2 ? C.loggia : C.win;
  else if (st === S.modern) { const p = Math.floor(r(2) * 3); for (let k = 0; k < nb; k++) col[k] = !big && nb < 3 ? (r(k) < 0.4 ? C.win : C.blank) : (k + p) % 4 === 1 ? C.balc : (k + p) % 4 === 2 && r(3) < 0.5 ? C.balc : (k + p) % 7 === 6 ? C.wide : C.win; }
  else if (st === S.house || st === S.unfinished) for (let k = 0; k < nb; k++) col[k] = r(k) < (big ? 0.62 : 0.5) ? (r(k + 40) < 0.6 ? C.win : C.small) : C.blank;
  else if (st === S.school || st === S.plaster) for (let k = 0; k < nb; k++) col[k] = big ? (r(k) < 0.92 ? C.wide : C.blank) : r(k) < 0.45 ? C.win : C.blank;
  else if (st === S.shop || st >= S.clad) for (let k = 0; k < nb; k++) col[k] = big ? (r(1) < 0.45 ? C.curtain : C.wide) : r(k) < 0.4 ? C.wide : C.blank;
  else if (st === S.works) for (let k = 0; k < nb; k++) col[k] = r(k) < 0.28 && big ? C.wide : C.siding;
  else if (st === S.garage) for (let k = 0; k < nb; k++) col[k] = w.long > 0.9 && (w.first || w.deep > DEEP) ? C.garage : C.blank; // two rows back to back have doors on both sides
  else if (st === S.site) for (let k = 0; k < nb; k++) col[k] = C.frame;
  else if (st === S.kiosk) for (let k = 0; k < nb; k++) col[k] = w.first ? C.shop : r(k) < 0.3 ? C.small : C.blank;
  else if (st === S.plaza) for (let k = 0; k < nb; k++) col[k] = big && k % 6 > 3 ? C.curtain : C.blank;
  const paint = new Uint8Array(nb); if (seen) for (let k = 0; k < nb; k++) { const [t, p] = bay(seen, k, nb); if (!w.stairBays?.includes(k)) col[k] = t; paint[k] = p; }
  const shops = w.street && (look?.shops ?? (big && (st === S.shop || st >= S.clad || st === S.plaza || st === S.modern || (slab && r(71) < 0.55) || ((st === S.tower || st === S.frame16) && r(72) < 0.4))));
  for (let f = 0; f < n; f++) for (let k = 0; k < nb; k++) {
    let t = col[k], p = paint[k]; const q = (f * nb + k) * 4, a = hash(id * 61 + w.i * 13007 + f * 389 + k * 7919), c = hash(id * 17 + w.i * 401 + f * 1213 + k * 3331), e = hash(id * 29 + w.i * 211 + f * 5581 + k * 1871);
    if (look?.rows) for (const [f0, f1, v, side] of look.rows) if (f >= (f0 < 0 ? n + f0 : f0) && f <= (f1 < 0 ? n + f1 : f1) && (!side || side === facing(w.n) || side === '#' + w.i)) { if (typeof v === 'number') p = v; else { const o = bay(v, k, nb); t = o[0]; p = o[1]; } }
    if (t === C.balc) { if (f === 0 && b.kind === 1) t = shops ? C.shop : C.win; else if (st === S.house || L < (seen ? 2.6 : 5)) t = C.win; else balc.push([k, f, a, c]); }
    if (f === 0) { if (w.stairBays?.includes(k)) t = C.door; else if (shops && t !== C.lattice) t = C.shop; else if ((st === S.lattice && t === C.lattice) || (part && (t === C.louvre || t === C.gallery || t === C.lattice))) t = C.blank; else if ((st === S.house || st === S.school || st === S.unfinished) && w.first && k === nb >> 1) t = C.door; else if (st === S.shop && w.first && !seen) t = C.shop; else if (st === S.mall && w.first && k % 5 === 2) t = C.shop; }
    if (t === C.gallery && p === 3 && f && f % 2 === 0) balc.push([k, f, 0.1, 0.1, 1]);
    if (t === C.loggia && !(w.landing && col[k] === C.loggia)) { const shut = look?.open ? 0 : st === S.frame16 ? 0.86 : st === S.castle ? 0.8 : st === S.unfinished ? 0 : 0.62; if (a < shut) t = a < (st === S.frame16 ? 0.05 : 0.14) ? C.infill : C.glazed; } if (slab && (t === C.win || t === C.small) && a > 0.985) t = C.infill;
    if (t === C.patch && a < 0.3) t = a < 0.09 ? C.loggia : C.glazed;
    cells[q] = t | (p << 5); cells[q + 1] = a * 255; cells[q + 2] = c * 255; cells[q + 3] = e * 255;
    if (t === C.bow) { cells[q + 2] = hash(id * 17 + w.i * 401 + f * 1213) * 255; cells[q + 3] = hash(id * 29 + w.i * 211 + f * 5581) * 255; } // a round balcony belongs to one family: one light and one kind of frames all the way round
  }
  return { nb, cells, balc, shops };
}
