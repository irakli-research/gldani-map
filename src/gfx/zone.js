// One area of the ground kept in focus: how far every point is from its border, as a small picture the finishing pass reads.
// What lies outside loses its sharpness and some of its colour, softly, the farther from the border the more.
import * as THREE from 'three';
import { clamp } from '../util.js';

/** Pixels of the picture, metres it spans, and the distance in metres that its values reach on either side of the border */
export const SIZE = 192, REACH = 320;
/** Signed distances to an outline, below zero inside, for a square of the ground: [x, y, width] */
export function distances(ring, [x0, y0, w], n = SIZE) {
  const D = new Float32Array(n * n), m = ring.length; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) / n) * w, y = y0 + ((j + 0.5) / n) * w; let d = 1e9, c = false; for (let a = 0, b = m - 1; a < m; b = a++) { const p = ring[a], q = ring[b], ux = q[0] - p[0], uy = q[1] - p[1], k = clamp(((x - p[0]) * ux + (y - p[1]) * uy) / (ux * ux + uy * uy || 1)), dx = x - p[0] - ux * k, dy = y - p[1] - uy * k; d = Math.min(d, dx * dx + dy * dy); if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) c = !c; }
    D[j * n + i] = Math.sqrt(d) * (c ? -1 : 1);
  } return D;
}
/** The square of the ground that an outline needs, with room for the soft edge */
export function frame(ring) { const X = ring.map((p) => p[0]), Y = ring.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), w = Math.max(x1 - x0, y1 - y0) + 420; return [(x0 + x1 - w) / 2, (y0 + y1 - w) / 2, w]; }

/** Two areas at most: the one in focus, and the one it takes over from. a: how much each counts, from 0 to 1 */
export class Zone {
  constructor() { this.now = 0; this.k = [0, 0]; this.ids = [null, null]; this.seen = new Map(); const none = new THREE.DataTexture(new Uint8Array([255]), 1, 1, THREE.RedFormat); none.needsUpdate = true; this.u = { uZa: { value: none }, uZb: { value: none }, uZfa: { value: new THREE.Vector3(0, 0, 1) }, uZfb: { value: new THREE.Vector3(0, 0, 1) }, uZk: { value: new THREE.Vector4(0, 0, 0, 0) } }; }
  get on() { return this.k[0] > 0.001 || this.k[1] > 0.001; }
  get live() { return [0, 1].some((i) => this.k[i] !== +(this.ids[i] != null && i === this.now)); }
  map(id, ring) { let o = this.seen.get(id); if (o) return o; const f = frame(ring), D = distances(ring, f), B = new Uint8Array(D.length); for (let i = 0; i < D.length; i++) B[i] = Math.round(255 * clamp(0.5 + D[i] / (2 * REACH))); const t = new THREE.DataTexture(B, SIZE, SIZE, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; this.seen.set(id, (o = { t, f })); return o; }
  /** Puts an area in focus, or none */
  set(id, ring) { if (id == null) { this.ids[this.now] = null; return; } if (this.ids[this.now] === id) return; const i = this.k[this.now] > 0 ? 1 - this.now : this.now, o = this.map(id, ring); this.ids[this.now] = null; this.now = i; this.ids[i] = id; const n = i ? 'b' : 'a'; this.u[`uZ${n}`].value = o.t; this.u[`uZf${n}`].value.set(...o.f); }
  /** Moves the focus on by dt milliseconds. The sharp area closes in from all around in about a second */
  tick(dt, still) { for (const i of [0, 1]) { const to = +(this.ids[i] != null && i === this.now); this.k[i] = still ? to : clamp(this.k[i] + (to ? dt / 1150 : -dt / 650)); } const e = (t) => t * t * (3 - 2 * t); this.u.uZk.value.set(e(this.k[0]), e(this.k[1]), (1 - this.k[0]) ** 2 * 900, (1 - this.k[1]) ** 2 * 900); }
}
/** GLSL: how far outside of the focus a point of the ground is, 0 to 1. Needs uZa, uZb, uZfa, uZfb, uZk */
export const ZONE = /* glsl */ `uniform sampler2D uZa, uZb; uniform vec3 uZfa, uZfb; uniform vec4 uZk; float zone1(sampler2D t, vec3 f, vec2 p, float grow){ vec2 u = (p-f.xy)/f.z, c = clamp(u,.004,.996); float d = (texture(t,c).r-.5)*${(2 * REACH).toFixed(1)}+length(u-c)*f.z; return smoothstep(2.,${'74.'},d-grow); }
float zone(vec2 p){ return max(uZk.x > 0. ? zone1(uZa,uZfa,p,uZk.z)*uZk.x : 0., uZk.y > 0. ? zone1(uZb,uZfb,p,uZk.w)*uZk.y : 0.); }`;
