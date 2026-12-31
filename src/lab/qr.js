// A QR code of a short text: byte mode, correction level M, versions 1 to 9. Returns rows of 0 and 1, without the empty margin of four.
const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22], BL = [0, [1, 16], [1, 28], [1, 44], [2, 32], [2, 43], [4, 27], [4, 31], [2, 38, 2, 39], [3, 36, 2, 37]], AL = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = (x << 1) ^ (x > 127 ? 0x11d : 0); }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
/** Remainder of the data divided by the generator of n correction bytes */
function rest(data, n) { let g = [1]; for (let i = 0; i < n; i++) { const o = new Array(g.length + 1).fill(0); g.forEach((c, j) => { o[j] ^= c; o[j + 1] ^= mul(c, EXP[i]); }); g = o; } const r = [...data, ...new Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= mul(c, f); }); } return r.slice(data.length); }
const MASK = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];
const bch = (v, g, n) => { let d = v << n; const top = (q) => 31 - Math.clz32(q); while (d && top(d) >= n) d ^= g << (top(d) - n); return (v << n) | d; };

export function qr(text) {
  const B = [...new TextEncoder().encode(text)], groups = (v) => { const [a, b, c = 0, d = 0] = BL[v]; return [...new Array(a).fill(b), ...new Array(c).fill(d)]; }, room = (v) => groups(v).reduce((a, q) => a + q, 0); let v = 1; while (v < 10 && B.length + 2 > room(v)) v++; if (v > 9) throw new Error('too long for a QR code');
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); }; put(4, 4); put(B.length, 8); B.forEach((b) => put(b, 8)); const cap = room(v) * 8; put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0); const D = []; for (let i = 0; i < bits.length; i += 8) D.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; D.length < room(v); i++) D.push(i % 2 ? 17 : 236);
  let o = 0; const parts = groups(v).map((n) => D.slice(o, (o += n))), fix = parts.map((p) => rest(p, EC[v])), all = []; for (let i = 0; i < Math.max(...parts.map((p) => p.length)); i++) for (const p of parts) if (i < p.length) all.push(p[i]); for (let i = 0; i < EC[v]; i++) for (const p of fix) all.push(p[i]);
  const N = 17 + 4 * v, M = Array.from({ length: N }, () => new Array(N).fill(0)), F = M.map((r) => r.slice()), set = (r, c, x) => { if (r >= 0 && c >= 0 && r < N && c < N) { M[r][c] = x ? 1 : 0; F[r][c] = 1; } };
  for (const [r, c] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const e = Math.max(Math.abs(i - 3), Math.abs(j - 3)); set(r + i, c + j, e !== 2 && e < 4); }
  for (const r of AL[v]) for (const c of AL[v]) if (!F[r][c]) for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) set(r + i, c + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  for (let i = 8; i < N - 8; i++) { if (!F[6][i]) set(6, i, i % 2 === 0); if (!F[i][6]) set(i, 6, i % 2 === 0); } set(N - 8, 8, 1);
  const form = (m, put_) => { const f = bch(m /* level M is 00 */, 0x537, 10) ^ 0x5412; for (let i = 0; i < 15; i++) { const b = (f >> i) & 1; put_(i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, 8, b); put_(8, i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i, b); } }; form(0, set); if (v > 6) { const f = bch(v, 0x1f25, 12); for (let i = 0; i < 18; i++) { const b = (f >> i) & 1, r = Math.floor(i / 3), c = N - 11 + (i % 3); set(r, c, b); set(c, r, b); } }
  let k = 0, up = true; for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const q of [c, c - 1]) if (!F[r][q]) { M[r][q] = k < all.length * 8 ? (all[k >> 3] >> (7 - (k & 7))) & 1 : 0; k++; } } up = !up; }
  let best = null; for (let m = 0; m < 8; m++) { const Q = M.map((r, i) => r.map((x, j) => (F[i][j] ? x : x ^ (MASK[m](i, j) === 0 ? 1 : 0)))); form(m, (r, c, b) => { Q[r][c] = b; }); const s = ugly(Q); if (!best || s < best.s) best = { s, Q }; } return best.Q;
}
/** How hard a pattern is to read, by the four rules of the standard */
function ugly(Q) {
  const N = Q.length, T = Q[0].map((_, c) => Q.map((r) => r[c])); let s = 0, dark = 0; for (const X of [Q, T]) for (const r of X) { let n = 1; for (let i = 1; i <= N; i++) { if (r[i] === r[i - 1]) n++; else { if (n > 4) s += n - 2; n = 1; } } const w = r.join(''); for (const p of ['10111010000', '00001011101']) for (let i = w.indexOf(p); i >= 0; i = w.indexOf(p, i + 1)) s += 40; }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { dark += Q[i][j]; if (i && j && Q[i][j] === Q[i - 1][j] && Q[i][j] === Q[i][j - 1] && Q[i][j] === Q[i - 1][j - 1]) s += 3; } return s + Math.floor(Math.abs((dark * 20) / (N * N) - 10)) * 10;
}
