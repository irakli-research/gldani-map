// A true section through the model: ground profile and every building the line cuts, drawn to scale.
import { css, hex, mixc } from './util.js'; import { PALETTE } from './engine.js';
export const SPAN = { along: [-1760, 2130, -1000, 1290], across: [-1000, 1290, -1760, 2130] }; // [from, to, min position, max position]
export function cut(d, grid, dir, pos) {
  const [a, b] = SPAN[dir], pts = [], run = []; let cur = null, top = null;
  for (let t = a; t <= b; t += 2) { const x = dir === 'along' ? pos : t, y = dir === 'along' ? t : pos; if (!d.inside(x, y)) { cur = null; continue; } pts.push([t, d.ground(x, y)]); const q = grid.at(x, y); if (q && q.kind !== 11) { if (cur?.b === q) cur.to = t + 2; else run.push((cur = { b: q, from: t, to: t + 2 })); if (!top || q.h > top.h) top = q; } else cur = null; }
  return { pts, run, top, a: pts[0]?.[0] ?? a, z: pts.at(-1)?.[0] ?? b, dir, pos };
}
export function drawCut(canvas, s, L, datum, lang, max = 6) {
  const W = canvas.clientWidth, H = canvas.clientHeight, k = Math.min(devicePixelRatio || 1, 2), g = canvas.getContext('2d'); canvas.width = W * k; canvas.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); if (!s.pts.length) return null;
  const px = (W - 56) / (s.z - s.a), zs = s.pts.map((p) => p[1]), lo = Math.min(...zs), hi = Math.max(...zs, ...s.run.map((r) => r.b.top)), kz = Math.min(px * max, (H - 46) / (hi - lo)), X = (t) => 28 + (t - s.a) * px, Y = (z) => H - 26 - (z - lo) * kz, ink = css(L.ink), n = L.night;
  g.font = '400 11px "Noto Sans Georgian"'; g.textBaseline = 'middle'; g.strokeStyle = css(L.ink, 0.16); g.fillStyle = css(L.ink, 0.65); g.lineWidth = 1; for (let z = Math.ceil((lo + datum) / 20) * 20; z < hi + datum; z += 20) { const y = Math.round(Y(z - datum)) + 0.5; g.beginPath(); g.moveTo(28, y); g.lineTo(W - 28, y); g.stroke(); g.fillText(z, 2, y); }
  for (const r of s.run) { const b = r.b, x = X(r.from), w = Math.max(X(r.to) - x, 1), y = Y(b.zt), y0 = Y(d3(s, r)), c = b.md ? hex(PALETTE[b.md]) : [0.86, 0.85, 0.82]; g.fillStyle = css(n > 0.5 ? mixc(c, L.paper, 0.6) : mixc(c, [1, 1, 1], 0.25)); g.fillRect(x, y, w, y0 - y); const fh = (y0 - y) / Math.max(b.floors, 1); if (fh > 2.6 && w > 3) { g.strokeStyle = css(L.ink, 0.35); g.lineWidth = 0.6; g.beginPath(); for (let i = 1; i < b.floors; i++) { g.moveTo(x, y + fh * i); g.lineTo(x + w, y + fh * i); } g.stroke(); } g.strokeStyle = ink; g.lineWidth = 1; g.strokeRect(x, y, w, y0 - y); }
  g.beginPath(); s.pts.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.strokeStyle = ink; g.lineWidth = 2; g.stroke(); g.lineTo(X(s.z), H - 8); g.lineTo(X(s.a), H - 8); g.closePath(); g.save(); g.clip(); g.strokeStyle = css(L.ink, 0.42); g.lineWidth = 0.8; g.beginPath(); for (let x = -H; x < W + H; x += 7) { g.moveTo(x, H); g.lineTo(x + H, 0); } g.stroke(); g.restore();
  g.fillStyle = css(n > 0.5 ? [1, 0.42, 0.37] : [0.81, 0.13, 0.15]); g.font = '650 13px "Noto Sans Georgian"'; g.textAlign = 'left'; g.fillText('A', 6, 12); g.textAlign = 'right'; g.fillText('A′', W - 6, 12); void lang; return { X, k: kz / px, inv: (x) => s.a + (x - 28) / px };
}
const d3 = (s, r) => { const p = s.pts.find((q) => q[0] >= r.from); return p ? p[1] : 0; };
