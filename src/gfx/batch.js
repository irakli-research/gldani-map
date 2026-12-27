// Many chunks, one draw. The walls of the district, the tiles of the ground and of the hills around it are cut into chunks so that only what
// is in view is drawn. As a mesh each, they cost three.js a full round of bookkeeping per chunk in the picture, in every shadow map and in the
// water's mirror, though all chunks of a kind share one material: 250 draws for three materials. Here the chunks of a kind lie in ONE geometry
// (one index buffer, each chunk a range of it) and the ranges in view go to the graphics card in one call (WEBGL_multi_draw).
// How: three draws an object that says `isBatchedMesh` with `renderMultiDraw(_multiDrawStarts, _multiDrawCounts, _multiDrawCount)`, and with a
// loop of plain draws where the extension is missing; that is all its own BatchedMesh uses of the renderer. An ordinary Mesh from `Engine.add`
// is given those three fields and fills them in `onBeforeRender`, which three calls with the very camera it draws for. So the same code serves
// the picture, each shadow map and the mirror, and nothing in three or in the engine is changed. (three 0.188: WebGLRenderer.renderBufferDirect.)
// What stays as it was with one mesh per chunk: which chunks are drawn (the same test of the same bounding spheres against the same frustum),
// their order in the picture (nearest first by the depth of the sphere's centre, as three sorts meshes of one material, so that hidden pixels
// are still thrown out before they are shaded), the place of the whole among other things (render order, then material), and the counts in `r.info`.
// A material that draws a batch must draw nothing else: three keeps a separate program for batched and for ordinary objects.
import * as THREE from 'three';
import { geometry } from './common.js';

const M = new THREE.Matrix4(), F = new THREE.Frustum(), S = new THREE.Sphere();

/** Called by three before it draws the mesh for a camera: the chunks in its view, nearest first */
function before(renderer, scene, camera) {
  const B = this.userData.batch, { c, on, start, count, z, pick, n } = B, e = M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, to = this._multiDrawStarts, len = this._multiDrawCounts; F.setFromProjectionMatrix(M, THREE.WebGLCoordinateSystem, camera.reversedDepth); let k = 0;
  for (let i = 0; i < n; i++) { if (!on[i]) continue; const x = c[i * 4], y = c[i * 4 + 1], w = c[i * 4 + 2]; S.center.set(x, y, w); S.radius = c[i * 4 + 3]; if (!F.intersectsSphere(S)) continue; z[i] = e[2] * x + e[6] * y + e[10] * w + e[14]; pick[k++] = i; }
  if (this.userData.sorted) for (let i = 1; i < k; i++) { const p = pick[i], d = z[p]; let j = i - 1; while (j >= 0 && z[pick[j]] > d) { pick[j + 1] = pick[j]; j--; } pick[j + 1] = p; } // few and nearly in order from the last frame's point of view: insertion, which also keeps equals in the order they were made
  for (let i = 0; i < k; i++) { to[i] = start[pick[i]]; len[i] = count[pick[i]]; } this._multiDrawCount = k;
}

/** Makes a mesh from `Engine.add` draw its chunks in one call */
function equip(m, B, sorted) { const n = B.n; Object.assign(m, { isBatchedMesh: true, _multiDrawStarts: new Int32Array(n), _multiDrawCounts: new Int32Array(n), _multiDrawCount: 0, _colorsTexture: null, _matricesTexture: null, _indirectTexture: null, onBeforeRender: before }); m.userData.batch = B; m.userData.sorted = sorted; return m; }

/** `Engine.add` for chunks that lie in one geometry. chunks: [{ start, count, sphere: [x, y, z, r] }], ranges of its index, in the order the chunks would
 *  have been made as meshes. `o` as for `Engine.add`; sort: false draws the chunks in the order given, not the nearest first (for chunks that had a material each
 *  and so were drawn in the order they were made). Returns { mesh, n, show(i, on) }; the shadow twin, if any, follows by itself */
export function batch(e, geo, chunks, mat, o = {}) {
  const n = chunks.length, bytes = geo.index.array.BYTES_PER_ELEMENT, B = { n, c: new Float64Array(n * 4), on: new Uint8Array(n).fill(1), start: new Int32Array(n), count: new Int32Array(n), z: new Float64Array(n), pick: new Int32Array(n) };
  chunks.forEach((q, i) => { B.c.set(q.sphere, i * 4); B.start[i] = q.start * bytes; B.count[i] = q.count; });
  const mesh = equip(e.add(geo, mat, { ...o, cull: false }), B, o.sort !== false); if (mesh.userData.shadow) equip(mesh.userData.shadow, B, false); /* a shadow map only keeps the nearest depth, whatever the order */
  return { mesh, n, show(i, on) { B.on[i] = +!!on; } }; // as with Engine.show, the caller says when the picture or the shadow maps must be drawn again
}

/** One geometry from chunks that each have vertices of their own. parts: [{ a: { name: [typed array, size, normalized?] }, ix: indices from 0, sphere }], all with the same
 *  attributes. Returns [geometry, chunks] for `batch`. The joined buffers take the place of the separate ones, so nothing is kept twice; indices are 16 bits wide where
 *  the vertices are few enough, else 32 */
export function join(parts) {
  const names = Object.keys(parts[0].a), nv = parts.map((p) => p.a[names[0]][0].length / p.a[names[0]][1]), V = nv.reduce((s, v) => s + v, 0), I = parts.reduce((s, p) => s + p.ix.length, 0), ix = V > 65535 ? new Uint32Array(I) : new Uint16Array(I), attrs = {}, chunks = [];
  for (const k of names) { const [a0, size, norm] = parts[0].a[k], all = new a0.constructor(V * size); let at = 0; for (const p of parts) { all.set(p.a[k][0], at); at += p.a[k][0].length; } attrs[k] = [all, size, norm]; }
  let v = 0, at = 0; parts.forEach((p, i) => { const src = p.ix; for (let j = 0; j < src.length; j++) ix[at + j] = src[j] + v; chunks.push({ start: at, count: src.length, sphere: p.sphere }); at += src.length; v += nv[i]; });
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { sphere: s } of chunks) for (let q = 0; q < 3; q++) { lo[q] = Math.min(lo[q], s[q] - s[3]); hi[q] = Math.max(hi[q], s[q] + s[3]); }
  return [geometry(attrs, ix, [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2]), chunks];
}
/** As `join`, for many parts: as few geometries as hold them with 16-bit indices (a part that is too large for that stands alone), in the order given. Returns [[geometry, chunks], ...] */
export function joins(parts, most = 65535) {
  const groups = [], size = (p) => { const k = Object.keys(p.a)[0]; return p.a[k][0].length / p.a[k][1]; }; let now = null, n = 0;
  for (const p of parts) { const v = size(p); if (!now || n + v > most) { groups.push((now = [])); n = 0; } now.push(p); n += v; }
  return groups.map(join);
}
