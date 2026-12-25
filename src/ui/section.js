// A true section through the model: ground profile and every building the line cuts, drawn to scale.
export const SPAN = { along: [-1760, 2130, -1000, 1290], across: [-1000, 1290, -1760, 2130] }; // [from, to, min position, max position]
export function cut(d, grid, dir, pos) {
  const [a, b] = SPAN[dir], pts = [], run = []; let cur = null, top = null;
  for (let t = a; t <= b; t += 2) { const x = dir === 'along' ? pos : t, y = dir === 'along' ? t : pos; if (!d.inside(x, y)) { cur = null; continue; } pts.push([t, d.ground(x, y)]); const q = grid.at(x, y); if (q && q.kind !== 11) { if (cur?.b === q) cur.to = t + 2; else run.push((cur = { b: q, from: t, to: t + 2 })); if (!top || q.h > top.h) top = q; } else cur = null; }
  return { pts, run, top, a: pts[0]?.[0] ?? a, z: pts.at(-1)?.[0] ?? b, dir, pos };
}
export function drawCut(canvas, s, { night, color }, datum, max = 7) {
  const W = canvas.clientWidth, H = canvas.clientHeight, k = Math.min(devicePixelRatio || 1, 2), g = canvas.getContext('2d'); canvas.width = W * k; canvas.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); if (!s.pts.length) return null; const ink = night ? '#dfe6e8' : '#20292e', soft = night ? 'rgb(223 230 232 / .16)' : 'rgb(32 41 46 / .14)';
  const px = (W - 34) / (s.z - s.a), zs = s.pts.map((p) => p[1]), lo = Math.min(...zs), hi = Math.max(...zs, ...s.run.map((r) => r.b.top)), kz = Math.min(px * max, (H - 30) / (hi - lo)), X = (t) => 28 + (t - s.a) * px, Y = (z) => H - 14 - (z - lo) * kz;
  g.font = '500 10.5px "Noto Sans Georgian"'; g.textBaseline = 'middle'; g.lineWidth = 1; for (let z = Math.ceil((lo + datum) / 20) * 20; z < hi + datum; z += 20) { const y = Math.round(Y(z - datum)) + 0.5; g.strokeStyle = soft; g.beginPath(); g.moveTo(28, y); g.lineTo(W - 4, y); g.stroke(); g.fillStyle = ink; g.globalAlpha = 0.6; g.fillText(z, 2, y); g.globalAlpha = 1; }
  for (const r of s.run) { const b = r.b, x = X(r.from), w = Math.max(X(r.to) - x, 1.2), y = Y(b.zt), p = s.pts.find((q) => q[0] >= r.from), y0 = Y(p ? p[1] : 0) + 1; g.fillStyle = color?.(b) || (b.kind === 1 ? (night ? '#6f8fb5' : '#4b78ad') : night ? '#6b767c' : '#a9b1b4'); g.fillRect(x, y, w, y0 - y); }
  g.beginPath(); s.pts.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.strokeStyle = ink; g.lineWidth = 1.6; g.stroke(); g.lineTo(X(s.z), H); g.lineTo(X(s.a), H); g.closePath(); g.fillStyle = soft; g.fill(); return { X, k: kz / px };
}
