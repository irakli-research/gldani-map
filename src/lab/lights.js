// Light your window: at night every window of a block can be lit in a colour, with a wish from a list; a long front becomes a screen.
import { btn, figures, h, note, num } from '../ui/bits.js';
import { hash } from '../util.js';
import { planWall } from '../world/facade.js';
import { Pile, lin } from './gl.js';
import { acts, at, chips, copy, dots, page } from './kit.js';

export const COLOURS = ['#ffb43a', '#ff5a4d', '#ff6fb5', '#9b7bff', '#3fa9ff', '#35d08a'];
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const KEY = 'gldani-lights', SCREEN = 64962728, SAMPLES = 90;
/** Letters of five rows for the screen */
const ABC = { 2: ['111', '001', '111', '100', '111'], 0: ['111', '101', '101', '101', '111'], 7: ['111', '001', '010', '010', '010'], G: ['111', '100', '101', '101', '111'], L: ['100', '100', '100', '100', '111'], D: ['110', '101', '101', '101', '110'], A: ['010', '101', '111', '101', '101'], N: ['1001', '1101', '1011', '1001', '1001'], I: ['1', '1', '1', '1', '1'] };
const word = (t) => [0, 1, 2, 3, 4].map((r) => [...t].map((c) => ABC[c][r]).join('0'));
/** Pictures as rows of numbers: 0 dark, else a colour */
export const SHAPES = [null, word('2027'), ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'], ['000010000', '000111000', '000121000', '001111100', '001311100', '011111410', '000050000'], word('GLDANI')];
const INK = [null, ['#ffb43a'], ['#ff4058'], ['#35d08a', '#ffd24a', '#ff5a4d', '#3fa9ff', '#c98a4a'], ['#ffffff']];

/** One wall of a block with its windows: nb bays by the floors; at(k, f): the four corners of a window */
export function wallOf(b, i) { const R = b.rings[0], p = R[i], q = R[(i + 1) % R.length]; if (!p) return null; const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / L, (p[0] - q[0]) / L], u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], nb = planWall(b, b.style, { L, i, n, long: 1, deep: b.deep, doors: [], street: false }, b.floors).nb, bw = L / nb, base = b.zg + (b.plinth || 0); return { b, i, L, n, u, nb, bw, base, F: b.floors, mid: (k, f) => [p[0] + u[0] * (k + 0.5) * bw, p[1] + u[1] * (k + 0.5) * bw, base + (f + 0.53) * b.fh] }; }
/** The window under a point of a wall: { i, k, f } or null */
export function windowAt(b, x, y, z) { const R = b.rings[0]; let i = -1, D = 2.6, s = 0; R.forEach((p, j) => { const q = R[(j + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / L; if (t < 0 || t > L) return; const d = Math.abs((x - p[0]) * (q[1] - p[1]) - (y - p[1]) * (q[0] - p[0])) / L; if (d < D) { D = d; i = j; s = t; } }); if (i < 0) return null; const w = wallOf(b, i), f = Math.floor((z - w.base) / b.fh), k = Math.floor(s / w.bw); return w.L < 3 || f < 0 || f >= w.F || k < 0 || k >= w.nb ? null : { i, k, f }; }
/** A light as a word for the link: block, wall, bay, floor, colour, wish */
export const pack = (l) => [l.o, l.i, l.k, l.f, l.c, l.w].join('.');
export const unpack = (t) => { const v = String(t || '').split('.').map(Number); return v.length === 6 && v.every((n) => Number.isInteger(n) && n >= 0) && v[4] < COLOURS.length && v[5] < 8 ? { o: v[0], i: v[1], k: v[2], f: v[3], c: v[4], w: v[5] } : null; };

export class Lights {
  constructor(lab) { this.lab = lab; this.app = lab.app; this.c = 0; this.w = 0; this.pat = 1; this.last = null; try { this.mine = JSON.parse(store.get(KEY) || '[]').map(unpack).filter(Boolean); } catch { this.mine = []; } }
  find(osm) { return (this.map ??= new Map(this.app.w.model.list.map((b) => [+b.osm, b]))).get(osm); }
  get screen() { if (this.sc) return this.sc; const b = this.find(SCREEN), W = b.rings[0].map((_, i) => wallOf(b, i)); return (this.sc = W.sort((p, q) => q.n[1] * q.L - p.n[1] * p.L)[0]); }
  spot() { const b = this.find(SCREEN); return { x: b.cx, y: b.cy }; }
  /** Windows that are lit from the start, made up: a few on many blocks */
  get samples() { if (this.S) return this.S; const L = this.app.w.model.list.filter((b) => b.kind === 1 && b.floors >= 5 && !b.model && +b.osm !== SCREEN), S = []; for (let n = 0; S.length < SAMPLES && n < SAMPLES * 6; n++) { const b = L[Math.floor(hash(n * 7 + 1) * L.length)], W = b.rings[0].map((_, i) => wallOf(b, i)).filter((w) => w.L > 20); if (!W.length) continue; const w = W[Math.floor(hash(n * 11 + 2) * W.length)]; S.push({ o: +b.osm, i: w.i, k: Math.floor(hash(n * 13 + 3) * w.nb), f: 1 + Math.floor(hash(n * 17 + 4) * (w.F - 1)), c: Math.floor(hash(n * 19 + 5) * COLOURS.length), w: Math.floor(hash(n * 23 + 6) * 8), made: true }); } return (this.S = S); }
  open(arg) { const { app } = this, l = unpack(arg); if (l && this.find(l.o)) { const b = this.find(l.o); if (wallOf(b, l.i) && l.f < b.floors) this.guest = this.last = l; } this.lab.sun(at(new Date(), 20.5), 'clear'); this.set(); if (this.guest && l) this.look(this.guest); else this.front(); }
  front() { const { screen: s } = this, m = s.mid((s.nb - 1) / 2, s.F / 2); this.app.rig.to({ x: m[0], y: m[1], z: m[2] - 4, dist: 225, el: 7, az: (Math.atan2(s.n[0], s.n[1]) * 180) / Math.PI - 14 }, 1500); }
  look(l) { const w = wallOf(this.find(l.o), l.i), m = w.mid(l.k, l.f); this.app.rig.to({ x: m[0], y: m[1], z: m[2] - 1, dist: 95, el: 10, az: (Math.atan2(w.n[0], w.n[1]) * 180) / Math.PI + 18 }, 1300); }
  set() {
    const G = new Pile(), O = new Pile(), D = new Pile(), q = (P, w, k, f, c, a, r, out, tw) => { const m = w.mid(k, f), e = r[0], v = r[1], X = (s, t) => [m[0] + w.n[0] * out + w.u[0] * s * e, m[1] + w.n[1] * out + w.u[1] * s * e, m[2] + t * v]; P.quad([X(-1, -1), X(1, -1), X(1, 1), X(-1, 1)], [w.n[0], w.n[1], 0], [...lin(c), a], [[0, 0, 0, tw], [1, 0, 0, tw], [1, 1, 0, tw], [0, 1, 0, tw]]); }, put = (w, k, f, c, tw, big) => { q(G, w, k, f, c, 1, [w.bw * (big ? 0.4 : 0.32), w.b.fh * (big ? 0.36 : 0.29)], 1.35, tw); q(O, w, k, f, c, big ? 0.5 : 0.85, [w.bw * (big ? 1.1 : 1.7), w.b.fh * (big ? 1.1 : 1.7)], 1.5, tw); };
    for (const l of [...this.samples, ...this.mine, ...(this.guest ? [this.guest] : [])]) { const b = this.find(l.o), w = b && wallOf(b, l.i); if (w && l.k < w.nb && l.f < w.F) put(w, l.k, l.f, COLOURS[l.c], 0.1 + hash(l.k * 7 + l.f * 31 + l.o)); }
    const shape = SHAPES[this.pat]; if (shape) { const w = this.screen, W = shape[0].length, H = shape.length, k0 = Math.floor((w.nb - W * (this.pat === 1 || this.pat === 4 ? 2 : 2)) / 2), f0 = Math.floor((w.F - H) / 2); for (let f = 0; f < w.F; f++) for (let k = 0; k < w.nb; k++) { const r = shape[H - 1 - (f - f0)], v = r ? +(r[Math.floor((k - k0) / 2)] || 0) * (k >= k0 ? 1 : 0) : 0; if (v) put(w, k, f, INK[this.pat][v - 1], 0.1 + (k + f) * 0.05, true); else q(D, w, k, f, '#0a0d12', 0.72, [w.bw * 0.5, w.b.fh * 0.5], 1.32, 0); } } this.lab.paper.put('dark', D, 'wall'); this.lab.paper.put('glow', G, 'glow'); this.lab.paper.put('halo', O, 'halo'); this.app.need = true;
  }
  keep() { store.set(KEY, JSON.stringify(this.mine.map(pack))); }
  panel(w) {
    const { app } = this, on = this.samples.length + this.mine.length + (this.guest ? 1 : 0), go = () => { this.set(); this.lab.fresh(); app.ui.panel(); };
    return [note(w.lead), h(w.colour), dots(COLOURS, this.c, (i) => { this.c = i; app.ui.panel(); }, w.colour), h(w.wish), chips(w.wishes, this.w, (i) => { this.w = i; app.ui.panel(); }, w.wish), figures([[num(on), w.n], [num(this.mine.length), w.mine]]), h(w.show), chips(w.pats, this.pat, (i) => { this.pat = i; go(); if (i) this.front(); }, w.show),
      acts(false, this.last && !this.last.made ? btn(w.share, () => copy(app, `${page()}#light=${pack(this.last)}${app.s.lang === 'en' ? '&lang=en' : ''}`, w.copied), { class: 'btn main' }) : null, btn(w.view, () => this.front(), { class: 'btn' }), this.mine.length ? btn(w.off, () => { this.mine = []; this.last = null; this.keep(); go(); }, { class: 'btn' }) : null), note(w.made)];
  }
  tap(h) { const { app } = this, w = this.lab.w.light_, b = h.b, q = b?.kind === 1 && !b.model && windowAt(b, h.x, h.y, h.z); if (!q) { if (b) app.ui.toast(w.wall); return true; } const o = +b.osm, same = (l) => l.o === o && l.i === q.i && l.k === q.k && l.f === q.f, i = this.mine.findIndex(same); if (i >= 0) { this.mine.splice(i, 1); this.last = this.mine.at(-1) || null; } else { this.last = { o, ...q, c: this.c, w: this.w }; this.mine.push(this.last); if (this.mine.length > 200) this.mine.shift(); } this.keep(); this.set(); this.lab.fresh(); app.ui.panel(); return true; }
  tick(dt, calm) { return !calm; }
  /** The wish over the light that was put on or opened last */
  signs() { const l = this.last, b = l && this.find(l.o), w = b && wallOf(b, l.i); if (!w) return []; const m = w.mid(l.k, l.f); return [{ id: 'wish', x: m[0] + w.n[0] * 2, y: m[1] + w.n[1] * 2, z: m[2] + 1.6, icon: 'house', color: COLOURS[l.c], text: this.lab.w.light_.wishes[l.w], on: true, hit: { lab: 'wish' } }]; }
}
