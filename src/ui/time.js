// The time strip: a day of Gldani's sky from midnight to midnight. Drag along it and the sun, lamps and weather follow.
import { el, clamp, hex, mixc, css, smooth } from '../util.js';
import { icon, btn, num } from './bits.js';
import { sunAt, sunTimes } from '../sky.js';
import { wxText } from '../i18n.js';
import { svg } from './icons.js';
import { NAMES, nameOf } from '../world/season.js';

export const SIGN = { spring: 'bloom', summer: 'sun', autumn: 'leaf', winter: 'snow' };

const HOUR = 36e5, DAY = 864e5, start = (ms) => Math.floor((ms + 4 * HOUR) / DAY) * DAY - 4 * HOUR, C = { night: hex('#16233d'), dusk: hex('#4c4f7d'), glow: hex('#dd8f5e'), low: hex('#a9c3d6'), day: hex('#6ea6d3'), grey: hex('#a3aeb5') };
const sky = (alt, cloud = 0.2) => { let c = alt < -9 ? C.night : alt < -3 ? mixc(C.night, C.dusk, (alt + 9) / 6) : alt < 1 ? mixc(C.dusk, C.glow, (alt + 3) / 4) : alt < 8 ? mixc(C.glow, C.low, (alt - 1) / 7) : mixc(C.low, C.day, clamp((alt - 8) / 22)); return mixc(c, alt < -3 ? mixc(C.night, C.grey, 0.18) : C.grey, clamp(cloud - 0.35) * 1.1 * (alt < 8 ? 0.6 : 1)); };

