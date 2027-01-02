import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quantile, report, split, kindName, parts, Perf } from '../src/ui/perf.js';

test('the slowest hundredth is read from the long end of the list', () => {
  assert.equal(quantile([], 0.99), 0);
  const a = Array.from({ length: 200 }, (_, i) => (i === 57 || i === 140 ? 90 : 16));
  assert.equal(quantile(a, 0.5), 16);
  assert.equal(quantile(a, 0.99), 90);
  assert.equal(quantile([5], 0.99), 5);
});

test('the box says speed, script time, what is drawn, size and card', () => {
  const base = { gaps: Array(30).fill(20), slow: [...Array(98).fill(20), 50, 50], raf: Array(30).fill(1000 / 144), js: [4, 6, 11], n: 50, calls: 812, tris: 2.34e6, w: 1920, h: 1080, scale: 0.8, level: 2, lean: false, card: 'Some Card' };
  const lines = report({ ...base, free: true }).split('\n');
  assert.equal(lines.length, 5);
  assert.equal(lines[0], '50 fps   slowest 1%: 20   screen 144 Hz');
  assert.equal(lines[1], 'script 7.0 ms   worst 11.0 ms');
  assert.equal(lines[2], '812 draws   2.34 M triangles');
  assert.equal(lines[3], '1920x1080 at 80%   high');
  assert.equal(lines[4], 'Some Card');
  assert.equal(report({ ...base, free: true, cost: 7.26 }).split('\n')[5], 'card 7.3 ms a picture of this view (F4 measures again)');
  // a resting view is drawn only when something changes: then the count of the last second is what is true
  assert.match(report({ ...base, free: false, n: 12 }).split('\n')[0], /^12 fps, drawn as needed/);
  assert.equal(report({ ...base, free: true, scale: 1, level: 0, lean: true }).split('\n')[3], '1920x1080   low (phone)');
  assert.equal(report({ ...base, free: true, gaps: [], slow: [], raf: [], js: [] }).split('\n')[0], '0 fps');
});

test('switched off, the readout holds no element and counts nothing; switched on, it fills the box from the frames', () => {
  const made = [], keys = [];
  const el = () => ({ style: {}, textContent: '', remove() { this.gone = true; } });
  globalThis.addEventListener = (k, f) => keys.push([k, f]);
  globalThis.document = { createElement: () => { const e = el(); made.push(e); return e; }, body: { append() {} } };
  const gl = { RENDERER: 1, getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 2 }), getParameter: (k) => (k === 2 ? 'ANGLE (Maker, Fast Card 9, D3D11)' : 'x') };
  const app = { e: { r: { getContext: () => gl, info: { render: { calls: 300, triangles: 1.5e6 } }, domElement: { width: 1280, height: 720 } }, scale: 1, level: 1 } };
  try {
    const p = new Perf(app);
    assert.equal(p.on, false); assert.equal(p.el, null); assert.equal(made.length, 0); assert.equal(keys[0][0], 'keydown');
    // other keys and F2 with a modifier leave it alone
    keys[0][1]({ key: 'F3', preventDefault() {} }); keys[0][1]({ key: 'F2', ctrlKey: true, preventDefault() {} }); assert.equal(p.on, false);
    let stopped = 0; keys[0][1]({ key: 'F2', preventDefault() { stopped++; } });
    assert.equal(p.on, true); assert.equal(stopped, 1); assert.equal(made.length, 1); assert.equal(p.card, 'Maker, Fast Card 9, D3D11');
    for (let i = 0, t = 1000; i < 40; i++, t += 10) { p.raf(t); p.drawn(t, 3); }
    const lines = made[0].textContent.split('\n');
    assert.match(lines[0], /^100 fps/); assert.match(lines[0], /screen 100 Hz/); assert.equal(lines[1], 'script 3.0 ms   worst 3.0 ms'); assert.equal(lines[2], '300 draws   1.50 M triangles'); assert.equal(lines[3], '1280x720   medium'); assert.equal(lines[4], 'Maker, Fast Card 9, D3D11');
    // a pause between pictures is not counted as a slow picture
    for (let i = 0, t = 5000; i < 6; i++, t += 10) p.raf(t);
    p.raf(5060); p.drawn(5060, 3); assert.ok(Math.max(...p.slow) < 11);
    keys[0][1]({ key: 'F2', preventDefault() {} }); assert.equal(p.on, false); assert.equal(p.el, null); assert.equal(made[0].gone, true);
  } finally { delete globalThis.addEventListener; delete globalThis.document; }
});

