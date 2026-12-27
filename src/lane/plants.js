// Fruit trees, hedges and canes with every twig in place. Along the twigs sit small cards that are buds in winter, blossom in March, leaves in summer.
import { hash } from '../util.js';
import { finish } from '../porches/ahead.js';

const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Growing arrays of a mesh. aux: 0 bark or 1 card, chance or tone, corner or a quarter of its thickness in mm, form */
export class Grove {
  constructor() { this.p = []; this.n = []; this.a = []; this.i = []; this.v = 0; }
  put(p, n, a) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.a.push(...a); return this.v++; }
  /** A tapering round shoot through points; sunk: it begins inside another one and must not show an open end */
  limb(P, r0, r1, sides, tone, sunk = false) { let last = null; const n = P.length - 1, d0 = unit([0, 1, 2].map((k) => P[n][k] - P[0][k])), t = Math.abs(d0[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]; P.forEach((p, i) => { const q = P[Math.max(i - 1, 0)], e = P[Math.min(i + 1, n)], d = unit([0, 1, 2].map((k) => e[k] - q[k])), u = unit(cross(d, t)), w = cross(d, u), r = (r0 + (r1 - r0) * (i / n)) * (sunk && !i ? 0.3 : 1), row = []; for (let j = 0; j < sides; j++) { const f = (j / sides) * 6.28319, m = [0, 1, 2].map((k) => u[k] * Math.cos(f) + w[k] * Math.sin(f)); row.push(this.put([0, 1, 2].map((k) => p[k] + m[k] * r), m, [0, tone, Math.min(r * 4000, 255), 0])); } if (last) for (let j = 0; j < sides; j++) { const k = (j + 1) % sides; this.i.push(last[j], row[k], row[j], last[j], last[k], row[k]); } last = row; }); }
  card(p, n, rnd, form) { const o = this.v; for (let c = 0; c < 4; c++) this.put(p, n, [255, rnd * 255, c, form]); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
}
/** What grows on what. C: middle of the crown, F: what the cards are, k: share of them that weak machines keep */
function tools(g, seed, C, F, k) {
  let q = seed * 7919; const r = (a = 0, b = 1) => a + hash(++q) * (b - a);
  /** A shoot that starts in a direction, bends towards `up`, wanders a little */
  const shoot = (p, d, L, n, up, wild) => { const P = [p]; let v = unit(d); for (let i = 0; i < n; i++) { v = unit([v[0] + r(-wild, wild), v[1] + r(-wild, wild), v[2] + r(-wild, wild) + up]); const e = P.at(-1); P.push(e.map((c, j) => c + (v[j] * L) / n)); } return P; };
  const side = (P, i, open) => { const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, P.length - 1)], d = unit([0, 1, 2].map((e) => b[e] - a[e])), f = r(0, 6.283), t = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], u = unit(cross(d, t)), w = cross(d, u); return [0, 1, 2].map((e) => d[e] * (1 - open) + (u[e] * Math.cos(f) + w[e] * Math.sin(f)) * open); };
  const cards = (P, step, from = 0) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(...[0, 1, 2].map((e) => b[e] - a[e])); for (let s = r(0, step); s < L; s += step / k) { const t = s / L; if ((i - 1 + t) / (P.length - 1) < from) continue; const o = [r(-1, 1), r(-1, 1), r(-1, 1)].map((v) => v * 0.022), c = [0, 1, 2].map((e) => a[e] + (b[e] - a[e]) * t + o[e]), out = unit([c[0] - C[0], c[1] - C[1], (c[2] - C[2]) * 0.6 + 0.35]); g.card(c, unit([out[0] + r(-0.7, 0.7), out[1] + r(-0.7, 0.7), out[2] + r(-0.6, 0.6)]), r(), F); } } };
  return { r, shoot, side, cards };
}
/** One plant at the origin of `at`. far: limbs and first shoots only, their cards set along them */
export function plant(g, at, H, form, seed, k = 1, far = false) { finish(plantSteps(g, at, H, form, seed, k, far)); }
/** The same in pieces: a job that can be put down after every shoot (see porches/ahead.js) */
export function* plantSteps(g, at, H, form, seed, k = 1, far = false) {
  const { r, shoot, side, cards } = tools(g, seed, [at[0], at[1], at[2] + H * 0.55], { tree: 0, wide: 0, bush: 0, pollard: 0, hedge: 1, cane: 2, bare: 2, ever: 4, spruce: 6 }[form], k);
  if (form === 'tree' || form === 'wide') {
    const wide = form === 'wide', th = H * r(0.13, 0.2), lean = [r(-0.12, 0.12), r(-0.12, 0.12), 1], T = shoot([at[0], at[1], at[2] - 0.2], lean, th + 0.2, 4, 0.02, 0.05), R = H * 0.0155; g.limb(T, R * 1.25, R, 8, 90); const n = wide ? 5 : 4, a0 = r(0, 6.28);
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283 + r(-0.35, 0.35), e = wide ? r(0.45, 0.85) : r(0.8, 1.15), L = (H - th) * (wide ? r(0.85, 1.05) : r(0.82, 1.0)), B = shoot(T.at(-1), [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)], L, 9, wide ? 0.06 : 0.05, 0.12); g.limb(B, R * r(0.55, 0.75), R * 0.13, 6, 100);
      for (let j = 2; j < 10; j++) for (let m = 0; m < (j > 7 ? 1 : 2); m++) { if (r() < 0.12) continue; const l = L * r(0.24, 0.46) * (1.15 - j * 0.06), S = shoot(B[j], side(B, j, r(0.5, 0.8)), l, 6, 0.09, 0.13); g.limb(far ? S.filter((_, i) => i % 3 === 0) : S, R * 0.2 * (1.2 - j * 0.07), R * 0.055, far ? 3 : 4, 120); cards(S, far ? 0.05 : 0.075, far ? 0.15 : 0.35); if (far) { yield; continue; }
        for (let f = 1; f < 7; f++) { if (r() > 0.25 + 0.8 * k) continue; const l2 = r(0.18, 0.5) * (H / 5), Q = shoot(S[f], side(S, f, r(0.45, 0.75)), l2, 4, 0.1, 0.12); g.limb(Q, R * 0.06, R * 0.028, 3, 140); cards(Q, 0.055); if (r() < 0.6) { const Z = shoot(Q[2], side(Q, 2, 0.6), l2 * 0.55, 3, 0.08, 0.12); g.limb(Z, R * 0.036, R * 0.022, 3, 150); cards(Z, 0.055); } } yield; } }
  } else if (form === 'cane') { const n = Math.round((far ? 12 : 26) * (0.6 + 0.4 * k)); for (let i = 0; i < n; i++) { const a = r(0, 6.283), d = r(0, 0.55), e = r(0.7, 1.45), L = H * r(0.7, 1.5), S = shoot([at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d, at[2] - 0.05], [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)], L, 7, -0.075, 0.11); g.limb(S, r(0.0035, 0.0065), 0.0016, 3, r(150, 230)); cards(S, 0.16, 0.25); if (!far && r() < 0.7) for (const f of [2, 4]) { const Q = shoot(S[f], side(S, f, 0.6), L * 0.32, 4, -0.03, 0.14); g.limb(Q, 0.0026, 0.0013, 3, r(150, 230)); cards(Q, 0.13); } yield; } }
  else if (form === 'pollard') { // cut back to a stump year after year, with a fist of thin shoots
    const h = H * 0.52, T = shoot([at[0], at[1], at[2] - 0.2], [0.05, -0.04, 1], h + 0.2, 5, 0.02, 0.09), e = T.at(-1); g.limb(T, H * 0.07, H * 0.055, 9, 80); g.limb([[e[0], e[1], e[2] - 0.16], [e[0], e[1], e[2] - 0.02], [e[0] + 0.01, e[1], e[2] + 0.07]], H * 0.062, H * 0.03, 9, 80);
    for (let i = 0; i < (far ? 9 : 24); i++) { const a = r(0, 6.283), z = r(0.35, 1.45), p = [e[0] + Math.cos(a) * 0.07, e[1] + Math.sin(a) * 0.07, e[2] - r(0, 0.35)], S = shoot(p, [Math.cos(a) * Math.cos(z), Math.sin(a) * Math.cos(z), Math.sin(z)], H * r(0.2, 0.62), 6, 0.07, 0.17); g.limb(S, 0.008, 0.002, 4, 110); cards(S, 0.09, 0.3); yield; }
  } else if (form === 'spruce') { // whorls of boughs that hang and lift at their tips, needles in flat sprays
    const T = [[at[0], at[1], at[2] - 0.2], [at[0], at[1], at[2] + H * 0.5], [at[0], at[1], at[2] + H]]; g.limb(T, H * 0.012, 0.012, 8, 85); const n = Math.round(H * (far ? 3.2 : 5));
    for (let i = 0; i < n; i++) { const q = 0.09 + (0.9 * (i + r(-0.3, 0.3))) / n, L = (0.05 + 0.23 * (1 - q) ** 0.8) * H * r(0.85, 1.12), z = at[2] + q * H, a0 = r(0, 6.283), m = q > 0.85 ? 5 : 8; for (let j = 0; j < m; j++) { const a = a0 + (j / m) * 6.283 + r(-0.25, 0.25), c = Math.cos(a), s = Math.sin(a), l = L * r(0.72, 1.08), up = 0.35 * q - 0.12, B = Array.from({ length: 6 }, (_, e) => { const t = e / 5; return [at[0] + c * l * t, at[1] + s * l * t, z + l * (up * t - 0.42 * t * (1 - 0.75 * t))]; }); g.limb(B, 0.004 + 0.007 * (1 - q), 0.002, far ? 3 : 4, 110);
      for (let d = r(0.02, 0.1); d < l; d += (far ? 0.13 : 0.06) / Math.sqrt(k)) { const t = d / l, e = Math.min(Math.floor(t * 5), 4), f = t * 5 - e, p = [0, 1, 2].map((o) => B[e][o] + (B[e + 1][o] - B[e][o]) * f), w = 0.24 * l * Math.sin(Math.PI * Math.min(t * 0.85 + 0.12, 1)), o = r(-1, 1) * w; g.card([p[0] - s * o, p[1] + c * o, p[2] - Math.abs(o) * 0.25 + r(-0.03, 0.03)], unit([c * 0.35 + r(-0.45, 0.45), s * 0.35 + r(-0.45, 0.45), 1]), r(), 6); } yield; } }
    for (let i = 0; i < 6; i++) g.card([at[0] + r(-0.03, 0.03), at[1] + r(-0.03, 0.03), at[2] + H * (0.95 + 0.012 * i)], unit([r(-1, 1), r(-1, 1), 0.4]), r(), 6);
  }
  else { const n = form === 'hedge' ? 15 : 17, wide = H * (form === 'hedge' ? 0.2 : 0.15); for (let i = 0; i < n; i++) { const a = r(0, 6.283), d = Math.sqrt(r()) * wide, e = r(1.02, 1.5), L = H * r(0.62, 1.05), S = shoot([at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d, at[2] - 0.08], [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)], L, 8, 0.02, 0.075); g.limb(far ? S.filter((_, i) => i % 4 === 0) : S, H * r(0.003, 0.0052), 0.0022, far ? 3 : 4, r(90, 160)); cards(S, far ? 0.035 : 0.075, 0.3); if (far) { yield; continue; }
    for (let f = 2; f < 9; f++) for (let m = 0; m < 2; m++) { if (r() > 0.15 + 0.77 * k) continue; const Q = shoot(S[f], side(S, f, r(0.35, 0.65)), r(0.25, 0.62) * (H / 3.2), 4, 0.1, 0.1); g.limb(Q, 0.0036, 0.0016, 3, r(110, 170)); cards(Q, form === 'hedge' ? 0.085 : form === 'ever' ? 0.03 : 0.05); } yield; } }
}

