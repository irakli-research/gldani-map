// Marks that stand in the 3D view like objects of augmented reality: a square lies on the ground or the roof, a thin pole rises from it and
// carries a flag, and close to the eye the flag unrolls a few facts. Near marks are large and clear, far ones small and faint, then gone.
// This file knows how a mark looks and moves; labels.js decides which ones are on show.
import { clamp, lerp, smooth } from '../util.js';
import { G } from './icons.js';

export const FONT = '"Google Sans", "Noto Sans Georgian", system-ui, sans-serif', HOT = '#ff8a3d', INK = '#14171a';
const PATH = {}, path = (n) => (PATH[n] ??= new Path2D(G[n] || G.dot)), out = (t) => 1 - (1 - t) ** 4, part = (a, from, to) => out(clamp((a - from) / (to - from)));

/** Sizes the lettering is drawn at. A mark at rest has exactly one of them, so its letters stay sharp */
export const SIZES = [0.7, 0.8, 0.9, 1];
export const sizeOf = (f) => SIZES[Math.min(Math.floor(clamp(f) * SIZES.length), SIZES.length - 1)];
/** How near something is: 1 up to a metres, 0 from b metres */
export const nearness = (D, a, b) => 1 - smooth(a, b, D);
/** The parts of a mark while it arrives (a from 0 to 1): the square closes in on its place, the pole grows, the flag unfolds, the writing follows */
export const arrive = (a) => ({ foot: part(a, 0, 0.42), pole: part(a, 0.1, 0.6), flag: part(a, 0.36, 0.84), text: part(a, 0.56, 1) });
export const IN = 640, OUT = 230, MORE = 340;

const TONES = {
  day: { flag: 'rgb(20 23 26 / .92)', text: '#fff', edge: 'rgb(255 255 255 / .22)', more: 'rgb(20 23 26 / .74)', line: '#fff', under: 'rgb(10 14 17 / .34)' },
  night: { flag: 'rgb(248 248 245 / .96)', text: INK, edge: 'rgb(255 255 255 / .9)', more: 'rgb(12 15 18 / .78)', line: '#fff', under: 'rgb(0 0 0 / .5)' },
};

