// The air near the ground: a steady drift with gusts that cross the district one after another. The gusts of four minutes are worked out once and
// kept as running sums, so that the way of a leaf between any two moments is the difference of two readings and nothing has to be simulated.
import * as THREE from 'three';
import { U } from '../gfx/common.js';
import { hash, smooth, clamp } from '../util.js';

export const LOOP = 256, STEP = 0.25, N = LOOP / STEP, STIR = 0.46;
const wave = (t, k, s) => { const p = (t / LOOP) * k, i = Math.floor(p), f = p - i, u = f * f * (3 - 2 * f); return hash((i % k) * 31 + s) * (1 - u) + hash(((i + 1) % k) * 31 + s) * u; };
/** Strength of the gusts at a moment, 0-1: they rise fast, fade slowly, come every 7 to 14 seconds and are never equal */
export function gust(t) {
  t = ((t % LOOP) + LOOP) % LOOP; let g = 0; const K = 24, P = LOOP / K; for (let j = -2; j <= 0; j++) { const i = (Math.floor(t / P) + j + K) % K, at = (Math.floor(t / P) + j + 0.45 * hash(i * 7 + 3)) * P, u = t - at; if (u < 0) continue; g += (0.28 + 0.72 * hash(i * 13 + 5)) * smooth(0, 1.5, u) * (1 - smooth(1.7, 5 + 6 * hash(i * 17 + 9), u)); }
  return clamp(0.1 + 0.12 * wave(t, 90, 71) + 0.86 * g);
}
/** To and fro across the wind, -1 to 1 */
export const veer = (t) => (wave(t, 58, 11) + 0.5 * wave(t, 140, 23) - 0.75) * 1.35;
/** The table: way made with the wind, way made along the ground (only while a gust is strong enough to stir what lies there), strength now, way made across the wind */
export function table() {
  const d = new Float32Array((N + 1) * 4); let a = 0, b = 0, c = 0; const m = Array.from({ length: N }, (_, i) => veer((i + 0.5) * STEP)).reduce((x, y) => x + y, 0) / N;
  for (let i = 0; i <= N; i++) { const g = gust(i * STEP), h = gust((i + 1) * STEP), s = (x) => Math.max(x - STIR, 0) / (1 - STIR); d.set([a, b, g, c], i * 4); a += ((g + h) / 2) * STEP; b += ((s(g) + s(h)) / 2) * STEP; c += (veer((i + 0.5) * STEP) - m) * STEP; }
  return d;
}
/** Way of the wind in metres after `t` seconds, read from the table as the shader reads it */
export function read(d, t) { const l = Math.floor(t / LOOP), s = (t - l * LOOP) / STEP, i = Math.min(Math.floor(s), N - 1), f = s - i; return [0, 1, 2, 3].map((k) => d[i * 4 + k] * (1 - f) + d[i * 4 + 4 + k] * f + (k < 2 ? l * d[N * 4 + k] : 0)); }

/** The air as the shaders see it: direction it blows to, speed near the ground (m/s) */
export const AIR = { uGust: { value: null }, uAir: { value: new THREE.Vector3(1, 0, 2) } };
export const BREEZE = /* glsl */ `uniform highp sampler2D uGust; uniform vec3 uAir;
vec4 blown(float t){ float l = floor(t/${LOOP}.), s = (t-l*${LOOP}.)*${1 / STEP}.; int i = int(min(floor(s),${N - 1}.)); vec4 v = mix(texelFetch(uGust,ivec2(i,0),0), texelFetch(uGust,ivec2(i+1,0),0), s-float(i)); v.xy += l*texelFetch(uGust,ivec2(${N},0),0).xy; return v; }
/** A gust front crosses the district at 6 m/s, so it reaches every place at its own time. Its course is fixed: it must not turn with the wind while leaves are in the air */
float airTime(vec2 p){ return uTime+800.-dot(p,vec2(.83,-.56))/6.; }
`;
export function startBreeze() { const t = new THREE.DataTexture(table(), N + 1, 1, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; AIR.uGust.value = t; }
/** Follows the wind of the weather, slowly: what is in the air must not jump when a new hour begins. There is always a breath of air */
export function breathe(dt, now) { const w = U.uWind.value, v = w.length(), z = Math.min(0.55 + v * 0.42, 5.2), k = now ? 1 : 1 - Math.exp(-dt / 6), a = AIR.uAir.value, x = v > 0.05 ? w.x / v : a.x, y = v > 0.05 ? w.y / v : a.y; a.x += (x - a.x) * k; a.y += (y - a.y) * k; const l = Math.hypot(a.x, a.y) || 1; if (l < 0.05) { a.x = x; a.y = y; } else { a.x /= l; a.y /= l; } a.z += (z - a.z) * k; }
