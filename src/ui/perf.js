// A readout of speed for whoever looks for it: `?perf` or `#perf` in the address, or the F2 key, shows a small box with
// pictures per second, the time a picture takes to prepare, how much is drawn, the size of the picture and the name of the graphics card.
// Switched off it costs one test of a flag per frame and changes nothing on the page.
import { QUALITY } from '../gfx/engine.js';
import { tier } from '../gfx/common.js';

/** Asked for in the address? Read once as the page loads, before the app rewrites the part after # */
const ASKED = typeof location !== 'undefined' && /[?&#]perf\b/.test(location.search + location.hash);

/** Value below which the share `p` of the numbers lies */
export const quantile = (a, p) => { if (!a.length) return 0; const s = Float64Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
/** What the box says. gaps: milliseconds between pictures that followed one another without a pause; raf: between the screen's own frames; js: milliseconds of script per picture; n: pictures in the last second */
export function report({ gaps, slow, raf, js, n, free, calls, tris, w, h, scale, level, lean, card }) {
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), fps = gaps.length ? 1000 / mean(gaps) : 0, low = slow.length ? 1000 / quantile(slow, 0.99) : 0, hz = raf.length ? 1000 / quantile(raf, 0.5) : 0;
  return [`${free ? `${fps.toFixed(0)} fps` : `${n} fps, drawn as needed`}${low ? `   slowest 1%: ${low.toFixed(0)}` : ''}${hz ? `   screen ${hz.toFixed(0)} Hz` : ''}`, `script ${mean(js).toFixed(1)} ms   worst ${Math.max(0, ...js).toFixed(1)} ms`, `${calls} draws   ${(tris / 1e6).toFixed(2)} M triangles`, `${w}x${h}${scale < 0.999 ? ` at ${Math.round(scale * 100)}%` : ''}   ${QUALITY[level]?.name ?? level}${lean ? ' (phone)' : ''}`, card].join('\n');
}

export class Perf {
  constructor(app) {
    this.app = app; this.on = false; this.el = null; addEventListener('keydown', (e) => { if (e.key === 'F2' && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); this.toggle(); } });
    if (ASKED) this.toggle(true);
  }
  toggle(on = !this.on) {
    this.on = on; if (!on) { this.el?.remove(); this.el = null; return; } const g = this.app.e.r.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); this.card = String((x && g.getParameter(x.UNMASKED_RENDERER_WEBGL)) || g.getParameter(g.RENDERER) || '').replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 96);
    const el = (this.el = document.createElement('pre')); el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;margin:0;padding:6px 9px;border-radius:7px;background:rgba(12,14,18,.72);color:#f2f4f7;font:11px/1.4 ui-monospace,Menlo,Consolas,monospace;pointer-events:none;white-space:pre'; document.body.append(el);
    this.gaps = []; this.slow = []; this.rafs = []; this.js = []; this.times = []; this.last = this.lastRaf = this.shown = 0; this.was = false;
  }
  /** Every frame of the screen, drawn or not */
  raf(t) { if (this.lastRaf) { this.rafs.push(t - this.lastRaf); if (this.rafs.length > 120) this.rafs.shift(); } this.lastRaf = t; this.was = this.drew; this.drew = false; }
  /** A picture was drawn at screen time `t`; its script took `ms` */
  drawn(t, ms) {
    const { e } = this.app; this.drew = true; this.js.push(ms); if (this.js.length > 120) this.js.shift(); this.times.push(t); while (this.times[0] < t - 1000) this.times.shift();
    if (this.was && this.last) { const d = t - this.last; this.gaps.push(d); this.slow.push(d); if (this.gaps.length > 60) this.gaps.shift(); if (this.slow.length > 900) this.slow.shift(); this.run = (this.run || 0) + 1; } else this.run = 0; this.last = t;
    if (t - this.shown < 250) return; this.shown = t; const c = e.r.domElement; this.el.textContent = report({ gaps: this.gaps.slice(-Math.max(8, Math.min(this.run, 60))), slow: this.slow, raf: this.rafs, js: this.js, n: this.times.length, free: this.run >= 8, calls: e.r.info.render.calls, tris: e.r.info.render.triangles, w: c.width, h: c.height, scale: e.scale, level: e.level, lean: tier.lean, card: this.card });
  }
}