/** A smooth line through points, n pieces between two of them */
const curve = (P, n) => { const O = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, P.length - 1)]; for (let j = 0; j < n; j++) { const t = j / n; O.push(b.map((_, e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } } O.push(P.at(-1)); return O; };
/** A tree whose limbs are given: { P: points, r: [first, last radius], from: where along it twigs begin, n: side shoots, l: their length }. far: only what can be seen from a distance */
export function grown(g, limbs, C, seed, k = 1, far = false) {
  const { r, shoot, side, cards } = tools(g, seed, C, 0, k);
  for (const { P, r: [r0, r1], from = 0.35, n = 9, l = 0.9 } of limbs) {
    const Q = curve(P, 4), m = Q.length - 1; for (let i = 1; i < m; i++) Q[i] = Q[i].map((v) => v + r(-0.2, 0.2) * r0); g.limb(far ? Q.filter((_, i) => i % 3 === 0 || i === m) : Q, r0, r1, far ? 5 : r0 > 0.05 ? 12 : r0 > 0.02 ? 7 : 5, r0 > 0.03 ? 90 : 112, true); cards(Q.slice(-4), 0.07);
    for (let j = 0; j < n; j++) { const i = Math.min(Math.round((from + ((j + r(0.1, 0.9)) / n) * (1 - from)) * m), m), L = l * r(0.6, 1.5) * (1.1 - (0.5 * i) / m), S = shoot(Q[i], side(Q, i, r(0.55, 0.9)), L, 9, 0.05, 0.24); g.limb(far ? S.filter((_, i) => i % 3 === 0) : S, Math.min(r0 * 0.4, 0.010) * (far ? 1.5 : 1), 0.0026, far ? 3 : 4, 122); cards(S, far ? 0.05 : 0.075, far ? 1 : 0.4); if (far) continue;
      for (let f = 1; f < 10; f++) { if (r() < (k < 0.6 ? 0.55 : 0.12)) continue; const q = shoot(S[f], side(S, f, r(0.45, 0.85)), r(0.16, 0.62) * Math.min(l, 1), 5, 0.05, 0.22); g.limb(q, 0.0036, 0.0016, 3, 140); cards(q, 0.05); if (r() < 0.5) { const z = shoot(q[2], side(q, 2, 0.65), r(0.08, 0.2), 3, 0.04, 0.16); g.limb(z, 0.0024, 0.0014, 3, 150); cards(z, 0.05); } } }
  }
}
