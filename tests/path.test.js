// Path tracing: the tree of boxes finds what a plain search finds, the materials take their light from the tracer, and nothing of it is there until asked for.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { build } from '../src/path/bvh.js'; import { relight, rebody, TRACE, DEEP } from '../src/path/shaders.js'; import { makeScene, K, WIDE } from '../src/path/scene.js'; import { LIGHT } from '../src/gfx/common.js'; import { LEAF } from '../src/world/trees.js'; import { board, streets, json } from './node-data.js';

/** Goes down the tree as the shader does; hit(i, far) returns the distance to shape i or nothing */
const down = (nodes, o, d, far, hit) => { const inv = d.map((v) => 1 / (v || 1e-9)), box = (q) => { let a = -1e30, b = 1e30; for (let k = 0; k < 3; k++) { const s = (nodes[q + k] - o[k]) * inv[k], e = (nodes[q + 4 + k] - o[k]) * inv[k]; a = Math.max(a, Math.min(s, e)); b = Math.min(b, Math.max(s, e)); } return a <= b && b > 0 && a < far; }, stack = [0]; let deep = 1; while (stack.length) { deep = Math.max(deep, stack.length); const at = stack.pop(); if (at >= 0) { for (const h of [0, 8]) if (box(at * 16 + h)) stack.push(nodes[at * 16 + h + 3]); } else { const v = -at - 1; for (let i = 0; i < (v & 7); i++) far = Math.min(far, hit((v >> 3) + i, far) ?? far); } } return { far, deep }; };
/** A seeded row of numbers between 0 and 1 */
const dice = (s = 7) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const ray = (r) => { for (;;) { const v = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], l = Math.hypot(...v); if (l < 1 && l > 0.1) return v.map((x) => x / l); } };

test('the tree of boxes finds the same nearest shape as looking at every one', () => {
  const r = dice(), n = 900, lo = new Float32Array(n * 3), hi = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { lo[i] = r() * 40; hi[i] = lo[i] + 0.2 + r() * 4; }
  const { nodes, order } = build(lo, hi, n), near = (o, d) => (q, far) => { const i = order?.[q] ?? q; let a = 0, b = far; for (let k = 0; k < 3; k++) { const s = (lo[i * 3 + k] - o[k]) / d[k], e = (hi[i * 3 + k] - o[k]) / d[k]; a = Math.max(a, Math.min(s, e)); b = Math.min(b, Math.max(s, e)); } return a > 0 && a <= b ? a : undefined; };
  assert.deepEqual([...order].sort((a, b) => a - b), [...Array(n).keys()]); let met = 0; for (let t = 0; t < 400; t++) { const o = [r() * 40, r() * 40, r() * 40], d = ray(r), f = near(o, d); let far = 1e9; for (let q = 0; q < n; q++) far = Math.min(far, f(q, far) ?? far); const g = down(nodes, o, d, 1e9, f); assert.equal(g.far, far); met += far < 1e9; } assert.ok(met > 100);
});

test('the district: every house, tree and car is there, and the way down the tree fits the shader', async () => {
  const d = await board(), st = await streets(d), s = makeScene(d, st, json('blocks')), row = Math.floor(WIDE / 3), at = (i) => (Math.floor(i / row) * WIDE + (i % row) * 3) * 4, S = s.shapes, n = {}; for (let i = 0; i < s.n; i++) n[S[at(i) + 3]] = (n[S[at(i) + 3]] || 0) + 1;
  assert.ok(n[K.wall] > 40000 && n[K.crown] > 90000 && n[K.ground] > 100000 && n[K.box] > 50000, JSON.stringify(n)); assert.ok(s.depth < DEEP, `${s.depth}`); assert.ok((S.length + s.nodes.length + s.walls.length) * 4 < 90e6);
  // straight down onto open ground: the ray must end at the height the map gives for that place. This is the triangle test of the shader, line by line
  const tri = (o, v) => (i, far) => { const c = at(i), k = S[c + 3]; if (k !== K.ground) return; const A = [0, 1, 2].map((q) => S[c + q]), B = [0, 1, 2].map((q) => S[c + 4 + q]), C = [0, 1, 2].map((q) => S[c + 8 + q]), X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], g = X(B, C), den = D(v, g); if (den >= 0) return; const w = o.map((q, j) => q - A[j]), t = -D(w, g) / den, q = X(v, w), x = D(C, q) / den, y = -D(B, q) / den; return t > 0 && t < far && x >= 0 && y >= 0 && x + y <= 1 ? t : undefined; };
  assert.ok(TRACE.includes('x = dot(C.xyz,q)/den, y = -dot(B.xyz,q)/den')); const r = dice(3); for (let t = 0; t < 200; t++) { const x = -900 + r() * 2000, y = -1600 + r() * 3500, o = [x, y, 600], v = [0, 0, -1], { far, deep } = down(s.nodes, o, v, 1e9, tri(o, v)); assert.ok(Math.abs(600 - far - d.ground(x, y)) < 0.6, `${x} ${y}: ${600 - far} ${d.ground(x, y)}`); assert.ok(deep <= DEEP); }
});

test('materials: the light comes from the tracer, and shade painted on by rule is left out so that it does not count twice', () => {
  assert.equal(rebody('int a(){ if (x) { y(); } } int b(){}', 'int a()', 'z();'), 'int a(){ z(); } int b(){}'); assert.equal(relight('void main(){}'), null);
  const s = relight(`${LIGHT}${LEAF} out vec4 o; void main(){ o = vec4(1.); }`), body = s.slice(s.indexOf('vec3 around('), s.indexOf('float ggx')); assert.ok(body.includes('texelFetch(uPtE') && !body.includes('uGiA')); assert.ok(!s.includes('open*ao,.45')); assert.ok(s.includes('ptMirror(r,env)') && s.includes('ptRay.w > .5 ? 1. : ao*')); assert.ok(!/foliage[^}]*1\.25\*irradiance/.test(s)); assert.equal(s.split('ptN = n;').length, 3, 'shade() and foliage() both tell their normal'); assert.ok(/void main_\(\)/.test(s) && s.trimEnd().endsWith('}'));
  const wall = readFileSync(new URL('../src/world/facadeGL.js', import.meta.url), 'utf8'); assert.ok(/aoK = nk\.x[^;]*;/.test(wall)); assert.ok(wall.includes('float hill = smoothstep(.0,.16,r.z+.04*noise(r.xy*.3).r); e = mix(e*.55, e, hill);'), 'window glass is where relight() looks for it');
});

test('nothing of it is loaded until the switch is turned on, and phones have no switch', () => {
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8'), ui = readFileSync(new URL('../src/ui/interface.js', import.meta.url), 'utf8'); assert.ok(!/^import[^\n]*path\/path/m.test(app)); assert.equal(app.split("import('./path/path.js')").length, 2); assert.ok(/if \(tier\.lean\) return;\s*try \{ const \{ Path, able \}/.test(app)); assert.ok(ui.includes("tier.lean ? '' : check(t.set.path,"));
});
