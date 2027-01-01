// Street names on the light map. Which street is named where, and how large, is decided as in the full map (src/world/lettering.js); this draws the letters.
import { buffer, layout, texture } from './gl.js';
import { LETTERS, Naming, SLOTS, Sheet, written } from '../world/lettering.js';

const quad = () => ({ x: 0, y: 0, z: 0, w: 0, set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; } });

export class LiteNames extends Naming {
  /** w: the world as the marks see it (world.js), scene: where it is drawn. The letters are cut one by one while the page may breathe */
  constructor(w, D, scene) {
    super(w, D); const { gl } = (this.scene = scene), { P, H } = this.ways(); this.way = texture(gl, 1024, H, 'rgba32f', { data: P, filter: gl.NEAREST }); this.text = new Map(); this.sight = new Map(); const L = () => ({ value: Array.from({ length: SLOTS }, quad) }); this.u = { uS: L(), uL: L() }; this.m = []; this.trace = { value: 0.2 };
    this.a = new Float32Array(LETTERS * 4); this.b = new Float32Array(LETTERS * 4); const q = buffer(gl, new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1])); this.A = buffer(gl, this.a, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); this.B = buffer(gl, this.b, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); this.v = layout(gl, [[0, q, 2, gl.FLOAT], [1, this.A, 4, gl.FLOAT, false, 16, 0, 1], [2, this.B, 4, gl.FLOAT, false, 16, 0, 1]]); this.n = 0; this.s4 = new Float32Array(SLOTS * 4); this.l4 = new Float32Array(SLOTS * 4);
  }
  async cut() {
    const { gl } = this.scene, ink = new Sheet(this.names.flatMap((q) => [written(q.ka), written(q.en)])); let t = performance.now(); for (const _ of ink.ink()) { void _; if (performance.now() - t > 8) { await new Promise((r) => setTimeout(r)); t = performance.now(); } }
    const [W, H] = ink.size, x = (this.tex = texture(gl, W, H, 'r8', { data: ink.data })); gl.bindTexture(gl.TEXTURE_2D, x); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const f = gl.getExtension('EXT_texture_filter_anisotropic'); if (f) gl.texParameterf(gl.TEXTURE_2D, f.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(f.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); this.ink = ink; this.scene.dirty = true;
  }
  write() { const { gl } = this.scene; let n = 0; for (const q of this.show) for (const [uv, x, h] of q.text.out) { if (n >= LETTERS) break; this.a.set([x, h, +(q.T.rank === 4), q.slot], n * 4); this.b.set(uv, n * 4); n++; } this.n = n; for (const [b, a] of [[this.A, this.a], [this.B, this.b]]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a, 0, n * 4); } }
  /** Returns whether names still come or go */
  tick(t) { if (!this.ink) return false; this.update(this.w, t); return this.live; }
  /** use: takes up a program of the scene. First the letters themselves, then what shows of them faintly through buildings */
  draw(use, scene) {
    if (!this.ink || !this.n || !this.show.length) return; const { gl, P } = scene, u = use(P.letter); const put = (a, L) => L.forEach((q, i) => a.set([q.x, q.y, q.z, q.w], i * 4)); put(this.s4, this.u.uS.value); put(this.l4, this.u.uL.value); gl.uniform4fv(u.uS, this.s4); gl.uniform4fv(u.uL, this.l4); gl.uniform2f(u.uBox, ...this.ink.box); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.way); gl.uniform1i(u.uWay, 4); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.uInk, 5); gl.bindVertexArray(this.v);
    gl.uniform1f(u.uK, 1); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.n); gl.depthFunc(gl.GREATER); gl.uniform1f(u.uK, this.trace.value); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.n); gl.depthFunc(gl.LEQUAL);
  }
}
