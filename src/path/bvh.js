// A tree of boxes over everything a ray of light can meet, so that a ray tests a few dozen boxes instead of 700,000 shapes.
// Built once in a worker (binned surface area heuristic) and laid out for reading from a texture: four texels per node.

const BINS = 12, LEAF = 4, COST = 1.2;

/** lo, hi: corners of the boxes of n shapes. Returns the nodes (16 numbers each) and the order of the shapes.
 *  Node: box of the first child and its reference, then box of the second child and its reference. Reference >= 0: a node; below: a leaf, -(first * 8 + count) - 1 */
export function build(lo, hi, n) {
  const order = new Uint32Array(n), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { order[i] = i; for (let a = 0; a < 3; a++) c[i * 3 + a] = (lo[i * 3 + a] + hi[i * 3 + a]) / 2; }
  let nodes = new Float32Array(Math.max(n, 2) * 16), used = 0;
  const area = (b) => { const x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2]; return x < 0 ? 0 : x * y + y * z + z * x; };
  const bounds = (s, e) => { const b = [1e30, 1e30, 1e30, -1e30, -1e30, -1e30]; for (let q = s; q < e; q++) { const i = order[q] * 3; for (let a = 0; a < 3; a++) { if (lo[i + a] < b[a]) b[a] = lo[i + a]; if (hi[i + a] > b[a + 3]) b[a + 3] = hi[i + a]; } } return b; };
  const cnt = new Uint32Array(BINS), box = new Float64Array(BINS * 6), right = new Float64Array(BINS);
  /** Where to cut order[s..e): the index of the first shape of the second half, or -1 for a leaf */
  const split = (s, e, whole) => {
    const m = e - s; if (m <= 1) return -1; let c0 = [1e30, 1e30, 1e30], c1 = [-1e30, -1e30, -1e30]; for (let q = s; q < e; q++) { const i = order[q] * 3; for (let a = 0; a < 3; a++) { const v = c[i + a]; if (v < c0[a]) c0[a] = v; if (v > c1[a]) c1[a] = v; } }
    let best = m <= LEAF ? m : 1e30, axis = -1, at = 0; const S = area(whole) || 1e-12;
    for (let a = 0; a < 3; a++) {
      const w = c1[a] - c0[a]; if (!(w > 1e-6)) continue; const k = (BINS * 0.99999) / w; cnt.fill(0); for (let i = 0; i < BINS; i++) for (let q = 0; q < 6; q++) box[i * 6 + q] = q < 3 ? 1e30 : -1e30;
      for (let q = s; q < e; q++) { const i = order[q] * 3, b = Math.floor((c[i + a] - c0[a]) * k), o = b * 6; cnt[b]++; for (let j = 0; j < 3; j++) { if (lo[i + j] < box[o + j]) box[o + j] = lo[i + j]; if (hi[i + j] > box[o + j + 3]) box[o + j + 3] = hi[i + j]; } }
      const g = [1e30, 1e30, 1e30, -1e30, -1e30, -1e30], grow = (i) => { for (let j = 0; j < 3; j++) { g[j] = Math.min(g[j], box[i * 6 + j]); g[j + 3] = Math.max(g[j + 3], box[i * 6 + j + 3]); } };
      let r = 0; for (let i = BINS - 1; i > 0; i--) { grow(i); r += cnt[i]; right[i] = area(g) * r; } g.fill(1e30, 0, 3); g.fill(-1e30, 3); let l = 0; for (let i = 0; i < BINS - 1; i++) { grow(i); l += cnt[i]; if (!l || l === m) continue; const v = COST + (area(g) * l + right[i + 1]) / S; if (v < best) { best = v; axis = a; at = c0[a] + (i + 1) / k; } }
    }
    if (axis < 0) { if (m <= LEAF) return -1; return s + (m >> 1); }
    let i = s, j = e - 1; while (i <= j) { if (c[order[i] * 3 + axis] < at) i++; else { const t = order[i]; order[i] = order[j]; order[j--] = t; } } return i === s || i === e ? s + (m >> 1) : i;
  };
  const alloc = () => { if ((used + 1) * 16 > nodes.length) { const b = new Float32Array(nodes.length * 2); b.set(nodes); nodes = b; } return used++; }, leaf = (s, e) => -(s * 8 + (e - s)) - 1;
  const root = alloc(), whole = bounds(0, n), first = split(0, n, whole), jobs = []; let depth = 1;
  const child = (at, half, s, e, d) => { const b = bounds(s, e), k = split(s, e, b), o = at * 16 + half * 8; let ref = leaf(s, e); if (k >= 0) { ref = alloc(); jobs.push([ref, s, k, e, d + 1]); } nodes.set([b[0], b[1], b[2], ref, b[3], b[4], b[5], 0], o); };
  if (first < 0) { nodes.set([...whole.slice(0, 3), leaf(0, n), ...whole.slice(3), 0, 1e30, 1e30, 1e30, -1, 1e30, 1e30, 1e30, 0], 0); } else jobs.push([root, 0, first, n, 1]);
  while (jobs.length) { const [at, s, k, e, d] = jobs.pop(); if (d > depth) depth = d; child(at, 0, s, k, d); child(at, 1, k, e, d); }
  return { nodes: nodes.slice(0, used * 16), order, depth, count: used };
}
