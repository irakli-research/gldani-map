// The render: a still view is followed ray by ray to its final state and can then be saved as a PNG, as large as the screen or in 4K.
// A large picture is worked on tile by tile, so that it needs no more graphics memory than a small one. The map itself stands still meanwhile.
import * as THREE from 'three';
import { U, pass, plain } from '../gfx/common.js';
import { Post } from '../gfx/post.js';
import { el } from '../util.js';
import { btn, seg } from '../ui/bits.js';
import { under } from '../world/ground.js';
import { Path, DONE, able } from './path.js';
import { Shutter } from './shutter.js';
import { Still, SHOWN } from './still.js';
import { store } from '../core.js';
import { FULL, EYE, LAY, SPREAD } from './shaders.js';

/** Longer side of a 4K picture; pixels that one tile may have; pixels by which tiles overlap; passes of the first look at the whole */
const LONG = 3840, TILE = 2.6e6, LAP = 48, LOOK = 20;
/** In a picture small things are drawn so many times farther than on the map, and trees with all their leaves up to so many metres */
const MORE = 2.5, LEAVES = 240;
/** Size of the picture for a view of w by h pixels; large: 4K, but never smaller than the screen shows it */
export const sized = (w, h, large) => { const k = large ? Math.max(LONG / Math.max(w, h), 1) : 1; return [Math.round(w * k), Math.round(h * k)]; };
/** Cuts a picture into tiles. x, y, w, h: what a tile covers with its overlap; X, Y, W, H: the part that is its own */
export function tiles(w, h, most = TILE, lap = LAP) {
  let nx = 1, ny = 1; const part = (n, all) => Math.ceil(all / n) + (n > 1 ? lap * 2 : 0); while (part(nx, w) * part(ny, h) > most) part(nx, w) > part(ny, h) ? nx++ : ny++; const cut = (n, all, i) => Math.round((all * i) / n), L = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const X = cut(nx, w, i), Y = cut(ny, h, j), W = cut(nx, w, i + 1) - X, H = cut(ny, h, j + 1) - Y, x = Math.max(X - lap, 0), y = Math.max(Y - lap, 0); L.push({ X, Y, W, H, x, y, w: Math.min(X + W + lap, w) - x, h: Math.min(Y + H + lap, h) - y }); } return L;
}
/** The projection that shows only this tile of the whole picture */
export function through(P, t, w, h) { const M = P.clone(), e = M.elements, sx = w / t.w, sy = h / t.h, cx = ((t.x + t.w / 2) / w) * 2 - 1, cy = ((t.y + t.h / 2) / h) * 2 - 1; e[0] *= sx; e[5] *= sy; e[8] = sx * (e[8] + cx); e[9] = sy * (e[9] + cy); return M; }