export class TimeBar {
  constructor(app) {
    this.app = app; const { t } = app; this.c = el('canvas', { class: 'day', tabindex: '0', role: 'slider', 'aria-label': t.time.date, 'aria-valuemin': '0', 'aria-valuemax': '1440' }); this.date = el('input', { type: 'date', class: 'pick', 'aria-label': t.time.date, onchange: (e) => { const v = e.target.value; if (v) this.go(Date.parse(`${v}T00:00:00+04:00`) + this.off()); } });
    this.label = el('button', { type: 'button', class: 'date', onclick: () => { try { this.date.showPicker(); } catch { this.date.focus(); } } }); this.nowB = btn(t.time.now, () => app.setTime(Date.now(), true), { class: 'btn now' }); this.play = el('button', { type: 'button', class: 'tb', onclick: () => { app.s.playing = !app.s.playing; app.s.live = false; app.syncFleet(); this.draw(); } });
    this.el = el('section', { class: 'time', 'aria-label': t.time.date }, el('div', { class: 'td' }, btn(t.time.prev, () => this.go(app.s.time - DAY), { icon: 'back', class: 'tb', size: 16 }), el('div', { class: 'dw' }, this.label, this.date), btn(t.time.next, () => this.go(app.s.time + DAY), { icon: 'back', class: 'tb next', size: 16 })), this.year = el('div', { class: 'yr', role: 'group', 'aria-label': t.time.season }, NAMES.map((k) => btn(t.time.seasons[k], () => app.pickSeason(k), { icon: SIGN[k], class: 'ys', size: 15 }))), this.c, el('div', { class: 'te' }, this.play, this.nowB));
    const at = (e) => { const r = this.c.getBoundingClientRect(); return start(app.s.time) + clamp((e.clientX - r.left - 2) / (r.width - 4), 0, 0.99931) * DAY; }; this.c.addEventListener('pointerdown', (e) => { this.c.setPointerCapture(e.pointerId); this.drag = true; app.s.playing = false; this.queue(at(e)); }); this.c.addEventListener('pointermove', (e) => this.drag && this.queue(at(e))); for (const n of ['pointerup', 'pointercancel']) this.c.addEventListener(n, () => { this.drag = false; app.ui.timeDone(); });
    this.c.addEventListener('keydown', (e) => { const k = { ArrowLeft: -15, ArrowRight: 15, PageUp: 60, PageDown: -60 }[e.key]; if (k) { e.preventDefault(); this.go(app.s.time + k * 6e4); } }); this.watch();
  }
  /** The strip keeps its letters in shape while the panels beside it move */
  watch() { new ResizeObserver(() => { const w = this.c.clientWidth; if (w && Math.abs(w - (this.w0 || 0)) > 1) { this.w0 = w; this.draw(); } }).observe(this.c); }
  off() { return this.app.s.time - start(this.app.s.time); }
  go(ms) { this.app.s.playing = false; this.app.setTime(ms, Math.abs(ms - Date.now()) < 6e4); this.app.ui.timeDone(); }
  /** At most one sky update a frame while dragging */
  queue(ms) { this.next = ms; if (this.q) return; this.q = requestAnimationFrame(() => { this.q = 0; this.app.setTime(this.next, false); }); }
  /** What is written beside the strip and on its buttons */
  tell(w) {
    const { app } = this, { s, t } = app; this.label.replaceChildren(el('b', {}, w.date), el('small', {}, w.day)); const sn = nameOf(new Date(s.time + 4 * HOUR)); if (this.sn !== sn) { this.sn = sn; [...this.year.children].forEach((b, i) => b.setAttribute('aria-pressed', String(NAMES[i] === sn))); } const iso = new Date(s.time + 4 * HOUR).toISOString().slice(0, 10); if (this.date.value !== iso) this.date.value = iso; this.nowB.classList.toggle('on', s.live); this.nowB.setAttribute('aria-pressed', String(s.live)); const pi = s.playing ? 'pause' : 'play'; if (this.pi !== pi) { this.pi = pi; this.play.innerHTML = svg(pi, 18); this.play.setAttribute('aria-label', s.playing ? t.time.pause : t.time.play); this.play.title = s.playing ? t.time.pause : t.time.play; } this.c.setAttribute('aria-valuenow', String(Math.round(this.off() / 6e4))); this.c.setAttribute('aria-valuetext', w.time);
  }
  /** The moment that is written out. While the day plays it goes by five minutes: a clock that counts every picture cannot be read */
  get said() { const { s } = this.app; return s.playing ? Math.floor(s.time / 3e5) * 3e5 : s.time; }
  draw() {
    const { app, c } = this, { s, t, wx } = app, W = c.clientWidth, H = c.clientHeight, w = app.when(this.said), words = `${w.date}|${w.day}|${w.time}|${s.live}|${s.playing}|${s.lang}`; if (words !== this.words) { this.words = words; this.tell(w); }
    if (!W) return; const k = Math.min(devicePixelRatio || 1, 2), g = c.getContext('2d'), d0 = start(s.time), key = `${d0}|${W}|${H}|${wx.t}|${s.wx}|${app.s.lang}|${k}`; if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); this.key = ''; }
    const X = (ms) => 2 + ((ms - d0) / DAY) * (W - 4), top = 4, bot = H - 4;
    if (this.key !== key) { // the ribbon itself changes only with the day
      this.key = key; const o = (this.bg ??= document.createElement('canvas')); o.width = c.width; o.height = c.height; const b = o.getContext('2d'); b.setTransform(k, 0, 0, k, 0, 0); b.clearRect(0, 0, W, H); const gr = b.createLinearGradient(2, 0, W - 2, 0); for (let i = 0; i <= 96; i++) { const ms = d0 + (i / 96) * DAY, x = wx.at(ms); gr.addColorStop(i / 96, css(sky(sunAt(new Date(ms)).alt, x ? x.cloud / 100 : 0.2))); } b.save(); b.beginPath(); b.roundRect(2, top, W - 4, bot - top, 13); b.fillStyle = gr; b.fill(); b.clip();
      const S = sunTimes(new Date(d0 + 12 * HOUR)); b.strokeStyle = 'rgb(255 255 255 / .55)'; b.lineWidth = 1.3; b.beginPath(); for (let i = 0; i <= 120; i++) { const ms = d0 + (i / 120) * DAY, a = sunAt(new Date(ms)).alt, y = bot - 7 - Math.max(a, -14) * 0.36 * ((bot - top) / 44); i ? b.lineTo(X(ms), y) : b.moveTo(X(ms), y); } b.stroke(); void S;
      for (let h = 0; h < 24; h++) { const x = wx.at(d0 + h * HOUR + HOUR / 2); if (x?.precip > 0.05) { const q = clamp(x.precip / 4) ** 0.6 * (bot - top - 16) + 2; b.fillStyle = x.snow > 0.05 ? 'rgb(255 255 255 / .8)' : 'rgb(214 236 255 / .72)'; b.fillRect(X(d0 + h * HOUR) + 1.5, bot - q, (W - 4) / 24 - 3, q); } } b.restore();
      b.font = '600 11px "Google Sans"'; b.textAlign = 'center'; b.textBaseline = 'middle'; const st = W < 420 ? 6 : 3; for (let h = st; h < 24; h += st) { const ms = d0 + h * HOUR, x = wx.at(ms), a = `${String(h).padStart(2, '0')}`; b.fillStyle = 'rgb(255 255 255 / .95)'; b.shadowColor = 'rgb(10 20 30 / .55)'; b.shadowBlur = 3; b.fillText(x ? `${Math.round(x.temp)}°` : a, X(ms), top + 10); b.font = '500 9.5px "Google Sans"'; if (x) { b.fillStyle = 'rgb(255 255 255 / .75)'; b.fillText(a, X(ms), bot - 7); } b.font = '600 11px "Google Sans"'; b.shadowBlur = 0; }
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(this.bg, 0, 0); g.setTransform(k, 0, 0, k, 0, 0); const now = Date.now(); if (now > d0 && now < d0 + DAY) { g.fillStyle = 'rgb(255 255 255 / .9)'; g.fillRect(X(now) - 0.75, top, 1.5, bot - top); }
    const x = X(s.time), p = clamp(x, 27, W - 27); const night = app.dark, ink = night ? '#f6f6f2' : '#16191c'; g.fillStyle = ink; g.beginPath(); g.roundRect(x - 1, top - 4, 2, bot - top + 8, 1); g.fill(); g.font = '600 12.5px "Google Sans"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.beginPath(); g.roundRect(p - 25, (top + bot) / 2 - 12, 50, 24, 12); g.fill(); g.fillStyle = night ? '#14171a' : '#fff'; g.fillText(w.time, p, (top + bot) / 2 + 0.5); void smooth; void icon; void num; void wxText;
  }
}
