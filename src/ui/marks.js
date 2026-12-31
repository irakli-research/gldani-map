// Marks that stand in the 3D view like objects of augmented reality: a thin pole rises from the place and carries a plate of frosted glass, and
// close to the eye the plate unrolls a few facts. Near marks are large and clear, far ones small and faint, then gone.
// This file knows how a mark looks and moves, and draws poles and writing; labels.js decides which ones are on show, gfx/glass.js draws the glass.
// The canvas is drawn anew only when something on it has changed. What decides that is listed at paint(): whoever gives a mark a new part that shows must make sure it is among them.
import { clamp, lerp, smooth } from '../util.js';
import { G } from './icons.js';

export const FONT = '"Google Sans", "Noto Sans Georgian", system-ui, sans-serif', HOT = '#ff8a3d', INK = '#14171a';
const PATH = {}, path = (n) => (PATH[n] ??= new Path2D(G[n] || G.dot)), out = (t) => 1 - (1 - t) ** 4, part = (a, from, to) => out(clamp((a - from) / (to - from)));

/** Sizes the lettering is drawn at. A mark at rest has exactly one of them, so its letters stay sharp */
export const SIZES = [0.7, 0.8, 0.9, 1];
export const sizeOf = (f) => SIZES[Math.min(Math.floor(clamp(f) * SIZES.length), SIZES.length - 1)];
/** How near something is: 1 up to a metres, 0 from b metres */
export const nearness = (D, a, b) => 1 - smooth(a, b, D);
/** The parts of a mark while it arrives (a from 0 to 1): the pole grows, the plate unfolds, the writing follows */
export const arrive = (a) => ({ pole: part(a, 0, 0.5), plate: part(a, 0.28, 0.8), text: part(a, 0.52, 1) });
export const IN = 640, OUT = 230, MORE = 340, SLIDE = 110;
const ALL = { pole: 1, plate: 1, text: 1 };
/** Where the pointer may rest without closing an open mark: on it, or where it was before it rose and grew. Both as [left, top, right, bottom] */
export const hold = (now, rest = now) => [Math.min(now[0], rest[0]) - 5, Math.min(now[1], rest[1]) - 5, Math.max(now[2], rest[2]) + 5, Math.max(now[3], rest[3]) + 5];

/** Whether two marks, or two of their facts, show the same. Every part counts except what a mark does when it is hit and what was measured of it (at, box),
    so a part that is added later counts too. Parts that are objects count as different unless they are the same object: then the mark is simply drawn again */
export const same = (a, b) => { if (a === b) return true; if (!a || !b) return false; let n = 0; for (const k in a) { if (k === 'at' || k === 'box' || k === 'hit') continue; n++; const u = a[k], v = b[k]; if (u === v) continue; if (k !== 'more' || !Array.isArray(u) || !Array.isArray(v) || u.length !== v.length) return false; for (let i = 0; i < u.length; i++) if (!same(u[i], v[i])) return false; } for (const k in b) if (k !== 'at' && k !== 'box' && k !== 'hit') n--; return n === 0; };

/** By day dark writing on light glass, by night light writing on dim glass. rim: the edge where the light falls on it, and between, rule: the line above the facts, under: what sets the pole off, at its foot and at its top */
const LINE = ['rgb(255 255 255 / .12)', '#fff'], HOTLINE = ['rgb(255 138 61 / .12)', HOT], TONES = {
  day: { text: INK, soft: 'rgb(20 23 26 / .66)', rim: ['rgb(255 255 255 / .95)', 'rgb(255 255 255 / .3)'], rule: 'rgb(20 23 26 / .13)', under: ['rgb(10 14 17 / .03)', 'rgb(10 14 17 / .3)'] },
  night: { text: '#fff', soft: 'rgb(255 255 255 / .74)', rim: ['rgb(255 255 255 / .62)', 'rgb(255 255 255 / .12)'], rule: 'rgb(255 255 255 / .18)', under: ['rgb(0 0 0 / .04)', 'rgb(0 0 0 / .4)'] },
};