export class Marks {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.sp = new Map(); this.all = new Map(); this.k = 1; this.W = this.H = 0; }
  resize(W, H) { const k = Math.min(devicePixelRatio || 1, 2); if (this.W === W && this.H === H && this.k === k) return; Object.assign(this, { W, H, k }); this.c.width = W * k; this.c.height = H * k; this.sp.clear(); }
  clear() { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.c.width, this.c.height); }

  // ---- lettering, kept as small pictures
  width(t, font, track = 0) { this.g.font = font; return this.g.measureText(t).width + track * t.length; }
  text(t, px, weight, col, track = 0) {
    const key = `${t}|${px}|${weight}|${col}`; let s = this.sp.get(key); if (s) return s; const font = `${weight} ${px}px ${FONT}`, w = this.width(t, font, track), h = px * 1.5, c = document.createElement('canvas'); c.width = Math.ceil((w + 4) * this.k); c.height = Math.ceil(h * this.k); const g = c.getContext('2d'); g.scale(this.k, this.k); g.font = font; g.fillStyle = col; g.textBaseline = 'middle'; let x = 2;
    if (track) for (const q of t) { g.fillText(q, x, h / 2 + px * 0.04); x += g.measureText(q).width + track; } else g.fillText(t, x, h / 2 + px * 0.04); if (this.sp.size > 1400) this.sp.clear(); this.sp.set(key, (s = { c, w, h })); return s;
  }
  /** Draws lettering with its left middle at x, y. At rest it falls on whole pixels */
  put(s, x, y, z, a) { if (a <= 0.01) return; const g = this.g, k = this.k, r = this.calm ? (v) => Math.round(v * k) / k : (v) => v; g.globalAlpha = a; g.drawImage(s.c, r(x - 2 * z), r(y - (s.h * z) / 2), (s.c.width / k) * z, (s.c.height / k) * z); }

  /** Measures a mark at one of the SIZES: the flag, its writing, and the facts below it */
  shape(it, z) {
    const key = `${it.text || ''}|${it.icon || ''}|${it.kind || ''}|${it.sub || ''}|${z}|${this.k}`; if (it.at === key) return it.box; it.at = key; const o = (it.box = { z }), px = (it.px || 14) * z, F = (w, s) => `${w} ${s}px ${FONT}`; o.px = px; o.h = Math.round((it.h || 26) * z); o.pad = 9 * z; o.tile = it.icon ? o.h : 0; let t = it.text || ''; const max = (it.max || 190) * z, f = F(it.w || 600, px);
    if (t && this.width(t, f) > max) { while (t.length > 3 && this.width(`${t}…`, f) > max) t = t.slice(0, -1); t = `${t.trim()}…`; } o.t = t; o.tw = t ? this.width(t, f) : 0; o.w = o.tile + (t ? Math.max(o.tw + o.pad * 2, o.h * (o.tile ? 0 : 1.12)) : 0); o.f = f;
    if (it.sub) { o.sw = this.width(it.sub.toUpperCase(), F(560, 8.6 * z), 0.7 * z); o.w = Math.max(o.w, o.tile + o.sw + o.pad * 2); }
    if (it.more?.length) { const cap = 9.2, val = 12; o.rows = it.more.map((q) => { const l = (q.label || '').toUpperCase(), v = String(q.value ?? ''); return { ...q, l, v, lw: l ? this.width(l, F(520, cap), 0.35) : 0, vw: this.width(v, F(600, val)) }; }); o.mw = Math.max(o.w, ...o.rows.map((q) => q.lw + q.vw + (q.l && q.v ? 18 : 0) + (q.dot ? 11 : 0) + 18)); o.mh = o.rows.length * 17 + 9; } else { o.rows = null; o.mw = o.w; o.mh = 0; } return o;
  }

  // ---- a mark's life
  /** it: what the mark shows now. Called for every mark that should be on show; the others leave by themselves */
  want(it, n, wait) { let q = this.all.get(it.id); if (!q) { q = { a: 0, m: 0, hot: 0, lift: 0, f: it.f, z: sizeOf(it.f), x: it.x, y: it.y, z0: it.z, wait, id: it.id }; this.all.set(it.id, q); } q.it = it; q.n = n; q.on = true; return q; }

  /** Moves every mark on by dt milliseconds and paints them from the far ones to the near ones. Returns true while something still moves */
  paint(e, o) {
    const g = this.g, T = TONES[o.night ? 'night' : 'day'], still = o.still, dt = o.dt, near = (v, to, ms) => (still || Math.abs(to - v) < 0.004 ? to : v + (to - v) * (1 - Math.exp(-dt / ms))); let live = false; this.calm = !o.moving; const L = [];
    for (const [id, q] of this.all) {
      const it = q.it, on = q.on; if (on && q.wait > 0 && !still) { q.wait -= dt; live = true; continue; } if (!on && q.a <= 0) { this.all.delete(id); continue; } q.a = still ? +on : clamp(q.a + (on ? dt / IN : -dt / OUT)); if (o.flat && !still) q.a = clamp(q.a); if (!on && q.a <= 0) { this.all.delete(id); continue; } if (on ? q.a < 1 : true) live = true;
      const f = on ? it.f : q.f, z = sizeOf(it.f) * (it.big || 1); for (const [k, to, ms] of [['f', f, 160], ['z', z, 130], ['x', it.x, 150], ['y', it.y, 150], ['z0', it.z, 150], ['hot', it.hot ? 1 : 0, 90], ['lift', it.id === o.hover && !it.hot ? 1 : 0, 80]]) { const v = near(q[k], to, ms); if (v !== to) live = true; q[k] = v; }
      const open = on && it.open && it.more?.length ? 1 : 0; q.m = still ? open : clamp(q.m + Math.sign(open - q.m) * Math.min(Math.abs(open - q.m), dt / MORE)); if (q.m !== open) live = true; const p = e.project(q.x, q.y, q.z0); if (!p) { q.p = null; continue; } q.p = p; L.push(q);
    }
    L.sort((a, b) => b.p[2] - a.p[2] + ((a.it.hot || 0) - (b.it.hot || 0)) * 1e6 + ((a.it.id === o.hover) - (b.it.id === o.hover)) * 1e5); g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, this.W, this.H); g.lineJoin = 'round'; for (const q of L) this.one(g, q, T, e, o); g.globalAlpha = 1; return live;
  }
  /** Height of the pole on the screen: a number of pixels, or as tall as it.tall metres look */
  rise(e, q) { const it = q.it, k = q.z / (it.big || 1); let up = (it.up ?? 34) * (0.45 + 0.55 * k); if (it.tall) { const t = e.project(q.x, q.y, q.z0 + it.tall); if (t) up = clamp(q.p[1] - t[1], up, 260); } return up; }
  one(g, q, T, e, o) {
    const it = q.it, P = o.flat ? { foot: 1, pole: 1, flag: 1, text: 1 } : arrive(q.a), A = q.f ** 0.8 * smooth(0.06, 0.34, q.f) * (o.flat ? q.a : q.on ? 1 : clamp(q.a * 1.6)), col = it.tone || T.line, [px, py] = q.p; if (A < 0.012) { q.r = null; return; }
    if (it.kind === 'dot') { const r = 3.1 * P.foot; g.globalAlpha = A; g.fillStyle = it.tone; g.beginPath(); g.roundRect(px - r, py - r, r * 2, r * 2, 1.6); g.fill(); g.strokeStyle = 'rgb(255 255 255 / .92)'; g.lineWidth = 1; g.stroke(); q.r = [px - 7, py - 7, px + 7, py + 7]; return; }
    const S = this.shape(it, sizeOf(it.f) * (it.big || 1)), k = q.z / S.z, m = out(q.m), more = S.mh * m, up = (this.rise(e, q) + more + m * 12 + q.lift * 4 + q.hot * 4) * P.pole, h = S.h * k, w = lerp(S.w * k, S.rows ? Math.max(S.w * k, S.mw) : S.w * k, m), x = this.calm ? Math.round(px * this.k) / this.k : px, top = Math.max(py - up - (it.kind === 'disc' ? h : 0), q.hot > 0 ? Math.min((o.top ?? 0) + 8, py - h - more - 8) : it.floor ? 8 : -1e4), y = this.calm ? Math.round(top * this.k) / this.k : top;
    // the square on the ground: it closes in on the place, and beats slowly under a chosen mark
    if (!it.bare) this.foot(g, e, q, it, T, A, P.foot, col, o); else { g.globalAlpha = A * P.foot; g.fillStyle = col; g.beginPath(); g.arc(px, py, 2, 0, 7); g.fill(); }
    // the pole
    if (P.pole > 0.01) { const b = y; g.globalAlpha = A; g.lineCap = 'butt'; g.beginPath(); g.moveTo(px, py); g.lineTo(x, b); g.strokeStyle = T.under; g.lineWidth = 3; g.stroke(); g.strokeStyle = q.hot > 0.5 ? HOT : T.line; g.lineWidth = 1.25; g.stroke(); }
    if (it.kind === 'disc') return this.disc(g, q, S, k, x, y + h, A, P, T, it); if (P.flag <= 0.01) { q.r = null; return; }
    // the flag unfolds away from the pole
    const fw = w * P.flag, R = Math.min(5 * k, fw / 2), left = x - 0.6; g.globalAlpha = A; g.fillStyle = T.flag; g.beginPath(); g.roundRect(left, y, fw, h, [0, R, m > 0.02 ? 0 : R, 0]); g.fill(); if (q.hot > 0.01) { g.globalAlpha = A * q.hot; g.fillStyle = HOT; g.fill(); } if (q.lift > 0.01) { g.globalAlpha = A * q.lift * 0.14; g.fillStyle = o.night ? '#000' : '#fff'; g.fill(); } g.globalAlpha = A; if (!o.night && q.hot < 0.5) { g.strokeStyle = T.edge; g.lineWidth = 1; g.stroke(); }
    let tx = left; if (S.tile) { const tw = Math.min(h, fw); g.fillStyle = it.color; g.beginPath(); g.roundRect(left, y, tw, h, S.t || m > 0.02 ? 0 : [0, R, R, 0]); g.fill(); if (P.flag > 0.35) { const s = (h * 0.62) / 24; g.save(); g.globalAlpha = A * P.text; g.translate(left + h / 2 - 12 * s, y + h / 2 - 12 * s); g.scale(s, s); g.fillStyle = it.ink || '#fff'; g.fill(path(it.icon), 'evenodd'); g.restore(); } tx += h; }
    if (S.t && P.text > 0) { const pad = S.pad * k, a = Math.sqrt(A) * P.text, ty = y + h / 2, cx = (S.tile ? tx + pad : m > 0.02 ? lerp(left + (S.w * k - S.tw * k) / 2, left + 10, m) : left + (w - S.tw * k) / 2) - (1 - P.text) * 5; if (q.hot < 0.99) this.put(this.text(S.t, S.px, it.w || 600, it.color && !S.tile ? '#fff' : T.text), cx, ty, k, a * (1 - q.hot)); if (q.hot > 0.01) this.put(this.text(S.t, S.px, it.w || 600, INK), cx, ty, k, a * q.hot); }
    // the facts unroll below it, one line after the other
    if (m > 0.02) { g.globalAlpha = A; g.fillStyle = T.more; g.beginPath(); g.roundRect(left, y + h, w, more, [0, 0, 5, 0]); g.fill(); g.strokeStyle = 'rgb(255 255 255 / .16)'; g.lineWidth = 1; g.stroke(); S.rows.forEach((r, i) => { const a = A * clamp(m * (S.rows.length + 1.4) - i - 0.9), ry = y + h + 5 + 17 * i + 8.5; if (a <= 0.01 || ry > y + h + more) return; let rx = left + 10; if (r.dot) { g.globalAlpha = a; g.fillStyle = r.dot; g.beginPath(); g.arc(rx + 3, ry, 3, 0, 7); g.fill(); rx += 11; } if (r.l) this.put(this.text(r.l, 9.2, 520, 'rgb(255 255 255 / .68)', 0.35), rx, ry, 1, a); if (r.v) this.put(this.text(r.v, 12, 600, '#fff'), r.l ? left + w - 9 - r.vw : rx, ry, 1, a); }); }
    q.r = [left - 4, y - 3, left + fw + 3, y + h + more + 3]; q.foot = [px, py];
  }
  foot(g, e, q, it, T, A, a, col, o) {
    const r = (it.foot || 2.2) * (2.1 - 1.1 * a), c = Math.cos(it.turn || 0) * r, s = Math.sin(it.turn || 0) * r, P = [[c - s, s + c], [-c - s, -s + c], [-c + s, -s - c], [c + s, s - c]].map(([u, v]) => e.project(q.x + u, q.y + v, q.z0)); if (P.some((p) => !p)) return; const wide = Math.abs(P[0][0] - P[2][0]) + Math.abs(P[0][1] - P[2][1]), hot = q.hot > 0.5, C = hot ? HOT : col;
    const ring = (k) => { g.beginPath(); P.forEach((p, i) => { const x = q.p[0] + (p[0] - q.p[0]) * k, y = q.p[1] + (p[1] - q.p[1]) * k; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); };
    if (wide > 7) { ring(1); g.fillStyle = C; g.globalAlpha = A * a * (hot ? 0.3 : 0.2); g.fill(); g.globalAlpha = A * a * 0.95; g.strokeStyle = T.under; g.lineWidth = 2.6; g.stroke(); g.strokeStyle = C; g.lineWidth = 1.2; g.stroke(); if (hot && !o.flat && !o.still) { const t = (o.t / 1900) % 1; ring(1 + t * 1.7); g.globalAlpha = A * (1 - t) ** 2 * 0.8; g.stroke(); } }
    g.globalAlpha = A * a; g.fillStyle = C; g.beginPath(); g.arc(q.p[0], q.p[1], clamp(wide * 0.09, 1.6, 2.6), 0, 7); g.fill();
  }
  /** A district: its number in a round badge on the pole, its name beside it in both languages */
  disc(g, q, S, k, x, y, A, P, T, it) {
    const r = 19 * k * (0.6 + 0.4 * P.flag), a = A * P.flag; if (a < 0.01) { q.r = null; return; } const cy = y - r, h = r * 0.88, t = this.text(it.text, 13 * S.z, 600, '#fff'), s = this.text(it.sub.toUpperCase(), 8.6 * S.z, 560, 'rgb(255 255 255 / .8)', 0.7 * S.z), tw = Math.max(t.w, s.w) * k, end = r + 9 * k + (tw + 15 * k) * P.text;
    g.globalAlpha = a * P.text; g.fillStyle = 'rgb(15 18 21 / .66)'; g.beginPath(); g.roundRect(x, cy - h, end, h * 2, [0, h, h, 0]); g.fill(); g.globalAlpha = a; g.fillStyle = T.flag; g.beginPath(); g.arc(x, cy, r, 0, 7); g.fill(); if (q.hot > 0.01) { g.globalAlpha = a * q.hot; g.fillStyle = HOT; g.fill(); g.globalAlpha = a; } g.strokeStyle = q.hot > 0.5 ? HOT : 'rgb(255 255 255 / .95)'; g.lineWidth = 1.4; g.stroke(); g.beginPath(); g.arc(x, cy, r + 3.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * P.text); g.globalAlpha = a * 0.5; g.lineWidth = 1; g.stroke();
    const n = this.text(it.num, (it.num.length > 3 ? 12.5 : 15) * S.z, 620, q.hot > 0.5 ? INK : T.text), tx = x + r + 9 * k - (1 - P.text) * 6; this.put(n, x - (n.w * k) / 2, cy, k, a * P.text); this.put(t, tx, cy - 6 * k, k, a * P.text); this.put(s, tx, cy + 8.5 * k, k, a * P.text); q.r = [x - r - 4, cy - r - 4, x + end + 2, cy + r + 4];
  }
}