test('?perf or #perf in the address switches the readout on from the start, another address does not', async () => {
  const made = [], gl = { RENDERER: 1, getExtension: () => null, getParameter: () => 'Plain Card' }, app = { e: { r: { getContext: () => gl, info: { render: { calls: 0, triangles: 0 } }, domElement: { width: 2, height: 2 } }, scale: 1, level: 0 } };
  globalThis.addEventListener = () => {}; globalThis.document = { createElement: () => { const e = { style: {}, remove() {} }; made.push(e); return e; }, body: { append() {} } };
  try {
    for (const [i, [search, hash, on]] of [['?perf', '', true], ['', '#perf', true], ['', '#v=1,2,3,4,5&perf', true], ['?performance', '#v=1,2,3,4,5&mode=perfect', false], ['', '', false]].entries()) {
      globalThis.location = { search, hash }; const { Perf: P } = await import(`../src/ui/perf.js?case${i}`); const p = new P(app);
      assert.equal(p.on, on, `${search}${hash}`); if (on) assert.equal(p.card, 'Plain Card');
    }
    assert.equal(made.length, 3);
  } finally { delete globalThis.addEventListener; delete globalThis.document; delete globalThis.location; }
});

test('F4 splits a picture into its parts and names the heaviest kinds of surface', () => {
  const lines = split({ script: 6.04, shadows: 2.96, mirrors: 0, scene: 18.2, small: 7.77, post: 5.1, kinds: [{ name: 'walls', ms: 7.12, tris: 1.21e6, calls: 40 }, { name: 'ground', ms: 4, tris: 3.1e5, calls: 3 }, { name: 'trees', ms: 3.3, tris: 1.9e6, calls: 103 }] });
  assert.equal(lines[0], 'script 6.0   shadows 3.0   mirrors 0.0   scene 18.2 (quarter size 7.8)   effects 5.1');
  assert.equal(lines[1], 'walls 7.1 (1.21 M, 40)   ground 4.0 (0.31 M, 3)');
  assert.equal(lines[2], 'trees 3.3 (1.90 M, 103)');
  assert.equal(kindName({ name: 'sky' }), 'sky');
  assert.equal(kindName({ fragmentShader: 'precision highp float; float f(){ return 1.; }\nvoid main(){  int id = int(vC.w+.5),   face = int(vC.z+.5); o = vec4(1.); }' }), 'int id = int(vC.w+.5), fac #122');
  // every part is timed by itself; each kind of surface is drawn alone and all are shown again afterwards
  const mesh = (fs, tris) => ({ visible: true, isMesh: true, material: { fragmentShader: `void main(){ ${fs} }` }, tris }), A = mesh('a();', 10), B = mesh('b();', 30), C = mesh('a();', 5), hidden = { visible: false, isMesh: true, material: { fragmentShader: 'void main(){ z(); }' } };
  const info = { render: { triangles: 0, calls: 0 }, reset() { this.render.triangles = this.render.calls = 0; } }, col = { width: 800, height: 600, clone() { return { setSize(w, h) { this.w = w; this.h = h; sizes.push([w, h]); }, dispose() { sizes.push('gone'); } }; } }, sizes = [], ran = [];
  const e = { r: { info, setRenderTarget() {}, setClearColor() {}, clear() {}, render(sc) { for (const o of sc.list) if (o.visible) { info.render.triangles += o.tris; info.render.calls++; } } }, post: { col, run: () => ran.push('post') }, zone: { on: false }, sky: { exposure: 1 }, q: { ao: true }, cam: {}, sh: { update: () => ran.push('shadows') }, mirror: { draw: () => ran.push('mirror') }, street: { draw: () => ran.push('street') }, scene: { list: [A, B, C, hidden], traverse(f) { this.list.forEach(f); } } };
  const p = parts(e, (f) => { info.reset(); f(); return info.render.triangles; });
  assert.deepEqual(ran, ['shadows', 'mirror', 'street', 'post']); assert.deepEqual(sizes, [[400, 300], 'gone']);
  assert.deepEqual(p.kinds.map((k) => [k.name.split(' #')[0], k.tris, k.calls]), [['b(); }', 30, 1], ['a(); }', 15, 2]]);
  assert.ok([A, B, C].every((o) => o.visible) && !hidden.visible);
});

test('the stencil of the picture is not copied out after every picture: on Direct3D that copy goes through the processor', async () => {
  const { readFileSync } = await import('node:fs'), s = readFileSync(new URL('../src/gfx/post.js', import.meta.url), 'utf8');
  for (const m of s.matchAll(/new THREE\.WebGLRenderTarget\(([^;]*?stencilBuffer: true[^;]*?)\);/g)) assert.match(m[1], /resolveStencilBuffer: false/);
  assert.ok(/stencilBuffer: true, resolveStencilBuffer: false/.test(s));
});
