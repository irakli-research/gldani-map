// Roofs of the private houses and other small buildings. Colour and form of some 3,600 of them were read from a satellite picture (`pipeline/roofs.txt`),
// the others go by rule. A house whose outline has more than four corners is taken apart into rectangles that may overlap, each with a roof of the same
// pitch: where two of them meet, their planes cut each other in a valley, as on a real roof.

/** Forms as the data number them (0 by rule or flat, 3 church, 4 a model of its own) */
export const FORM = { along: 1, hip: 2, across: 5, plane: 6 };
const near = (v) => { const s = v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]), out = [], at = []; for (const [x, i] of s) { if (!out.length || x - out[out.length - 1][0] > 0.7) out.push([x, 1]); else { const o = out[out.length - 1]; o[0] = (o[0] * o[1] + x) / (o[1] + 1); o[1]++; } at[i] = out.length - 1; } return [out.map((o) => o[0]), at]; };

/** Rectangles that cover a right-angled outline, the largest first: [[a0, d0, a1, d1]] along ax and across it, or null when it is no such outline */
export function boxes(R, ax) {
  const c = Math.cos(ax), s = Math.sin(ax), A = R.map(([x, y]) => x * c + y * s), D = R.map(([x, y]) => y * c - x * s), n = R.length; let off = 0, all = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = Math.abs(A[j] - A[i]), d = Math.abs(D[j] - D[i]), l = Math.hypot(a, d); all += l; if (Math.min(a, d) > 0.17 * l && Math.min(a, d) > 0.5) off += l; }
  if (off > 0.12 * all) return null;
  const [U, ui] = near(A), [V, vi] = near(D), nu = U.length - 1, nv = V.length - 1; if (nu < 1 || nv < 1 || nu * nv > 400) return null;
  const inside = (x, y) => { let q = false; for (let i = 0, j = n - 1; i < n; j = i++) { const y0 = V[vi[i]], y1 = V[vi[j]], x0 = U[ui[i]], x1 = U[ui[j]]; if (y0 > y !== y1 > y && x < ((x1 - x0) * (y - y0)) / (y1 - y0) + x0) q = !q; } return q; };
  const full = Array.from({ length: nu }, (_, i) => Array.from({ length: nv }, (_, j) => inside((U[i] + U[i + 1]) / 2, (V[j] + V[j + 1]) / 2))), size = (i, j) => (U[i + 1] - U[i]) * (V[j + 1] - V[j]), found = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { let top = nv; for (let k = i; k < nu && full[k][j]; k++) { let t = j; while (t < top && full[k][t]) t++; top = t; found.push([i, j, k + 1, top]); } } // the tallest one for every width
  const open = full.map((q) => q.slice()), area = (q) => (U[q[2]] - U[q[0]]) * (V[q[3]] - V[q[1]]), out = []; found.sort((a, b) => area(b) - area(a));
  for (const q of found) { let gain = 0; for (let i = q[0]; i < q[2]; i++) for (let j = q[1]; j < q[3]; j++) if (open[i][j]) gain += size(i, j); if (gain < 0.4) continue; for (let i = q[0]; i < q[2]; i++) for (let j = q[1]; j < q[3]; j++) open[i][j] = false; out.push([U[q[0]], V[q[1]], U[q[2]], V[q[3]]]); }
  return out;
}

/** The parts of a pitched roof: [{ ring, rise, hip: [first end, last end] }]; the ridge runs from the middle of side 3-0 of the ring to the middle of side 1-2. null: no such roof for this outline */
export function tents(R, { ax, form, s, rise }) {
  const wide = (w) => rise || Math.min(3.4, Math.max(0.8, w * (0.2 + 0.12 * s) * (form === FORM.across ? 0.8 : 1))), L = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), turn = (q) => [q[1], q[2], q[3], q[0]];
  if (R.length === 4) { const long = L(R[0], R[1]) + L(R[2], R[3]) >= L(R[1], R[2]) + L(R[3], R[0]), q = long === (form !== FORM.across) ? R : turn(R); return [{ ring: q, rise: wide((L(q[1], q[2]) + L(q[3], q[0])) / 2), hip: [form === FORM.hip, form === FORM.hip] }]; }
  const B = boxes(R, ax); if (!B?.length) return null; const c = Math.cos(ax), t = Math.sin(ax), [m] = B, w0 = Math.min(m[2] - m[0], m[3] - m[1]), span = form === FORM.across ? Math.max(m[2] - m[0], m[3] - m[1]) : w0, pitch = wide(span) / span;
  return B.map((b, i) => { const [a0, d0, a1, d1] = b, flat = [[a0, d0], [a1, d0], [a1, d1], [a0, d1]], long = a1 - a0 >= d1 - d0, along = i || form !== FORM.across ? long : !long, q = along ? flat : turn(flat), w = along ? d1 - d0 : a1 - a0, at = along ? [0, 2] : [1, 3], ends = [0, 1].map((e) => form === FORM.hip || (i > 0 && Math.abs(b[at[e]] - m[at[e]]) < 0.1)); // a side roof that reaches the far wall of the house ends in a slope there, which lies in the plane of the main roof
    return { ring: q.map(([a, d]) => [a * c - d * t, a * t + d * c]), rise: Math.max(0.3, pitch * w), hip: ends }; });
}