export class Studio {
  /** state: null (closed), 'view' (the person looks for a view), 'work', 'done' */
  constructor(app) { this.app = app; this.state = null; this.large = true; this.still = new Still(app, store.get('gldani-still')); this.bar = el('div', { class: 'shot', role: 'region' }); this.block = (e) => { if (this.busy && e.key !== 'Tab' && !this.bar.contains(e.target)) { e.stopPropagation(); if (!e.metaKey && !e.ctrlKey) e.preventDefault(); } if (e.key === 'Escape' && this.state) { e.stopPropagation(); this.state === 'work' ? this.halt() : this.close(); } }; }
  /** While a picture is worked on or looked at, the map must not draw over it */
  get busy() { return this.state === 'work' || this.state === 'done'; }
  get t() { return this.app.t.shot; }
  open() { if (this.state) return; const { app } = this; app.s.playing = app.s.yplay = false; this.state = 'view'; document.documentElement.classList.add('shoot'); document.body.append(this.bar); addEventListener('keydown', this.block, true); app.ui.time(); app.need = true; this.draw(); }
  close() { this.leave(); this.state = null; this.still.close(); this.path?.stop(); this.path = null; document.documentElement.classList.remove('shoot', 'still'); this.bar.remove(); removeEventListener('keydown', this.block, true); this.app.need = true; }
  /** The bar at the foot of the picture */
  draw() {
    const { t, app } = this, B = (k, f, o) => btn(t[k], f, { text: 1, ...o }); this.bar.setAttribute('aria-label', t.open); this.fill = this.word = null; const e = app.e, signs = seg(t.signs, SHOWN.indexOf(this.still.mode), (i) => this.pick(i), t.sign);
    if (this.state === 'view') { const px = [e.post.col.width / e.scale, e.post.col.height / e.scale], name = (l) => { const [w, h] = sized(...px, l); return `${l ? '4K' : t.screen}, ${w} × ${h}`; }; this.bar.replaceChildren(el('p', {}, this.error ? el('b', {}, t.fail) : el('b', {}, t.pick), el('small', {}, t.note)), seg([name(false), name(true)], +this.large, (i) => { this.large = !!i; this.draw(); }, t.size), signs, el('div', { class: 'sb' }, B('go', () => this.work(), { icon: 'shot', class: 'btn main' }), B('close', () => this.close()))); }
    else if (this.state === 'work') this.bar.replaceChildren(el('p', { role: 'status' }, (this.word = el('b', {}, t.prep)), el('small', {}, t.away)), el('div', { class: 'sp', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': t.open }, (this.fill = el('i', {}))), el('div', { class: 'sb' }, B('stop', () => this.halt())));
    else this.bar.replaceChildren(el('p', { role: 'status' }, el('b', {}, t.done), el('small', {}, this.file ? `${this.W} × ${this.H}, PNG, ${(this.file.size / 1e6).toFixed(1)} MB` : `${this.W} × ${this.H}, PNG`)), signs, el('div', { class: 'sb' }, B('save', () => this.save(), { icon: 'save', class: 'btn main', disabled: !this.file }), B('again', () => this.halt()), B('close', () => this.close())));
    document.documentElement.classList.toggle('still', this.busy); (app.rig.walk && !this.busy ? app.rig.el : this.bar.querySelector('.main, .btn'))?.focus({ preventScroll: true });
  }
  /** The plates of glass over the picture, while one looks for the view (the app calls it after every picture) */
  over() { if (this.state === 'view') this.still.draw(this.app.e.post); }
  /** Another choice of plates: in the finished picture too, which needs no new render for it */
  async pick(i) { this.still.mode = SHOWN[i]; this.still.key = null; store.set('gldani-still', SHOWN[i]); this.app.need = true; if (this.state !== 'done') return this.draw(); const run = this.run; this.show(); this.file = null; this.draw(); const file = await this.png(); if (run === this.run && this.still.mode === SHOWN[i]) { this.file = file; this.draw(); } }
  /** Back to looking for a view */
  halt() { this.leave(); this.state = 'view'; this.draw(); this.app.need = true; }
  /** Lets go of everything the picture needed, and lets the map move again */
  leave() {
    this.run = (this.run || 0) + 1; this.clock?.terminate(); this.clock = null; const { app } = this, { e } = app; this.still.hold(false); this.shutter?.close(); this.shutter = null; if (this.path) this.path.shutter = null; if (this.kept) { e.scale = this.kept.scale; U.uSel.value = this.kept.sel; U.uPx.value = this.kept.px; if (e.mirror) e.mirror.share = this.kept.share; e.q = this.kept.q; app.w.trees.upTo(this.kept.near); app.w.ground.refresh(); this.kept = null; e.sh.invalidate(); }
    if (this.out) { for (const x of [this.out.col, this.out.ao, this.out.ao2, ...this.out.chain]) x.dispose(); for (const k of ['mAO', 'mBlur', 'mDown', 'mUp', 'mFinal']) this.out[k].dispose(); this.out = null; } for (const m of Object.values(this.m || {})) m.dispose(); this.m = null; this.x?.dispose(); this.x = null; this.path?.free(); this.file = null; e.dirty = true; if (this.late) { this.late = false; this.state = null; app.applyTime(); }
  }
  async work() {
    const { app } = this, { e } = app, r = e.r, run = (this.run = (this.run || 0) + 1), gone = () => run !== this.run; this.error = null; this.state = 'work'; this.draw(); this.began = performance.now();
    try {
      if (!able(r)) throw new Error('float'); this.path ??= new Path(app.w); await this.path.start(); if (gone()) return;
      // the ordinary picture first: it lies under the traced one until that has settled
      const { trees } = app.w; this.kept = { scale: e.scale, sel: U.uSel.value, px: U.uPx.value, share: e.mirror?.share, q: e.q, near: trees.near }; e.q = { ...e.q, near: e.q.near * MORE }; trees.upTo(Math.max(trees.near, LEAVES)); e.scale = 1; e.resize(); const w = e.post.col.width, h = e.post.col.height; [this.W, this.H] = sized(w, h, this.large); const { W, H } = this; if (e.mirror) { e.mirror.share = Math.min((W / w) * 0.6, 1.2); e.mirror.n = 0; } app.ptr = null; U.uSel.value = -1; e.quiet = true; e.dirty = true; app.draw(performance.now()); this.still.hold(true); app.w.turf?.update(app.w.eye, app.w.eye[2]-app.w.view.z, true); this.kept.px = U.uPx.value; this.path.shutter = this.shutter = new Shutter(app.w); this.shutter.open();
      const v = (value) => ({ value }), F = { depthTest: false, depthWrite: false }, N = { ...F, blending: THREE.NoBlending }; this.x = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      this.m = { eye: plain(FULL, EYE, { uA: v(null), uB: v(e.post.col.texture), uD: v(null) }, N), lay: plain(FULL, LAY, { uA: v(null), uX: v(this.x.texture), uK: v(1), uRamp: v(new THREE.Vector2()) }, { ...F, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), spread: plain(FULL, SPREAD, { uA: v(e.post.col.texture) }, N) };
      this.out = new Post(r); this.out.size(W, H, 0); this.base = e.cam.projectionMatrix.clone(); pass(r, this.m.spread, this.out.col); const all = { x: 0, y: 0, w, h, X: 0, Y: 0, W: w, H: h, look: true, n: this.large && W > w ? LOOK : DONE }, list = all.n === DONE ? [all] : [all, ...tiles(W, H).map((q) => ({ ...q, n: DONE }))]; this.whole = [w, h]; this.total = list.reduce((s, q) => s + q.w * q.h * q.n, 0); this.past = 0; this.paced = performance.now();
      await this.beat(async () => { for (const q of list) { await this.tile(q, gone); if (gone()) return; } }, gone); if (gone()) return; const file = await this.png(); if (gone()) return; this.file = file; this.took = performance.now() - this.began; this.path.free(); this.state = 'done'; this.draw(); this.word = null;
    } catch (x) { console.warn('render', x); if (gone()) return; this.error = x; this.path?.stop(); this.path = null; this.halt(); }
  }
  /** A clock of its own: the page's frames stop when another tab is in front, the render should not */
  async beat(f, gone) { const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 6)'], { type: 'text/javascript' })), c = (this.clock = new Worker(url)); this.next = () => new Promise((ok) => (c.onmessage = ok)); try { await Promise.race([f(), new Promise((_, no) => (c.onerror = () => no(new Error('clock'))))]); } finally { c.terminate(); URL.revokeObjectURL(url); if (!gone()) this.clock = null; } }
  async tile(q, gone) {
    const { path: p, app } = this, { e } = app, [w, h] = q.look ? this.whole : [this.W, this.H]; U.uPx.value = this.kept.px * (this.whole[1] / h); const P = q.look ? this.base : through(this.base, q, w, h); if (!q.look || w === this.W) this.sharpen(P); p.begin(q.w, q.h, P); let n = 0;
    for (;;) { for (;;) { await Promise.race([this.next(), new Promise((r) => setTimeout(r, 2000))]); if (gone()) return; if (e.lost) throw new Error('lost'); p.step(performance.now()); if (p.n !== n) break; } n = p.n; const end = n >= q.n; if (end || q.look || n % 4 === 0) this.lay(q, n, end); this.tell((this.past + n * q.w * q.h) / this.total); if (end) break; } this.past += q.n * q.w * q.h;
  }
  /** Paints the ground as sharp as this tile shows it */
  sharpen(P) {
    const { w, e } = this.app, m = P.elements, o = w.eye, hits = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => { const d = new THREE.Vector3((x + m[8]) / m[0], (y + m[9]) / m[5], -1).transformDirection(e.cam.matrixWorld), t = d.z < -1e-3 ? Math.min((o[2] - w.view.z) / -d.z, 6000) : 6000; return [o[0] + d.x * t, o[1] + d.y * t, t]; }); if (Math.min(...hits.map((h) => h[2])) < 6000) w.ground.lay(under(hits, U.uPx.value, w.ground.lv[0].rt.width, w.ground.whole), true);
  }
  /** Puts what a tile shows so far into the picture, and the picture on the screen */
  lay(q, n, end) {
    const { m, out, path: p } = this, r = this.app.e.r, u = m.lay.uniforms, T = out.col; if (q.look) { const x = m.eye.uniforms; x.uA.value = p.s1.texture; x.uD.value = p.depth; pass(r, m.eye, this.x); pass(r, m.spread, T); }
    const k = q.look ? Math.min(Math.max((n - 2) / 16, 0), 1) : 1; u.uA.value = p.s1.texture; u.uK.value = q.look && end ? 1 : k * k * (3 - 2 * k); u.uRamp.value.set(end && q.x > 0 ? LAP * 2 : 0, end && q.y > 0 ? LAP * 2 : 0);
    if (!q.look) { T.viewport.set(q.x, q.y, q.w, q.h); if (!end) { const a = q.x > 0 ? q.x + LAP * 2 : 0, b = q.y > 0 ? q.y + LAP * 2 : 0; T.scissorTest = true; T.scissor.set(a, b, q.X + q.W - a, q.Y + q.H - b); } } pass(r, m.lay, T); T.viewport.set(0, 0, T.width, T.height); T.scissor.set(0, 0, T.width, T.height); T.scissorTest = false; this.show();
  }
  show(target = null) { const { e } = this.app; this.out.run(e.cam, e.sky.exposure, false, target); if (!target) this.still.draw(this.out); else if (this.still.on) this.still.glaze(target, this.out); e.r.setRenderTarget(null); }
  tell(k) { if (!this.word) return; const s = ((performance.now() - this.paced) / 1000 / k) * (1 - k), p = Math.floor(k * 100); this.fill.style.transform = `scaleX(${k})`; this.fill.parentNode.setAttribute('aria-valuenow', String(p)); const text = `${p}%${k > 0.02 ? `, ${this.t.left(s)}` : ''}`; if (text !== this.said && performance.now() - (this.at || 0) > 900) { this.at = performance.now(); this.word.textContent = this.said = text; } }
  /** The finished picture as a file, with the map's own rights and the credit that its data ask for */
  async png() {
    const { W, H } = this, r = this.app.e.r, rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false }), a = new Uint8Array(W * H * 4); this.show(rt); r.readRenderTargetPixels(rt, 0, 0, W, H, a); rt.dispose(); const c = el('canvas', { width: W, height: H }), g = c.getContext('2d'), I = g.createImageData(W, H), row = W * 4; for (let y = 0; y < H; y++) I.data.set(a.subarray((H - 1 - y) * row, (H - y) * row), y * row); for (let i = 3; i < I.data.length; i += 4) I.data[i] = 255; g.putImageData(I, 0, 0); if (this.still.on) this.still.print(g, W);
    this.still.rights(g, W, H); const b = await new Promise((ok) => c.toBlob(ok, 'image/png')); if (!b) throw new Error('png'); return b;
  }
  save() { const d = new Date(this.app.s.time + 4 * 36e5).toISOString(), url = URL.createObjectURL(this.file), a = el('a', { href: url, download: `gldani-${d.slice(0, 10)}-${d.slice(11, 16).replace(':', '')}-${this.W}x${this.H}.png` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
}