export class Marks {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.sp = new Map(); this.all = new Map(); this.k = 1; this.W = this.H = 0; this.panes = []; this.turn = 0;
    // wd: how wide a piece of writing is, by font; L: the marks of one picture; G: what the last picture was drawn with; n: how many marks it had; stale: it has to be drawn again whatever the marks say; blank: nothing is on the canvas
    this.wd = new Map(); this.wn = 0; this.L = []; this.G = []; this.n = 0; this.stale = true; this.blank = false; globalThis.document?.fonts?.addEventListener?.('loadingdone', () => this.fonts());
  }
  /** A font that arrives late changes how wide the writing is and how it looks: everything is measured and written again */
  fonts() { this.wd.clear(); this.wn = 0; this.sp.clear(); for (const q of this.all.values()) if (q.it) q.it.at = null; this.stale = true; }
  resize(W, H) { const k = Math.min(devicePixelRatio || 1, 2); if (this.W === W && this.H === H && this.k === k) return; Object.assign(this, { W, H, k }); this.c.width = W * k; this.c.height = H * k; this.sp.clear(); this.stale = true; }
  /** Takes everything off the canvas; once is enough while nothing is painted in between */
  clear() { if (this.blank) return; this.blank = this.stale = true; this.panes = []; this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.c.width, this.c.height); }

  // ---- lettering, kept as small pictures
  /** How wide a piece of writing is. Measured once: asking the canvas is slow, and the same names are asked for again and again while the view moves */
  width(t, font, track = 0) { let m = this.wd.get(font); if (!m) this.wd.set(font, (m = new Map())); let w = m.get(t); if (w === undefined) { if (this.wn++ > 6000) { this.wd.clear(); this.wd.set(font, (m = new Map())); this.wn = 1; } this.g.font = font; m.set(t, (w = this.g.measureText(t).width)); } return w + track * t.length; }
  text(t, px, weight, col, track = 0) {
    const key = `${t}|${px}|${weight}|${col}|${track}`; let s = this.sp.get(key); if (s) return s; const font = `${weight} ${px}px ${FONT}`, w = this.width(t, font, track), h = px * 1.5, c = document.createElement('canvas'); c.width = Math.ceil((w + 4) * this.k); c.height = Math.ceil(h * this.k); const g = c.getContext('2d'); g.scale(this.k, this.k); g.font = font; g.fillStyle = col; g.textBaseline = 'middle'; let x = 2;
    if (track) for (const q of t) { g.fillText(q, x, h / 2 + px * 0.04); x += g.measureText(q).width + track; } else g.fillText(t, x, h / 2 + px * 0.04); if (this.sp.size > 1400) this.sp.clear(); this.sp.set(key, (s = { c, w, h })); return s;
  }
  /** Draws lettering with its left middle at x, y. At rest it falls on whole pixels */
  put(s, x, y, z, a) { if (a <= 0.01) return; const g = this.g, k = this.k, r = this.calm ? (v) => Math.round(v * k) / k : (v) => v; g.globalAlpha = a; g.drawImage(s.c, r(x - 2 * z), r(y - (s.h * z) / 2), (s.c.width / k) * z, (s.c.height / k) * z); }

  /** Measures a mark at one of the SIZES: the flag, its writing, and the facts below it */
  shape(it, z) {
    const key = `${it.text || ''}|${it.icon || ''}|${it.kind || ''}|${it.sub || ''}|${z}|${this.k}`; if (it.at === key) return it.box; it.at = key; const o = (it.box = { z }), px = (it.px || 14) * z, F = (w, s) => `${w} ${s}px ${FONT}`; o.px = px; o.h = Math.round((it.h || 26) * z); o.pad = 9 * z; o.tile = it.icon ? o.h : 0; let t = it.text || ''; const max = (it.max || 190) * z, f = F(it.w || 600, px);
    if (t && this.width(t, f) > max) { while (t.length > 3 && this.width(`${t}…`, f) > max) t = t.slice(0, -1); t = `${t.trim()}…`; } o.t = t; o.tw = t ? this.width(t, f) : 0; o.w = o.tile + (t ? Math.max(o.tw + o.pad * 2, o.h * (o.tile ? 0 : 1.12)) : 0); o.f = f;
    if (it.sub) { o.sw = this.width(it.sub.toUpperCase(), F(540, 9.6 * z), 0.5 * z); o.w = Math.max(o.w, o.tile + o.sw + o.pad * 2); }
    if (it.more?.length) { const cap = 9.2, val = 12; o.rows = it.more.map((q) => { const l = (q.label || '').toUpperCase(), v = String(q.value ?? ''); return { ...q, l, v, lw: l ? this.width(l, F(520, cap), 0.35) : 0, vw: this.width(v, F(600, val)) }; }); o.rw = Math.max(...o.rows.map((q) => q.lw + q.vw + (q.l && q.v ? 18 : 0) + (q.dot ? 11 : 0) + 18)); o.mw = Math.max(o.w, o.rw); o.mh = o.rows.length * 17 + 9; } else { o.rows = null; o.mw = o.w; o.rw = o.mh = 0; } return o;
  }

  // ---- a mark's life
  /** it: what the mark shows now. Called for every mark that should be on show; the others leave by themselves */
  want(it, n, wait) { let q = this.all.get(it.id); if (!q) { q = { a: 0, m: 0, hot: 0, lift: 0, ox: it.side ? it.ox : 0, oy: it.side ? it.oy : 0, kx: 0, ky: 0, card: null, s: 0, far: null, f: it.f, z: sizeOf(it.f), x: it.x, y: it.y, z0: it.z, wait, id: it.id, d: null, dit: null, don: false }; this.all.set(it.id, q); } q.it = it; q.n = n; q.on = true; return q; }

  /** Moves every mark on by dt milliseconds and paints them from the far ones to the near ones. Returns true while something still moves.
      Most pictures of a view at rest are the same as the one before: then nothing is drawn, and the canvas, the plates and where the marks can be hit stay as they are.
      A new picture is drawn when the eye, the size of the picture, the light (o.night), o.moving, o.flat, o.hover, o.turn, o.top or o.right has changed,
      when a mark has come, gone, moved, faded or grown, when its plate stands off (ox, oy, s), or when it shows something else (same()), or when it is asked for with stale */
  paint(e, o) {
    const g = this.g, T = TONES[o.night ? 'night' : 'day'], still = o.still, dt = o.dt, near = (v, to, ms) => (still || Math.abs(to - v) < 0.004 ? to : v + (to - v) * (1 - Math.exp(-dt / ms))); let live = false, redo = this.stale, had = 0; this.calm = !o.moving; this.turn = -2.2 - ((o.turn || 0) * Math.PI) / 180; const L = this.L, G = this.G, E = e.vp.elements, go = (v, to, ms) => { const r = near(v, to, ms); if (r !== to) live = true; return r; }, is = (i, v) => { if (G[i] !== v) { G[i] = v; redo = true; } };
    is(0, T); is(1, this.calm); is(2, this.turn); is(3, !!o.flat); is(4, o.hover); is(5, o.top); is(6, o.right); is(7, e.W); is(8, e.H); for (let i = 0; i < 16; i++) is(9 + i, E[i]); is(25, o.rays); is(26, o.grown); /* e.project() reads these */ L.length = 0;
    for (const [id, q] of this.all) {
      const it = q.it, on = q.on, d = q.d; if (d) had++; if (on && q.wait > 0 && !still) { q.wait -= dt; live = true; if (d) { q.d = null; redo = true; } continue; } if (!on && q.a <= 0) { this.all.delete(id); if (d) redo = true; continue; } q.a = still ? +on : clamp(q.a + (on ? dt / (it.point ? IN / 2 : IN) : -dt / OUT)); if (o.flat && !still) q.a = clamp(q.a); if (!on && q.a <= 0) { this.all.delete(id); if (d) redo = true; continue; } if (on ? q.a < 1 : true) live = true;
      q.f = go(q.f, on ? it.f : q.f, 160); q.z = go(q.z, sizeOf(it.f) * (it.big || 1), 130); q.x = go(q.x, it.x, 150); q.y = go(q.y, it.y, 150); q.z0 = go(q.z0, it.z, 150); q.hot = go(q.hot, it.hot ? 1 : 0, 90); q.lift = go(q.lift, it.id === o.hover && !it.hot ? 1 : 0, 80);
      if (it.aside && it.icon && it.text && on) q.card = it; /* its plate stands off from its icon; it fades where it is when it closes */ const card = !!q.card, shut = card && q.card !== it; if (!shut) { const ms = o.flat ? 1 : SLIDE; q.ox = go(q.ox, it.ox || 0, ms); q.oy = go(q.oy, it.oy || 0, ms); } q.s = go(q.s, card && !shut ? 1 : 0, shut ? 60 : 90); if (shut && q.s <= 0) { q.card = null; q.m = q.ox = q.oy = 0; }
      const open = on && it.open && it.more?.length && (still || q.a > 0.84) ? 1 : 0; if (on && it.open && !open && it.more?.length) live = true; if (!q.card || q.card === it) { q.m = still ? open : clamp(q.m + Math.sign(open - q.m) * Math.min(Math.abs(open - q.m), dt / MORE)); if (q.m !== open) live = true; } L.push(q);
      if (!redo) { if (!d || d[0] !== q.a || d[1] !== q.m || d[2] !== q.f || d[3] !== q.z || d[4] !== q.x || d[5] !== q.y || d[6] !== q.z0 || d[7] !== q.hot || d[8] !== q.lift || d[9] !== q.ox || d[10] !== q.oy || d[11] !== q.s || q.don !== on || (q.dit !== it && !same(q.dit, it))) redo = true; else q.dit = it; }
    }
    if (had !== this.n) redo = true; /* a mark of the last picture was taken away from outside */ if (!redo) return live;
    // what this picture is drawn with is kept for every mark, then the marks are put where the eye sees them
    let n = 0; for (const q of L) { const d = q.d || (q.d = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); d[0] = q.a; d[1] = q.m; d[2] = q.f; d[3] = q.z; d[4] = q.x; d[5] = q.y; d[6] = q.z0; d[7] = q.hot; d[8] = q.lift; d[9] = q.ox; d[10] = q.oy; d[11] = q.s; q.don = q.on; q.dit = q.it; if ((q.p = e.project(q.x, q.y, q.z0))) L[n++] = q; } this.n = L.length; L.length = n; this.stale = this.blank = false;
    L.sort((a, b) => b.p[2] - a.p[2] + ((a.it.hot || 0) - (b.it.hot || 0)) * 1e6 + ((a.it.id === o.hover) - (b.it.id === o.hover)) * 1e5); g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, this.W, this.H); g.lineJoin = 'round'; this.panes = []; if (o.rays) this.lines(e, o.rays, o.grown); const ink = g.fillStyle; for (const q of L) this.one(g, q, T, e, o); g.globalAlpha = 1;
    if (g.fillStyle !== ink) this.stale = true; /* the first plate wipes with the colour that the picture before left behind (pane()): one more picture, and it is the colour this one leaves */ return live;
  }
  /** Height of the pole on the screen: a number of pixels, or as tall as it.tall metres look */
  rise(e, q) { const it = q.it, k = q.z / (it.big || 1); let up = (it.up ?? 34) * (0.45 + 0.55 * k); if (it.tall) { const t = e.project(q.x, q.y, q.z0 + it.tall); if (t) up = clamp(q.p[1] - t[1], up, 260); } return up; }
  /** A plate of glass. What lies farther away is wiped off the canvas there; the rim is drawn here because it has to be sharp */
  pane(g, T, x, y, w, h, r, a, lift) {
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = a; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.globalCompositeOperation = 'source-over'; this.panes.push([x, y, w, h, r, a, lift]);
    const c = Math.cos(this.turn), s = Math.sin(this.turn), l = (Math.abs(c) * w + Math.abs(s) * h) / 2, f = g.createLinearGradient(x + w / 2 + c * l, y + h / 2 + s * l, x + w / 2 - c * l, y + h / 2 - s * l); f.addColorStop(0, T.rim[0]); f.addColorStop(0.45, T.rim[1]); f.addColorStop(0.6, T.rim[1]); f.addColorStop(1, T.rim[0]); g.globalAlpha = a; g.strokeStyle = f; g.lineWidth = 1; g.beginPath(); g.roundRect(x + 0.5, y + 0.5, Math.max(w - 1, 0), Math.max(h - 1, 0), r.map((v) => Math.max(v - 0.5, 0))); g.stroke();
  }
  /** The pole: clear below the plate, fading towards the place it stands on */
  pole(g, T, x0, y0, x, y, a, col) { if (y0 - y < 1 || a < 0.01) return; g.globalAlpha = a; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); for (const [c, w] of [[T.under, 3], [col, 1.25]]) { const f = g.createLinearGradient(0, y0, 0, y); f.addColorStop(0, c[0]); f.addColorStop(0.7, c[1]); g.strokeStyle = f; g.lineWidth = w; g.stroke(); } }
  /** The thread between a place, a point or its icon (b), and the plate (r) that stands off from it: the shortest way from one to the other. foot: a point on the place, where there is no icon */
  thread(g, T, b, r, a, col, foot) {
    if (a < 0.01) return; const x = clamp((b[0] + b[2]) / 2, r[0], r[2]), y = clamp((b[1] + b[3]) / 2, r[1], r[3]), x0 = clamp(x, b[0], b[2]), y0 = clamp(y, b[1], b[3]); if (Math.hypot(x - x0, y - y0) > 1) { g.globalAlpha = a; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.strokeStyle = T.under[1]; g.lineWidth = 3; g.stroke(); g.strokeStyle = col[1]; g.lineWidth = 1.25; g.stroke(); }
    if (foot) { g.globalAlpha = a; g.fillStyle = col[1]; g.strokeStyle = T.under[1]; g.lineWidth = 1; g.beginPath(); g.arc(x0, y0, 2.6, 0, 7); g.fill(); g.stroke(); }
  }
  one(g, q, T, e, o) {
    const it = q.it, P = o.flat ? { pole: 1, plate: 1, text: 1 } : arrive(q.a), A = q.f ** 0.8 * smooth(0.06, 0.34, q.f) * (o.flat ? q.a : q.on ? 1 : clamp(q.a * 1.6)), [px, py] = q.p; q.far = null; if (A < 0.012) { q.r = null; return; }
    if (it.kind === 'dot') { g.globalAlpha = A; g.fillStyle = it.tone; g.beginPath(); g.arc(px, py, 3.3 * P.pole, 0, 7); g.fill(); g.strokeStyle = 'rgb(255 255 255 / .92)'; g.lineWidth = 1; g.stroke(); q.r = [px - 7, py - 7, px + 7, py + 7]; q.hold = hold(q.r); return; }
    const S = this.shape(it, sizeOf(it.f) * (it.big || 1)), k = q.z / S.z, C = q.card, m = C ? 0 : out(q.m), more = S.mh * m, off = !C && (Math.abs(q.ox) > 0.5 || Math.abs(q.oy) > 0.5), up = (this.rise(e, q) + more + m * 12 + q.lift * 4 + q.hot * 4) * P.pole, h = S.h * k, w = C ? h : lerp(S.w * k, S.rows ? Math.max(S.w * k, S.mw) : S.w * k, m), snap = (v) => (this.calm ? Math.round(v * this.k) / this.k : v), x = snap(px), y = snap(off ? py - up + q.oy : Math.max(py - up - (it.kind === 'disc' ? h : 0), it.force ? (o.top ?? 0) + 8 : it.floor ? 8 : -1e4)), a = Math.min(A * 1.2, 1), low = y + h + more, col = q.hot > 0.5 ? HOTLINE : LINE;
    if (it.kind === 'disc') return this.disc(g, q, S, k, x, y + h, A, P, T, it); if (!off) this.pole(g, T, px, py, x, P.plate > 0.02 ? low : y, A, col); if (P.plate <= 0.02) { q.r = null; return; }
    // the plate unfolds away from the pole; the head of a chosen one is orange
    const fw = w * P.plate, left = off ? snap(px - 0.6 + q.ox * P.plate) : it.force ? Math.min(x - 0.6, Math.max((o.right ?? this.W) - fw - 8, x - fw)) : x - 0.6, foot = py - this.rise(e, q) * P.pole; if (it.id !== o.hover) { q.kx = off ? q.ox : 0; q.ky = off ? q.oy : 0; } const rest = [x + q.kx, off ? foot + q.ky : y, x + q.kx + (C ? h : S.w * k), foot + q.ky + h]; /* where it was before the pointer came */ if (off) { if (px >= left && px <= left + fw && low < py) this.pole(g, T, px, py, x, low, A, col); else this.thread(g, T, [px, py, px, py], [left, y, left + fw, low], A, col, true); } this.plate(g, T, it, S, k, left, y, fw, h, m, A, a, q, P, off || C || left < x - 1, !!S.tile, C ? '' : S.t);
    q.r = [left - 4, (off ? y : Math.min(y, py - up)) - 3, left + (it.linked ? Math.min(h, fw) : fw) + 3, low + 3]; /* a name that shows because of something else (it.linked) must not take the pointer away from it */ if (off) { q.far = q.r; q.hold = hold(rest); } else q.hold = hold(q.r, rest);
    // the plate of a place that stands off: the icon stays where it was, and a thread leads to the name and the facts
    if (C && q.s > 0.01) {
      const B = this.shape(C, S.z), n = out(q.m), W = lerp(B.w - B.tile, Math.max(B.w - B.tile, B.rw), n), l = snap(px - 0.6 + h + q.ox), t = snap(foot + q.oy), H = h + B.mh * n, b = A * q.s; this.thread(g, T, [left, y, left + fw, y + h], [l, t, l + W, t + H], b, col); this.plate(g, T, C, B, k, l, t, W, h, n, b, Math.min(b * 1.2, 1), q, ALL, true, false, B.t); if (q.card === it && !it.linked) q.far = [l - 4, t - 3, l + W + 3, t + H + 3];
    }
  }
  /** One plate with its writing: its corner x, y, its width, the height of its head, m: how far the facts have unrolled, loose: no pole stands at its left edge, so that corner is round too, tile: whether it carries the icon, text: whether it carries the writing */
  plate(g, T, it, S, k, left, y, fw, h, m, A, a, q, P, loose, tile, text) {
    const R = Math.min(4 * k, fw / 2), more = S.mh * m, low = y + h + more, edge = loose ? R : 1, end = m > 0.02 ? 0 : R, foot = m > 0.02 ? 0 : edge, w = fw / P.plate, whole = text || m > 0.02; this.pane(g, T, left, y, fw, h + more, [R, R, R, edge], a, q.lift); if (q.hot > 0.01) { g.globalAlpha = A * q.hot; g.fillStyle = HOT; g.beginPath(); g.roundRect(left, y, fw, h, [R, R, end, foot]); g.fill(); }
    let tx = left; if (tile) { const tw = Math.min(h, fw); g.globalAlpha = A; g.fillStyle = it.color; g.beginPath(); g.roundRect(left, y, tw, h, [R, whole ? 0 : R, whole ? 0 : R, foot]); g.fill(); if (P.plate > 0.35) { const s = (h * 0.62) / 24; g.save(); g.globalAlpha = A * P.text; g.translate(left + h / 2 - 12 * s, y + h / 2 - 12 * s); g.scale(s, s); g.fillStyle = it.ink || '#fff'; g.fill(path(it.icon), 'evenodd'); g.restore(); } tx += h; }
    if (text && P.text > 0) { const pad = S.pad * k, b = Math.sqrt(A) * P.text, ty = y + h / 2, cx = (S.tile ? tx + pad : m > 0.02 ? lerp(left + (S.w * k - S.tw * k) / 2, left + 10, m) : left + (w - S.tw * k) / 2) - (1 - P.text) * 5; if (q.hot < 0.99) this.put(this.text(S.t, S.px, it.w || 600, T.text), cx, ty, k, b * (1 - q.hot)); if (q.hot > 0.01) this.put(this.text(S.t, S.px, it.w || 600, INK), cx, ty, k, b * q.hot); }
    // the facts unroll below it, one line after the other
    if (m > 0.02) { if (q.hot < 0.99) { g.globalAlpha = A * m * (1 - q.hot); g.fillStyle = T.rule; g.fillRect(left + 10, y + h - 0.5, Math.max(fw - 20, 0), 1); } S.rows.forEach((r, i) => { const b = A * clamp(m * (S.rows.length + 1.4) - i - 0.9), ry = y + h + 5 + 17 * i + 8.5; if (b <= 0.01 || ry > low) return; let rx = left + 10; if (r.dot) { g.globalAlpha = b; g.fillStyle = r.dot; g.beginPath(); g.arc(rx + 3, ry, 3, 0, 7); g.fill(); rx += 11; } if (r.l) this.put(this.text(r.l, 9.2, 540, T.soft, 0.35), rx, ry, 1, b); if (r.v) this.put(this.text(r.v, 12, 600, T.text), r.l ? left + w - 9 - r.vw : rx, ry, 1, b); }); }
  }
  /** Lines through the scene, over the picture and under all marks: { path: x, y, z of their points, color, w: width, dash, thin: without a dark edge }. t: how far they have grown, from 0 to 1 */
  lines(e, rays, t) {
    const { g } = this, k = out(clamp(t)), faint = clamp(50 / rays.length, 0.16, 0.45), M = e.vp.elements, W = e.W / 2, H = e.H / 2; /* hundreds of thin lines must not close into one surface */ g.save(); g.lineCap = g.lineJoin = 'round'; for (const r of rays) {
      const P = r.path, n = (P.length / 3 - 1) * k, last = Math.ceil(n); let pen = false, x = 0, y = 0, fx = NaN, fy = 0; g.beginPath();
      for (let i = 0; i <= last; i++) { // like Engine.project(), but without an array for every point. What lies behind the eye is left out
        const a = i * 3, f = i > n ? i - n : 0, u = P[a] - (f && (P[a] - P[a - 3]) * f), v = P[a + 1] - (f && (P[a + 1] - P[a - 2]) * f), z = P[a + 2] - (f && (P[a + 2] - P[a - 1]) * f), w = M[3] * u + M[7] * v + M[11] * z + M[15]; if (w < 0.1) { pen = false; continue; }
        x = ((M[0] * u + M[4] * v + M[8] * z + M[12]) / w + 1) * W; y = (1 - (M[1] * u + M[5] * v + M[9] * z + M[13]) / w) * H; if (i === 0) { fx = x; fy = y; } if (pen) g.lineTo(x, y); else { g.moveTo(x, y); pen = true; }
      }
      if (!r.thin) { g.globalAlpha = 0.42; g.strokeStyle = '#0a0e11'; g.lineWidth = r.w + 2; g.stroke(); } g.globalAlpha = r.thin ? faint : 1; g.strokeStyle = r.color; g.lineWidth = r.w; if (r.dash) { g.setLineDash([7, 6]); g.lineCap = 'butt'; } g.stroke(); if (r.dash) { g.setLineDash([]); g.lineCap = 'round'; }
      if (r.dash) { x = fx; y = fy; } if (!r.thin && k > 0.9 && (r.dash ? fx === fx : pen)) { g.globalAlpha = 1; g.fillStyle = r.color; g.strokeStyle = 'rgb(10 14 17 / .5)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r.dash ? 3.6 : 2.6, 0, 7); g.fill(); g.stroke(); }
    } g.restore();
  }
  /** A district: its number, a fine line, its name and how many blocks it has. At the edge of the screen only the number (it.short) */
  disc(g, q, S, k, x, y, A, P, T, it) {
    const h = 38 * k, r = 21 * k * P.plate, a = A * P.plate; this.pole(g, T, q.p[0], q.p[1], x, y, A, LINE); if (a < 0.01) { q.r = null; return; } const top = y - h, cy = y - h / 2, t = this.text(it.text, 13 * S.z, 600, T.text), s = this.text(it.sub.toUpperCase(), 9.6 * S.z, 540, T.soft, 0.5 * S.z), show = it.short ? 0 : P.text, end = r + (Math.max(t.w, s.w) + 20) * k * show, R = 5 * k;
    this.pane(g, T, x - r, top, r + end, h, [R, R, R, R], Math.min(a * 1.2, 1), q.lift); g.globalAlpha = a * show; g.fillStyle = T.rule; g.fillRect(x + r, top + 9 * k, 1, h - 18 * k);
    const n = this.text(it.num, (it.num.length > 3 ? 14 : 17) * S.z, 560, T.text), tx = x + r + 9 * k - (1 - P.text) * 6; this.put(n, x - (n.w * k) / 2, cy, k, a * P.text); this.put(t, tx, cy - 6.5 * k, k, a * show); this.put(s, tx, cy + 8 * k, k, a * show); q.r = [x - r - 4, top - 4, x + end + 2, y + 4]; q.hold = hold(q.r);
  }
}
