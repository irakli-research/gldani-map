// Zooming by hand on both maps: the spot under the fingers stays there, the map turns with them, a pinch runs on, taps step.
import assert from 'node:assert/strict';
import test from 'node:test';
globalThis.matchMedia ??= () => ({ matches: false });
const { Rig } = await import('../src/ui/camera.js'), { LiteRig } = await import('../src/lite/rig.js'), { FAR } = await import('../src/lite/scene.js');
const D = Math.PI / 180, W = 400, H = 800, norm = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A hilly board with one tall flat roof, seen through the camera of the map (deep 1) or of the light one */
function make(C) {
  const light = C === LiteRig, far = light ? FAR : 1, t = Math.tan(((light ? 24 : 38) * D) / 2), ground = (x, y) => 70 + 12 * Math.sin(x / 300) + 9 * Math.cos(y / 240), roof = (x, y) => Math.abs(x) < 60 && Math.abs(y + 120) < 60, w = { view: { x: 0, y: 0, z: 81, dist: 700, az: 200, el: 40 }, d: { meta: { x0: -2000, x1: 2000, y0: -2000, y1: 2000 } }, gz: ground, W, H };
  w.place = () => { const v = w.view, a = v.az * D, c = Math.cos(v.el * D) * v.dist * far; w.eye = [v.x + Math.sin(a) * c, v.y + Math.cos(a) * c, v.z + Math.sin(v.el * D) * v.dist * far]; const f = norm([v.x - w.eye[0], v.y - w.eye[1], v.z - w.eye[2]]), r = norm(cross(f, [0, 0, 1])); w.ax = [r, cross(r, f), f]; }; w.place();
  w.ray = (px, py) => { const x = ((px / W) * 2 - 1) * t * (W / H), y = (1 - (py / H) * 2) * t; return norm([0, 1, 2].map((i) => w.ax[0][i] * x + w.ax[1][i] * y + w.ax[2][i])); }; w.at = (h) => { const v = [h.x - w.eye[0], h.y - w.eye[1], h.z - w.eye[2]], z = dot(v, w.ax[2]); return [((dot(v, w.ax[0]) / z / (t * (W / H)) + 1) / 2) * W, ((1 - dot(v, w.ax[1]) / z / t) / 2) * H]; };
  w.pick = (px, py) => { const d = w.ray(px, py); for (let s = 20; s < 6000; s += 0.5) { const [x, y, z] = [0, 1, 2].map((i) => w.eye[i] + d[i] * s); if (z <= ground(x, y) || (z < 130 && roof(x, y))) return { x, y, z }; } return null; }; w.e = { ray: w.ray, H, cam: { fov: 38 } };
  const taps = [], el = { addEventListener() {}, setPointerCapture() {}, focus() {}, getBoundingClientRect: () => ({ left: 0, top: 0 }) }; globalThis.addEventListener ??= () => {}; const r = new C(el, w, { tap: (p) => taps.push(p) }); let now = 1000; const ev = (id) => ({ pointerId: id, pointerType: 'touch', button: 0, timeStamp: now });
  return { r, w, taps, wait: (ms) => (now += ms), down: (id, x, y) => r.down(ev(id), [x, y]), move: (id, x, y) => r.move(ev(id), [x, y]), up: (id) => r.up(ev(id)), eye: (h) => Math.hypot(w.eye[0] - h.x, w.eye[1] - h.y, w.eye[2] - h.z), spot: (x, y) => w.pick(x, y), slip: (h, x, y) => { w.place(); const q = w.at(h); return Math.hypot(q[0] - x, q[1] - y); }, run: (ms) => { const t0 = performance.now(); r.t = t0; for (let t = 0; t <= ms; t += 16) { r.tick(t0 + t); w.place(); } } };
}
for (const C of [Rig, LiteRig]) {
  test(`${C.name}: what is under the fingers stays there, ground or roof, and grows as they part`, () => {
    for (const [x, y] of [[200, 560], [150, 250], [210, 330], [330, 420]]) { const m = make(C), h = m.spot(x, y), a = m.eye(h); m.down(1, x - 40, y); m.down(2, x + 40, y); for (let i = 1; i <= 20; i++) { m.wait(16); m.move(1, x - 40 - i * 2, y); m.move(2, x + 40 + i * 2, y); assert.ok(m.slip(h, x, y) < 0.5, `${x},${y}: ${m.slip(h, x, y)}`); } const k = a / m.eye(h); assert.ok(k > 1.75 && k < 2.05, `${k}`); m.wait(300); m.up(1); m.up(2); m.run(600); assert.ok(m.slip(h, x, y) < 1.5, 'nor does it drift off afterwards'); assert.ok(Math.abs(a / m.eye(h) - k) < 0.03, 'fingers that rested let it rest'); }
  });
  test(`${C.name}: it moves and turns with the fingers, but not while they only pinch`, () => {
    const m = make(C), h = m.spot(200, 500), az = m.w.view.az; m.down(1, 100, 500); m.down(2, 300, 500); for (let i = 1; i <= 15; i++) { m.wait(16); const r = 100 - i * 4, w = Math.sin(i / 2) * 4; m.move(1, 200 - r, 500 - w); m.move(2, 200 + r, 500 + w); } assert.equal(m.w.view.az, az);
    const n = make(C), q = n.spot(200, 500), line = () => { const a = n.w.at(q), b = n.w.at({ ...q, x: q.x + 40 }); return Math.atan2(b[1] - a[1], b[0] - a[0]) / D; }, l0 = line(); n.down(1, 120, 500); n.down(2, 280, 500); for (let i = 1; i <= 20; i++) { n.wait(16); const a = i * 2 * D, X = 200 + i * 2; n.move(1, X - 80 * Math.cos(a), 500 - 80 * Math.sin(a)); n.move(2, X + 80 * Math.cos(a), 500 + 80 * Math.sin(a)); } const turned = ((line() - l0 + 540) % 360) - 180; assert.ok(turned > 20, `clockwise fingers turned it by ${turned}`); assert.ok(n.slip(q, 240, 500) < 1); void h;
  });
  test(`${C.name}: a pinch let go in motion runs on and comes to rest`, () => {
    const m = make(C), h = m.spot(200, 500), a = m.eye(h); m.down(1, 160, 500); m.down(2, 240, 500); for (let i = 1; i <= 10; i++) { m.wait(16); m.move(1, 160 - i * 4, 500); m.move(2, 240 + i * 4, 500); } const b = m.eye(h); m.up(1); m.wait(12); m.up(2); m.run(900); const c = m.eye(h); assert.ok(a / b > 1.7); assert.ok(b / c > 1.1 && b / c < 1.7, `${b / c}`); assert.ok(m.slip(h, 200, 500) < 1.5); m.run(300); assert.ok(Math.abs(m.eye(h) - c) < 1); assert.equal(m.r.busy, false);
  });
  test(`${C.name}: double tap, two fingers, and one finger drawn`, async () => {
    const m = make(C), h = m.spot(150, 480), a = m.eye(h); m.down(1, 150, 480); m.wait(60); m.up(1); m.wait(120); m.down(1, 150, 480); m.wait(60); m.up(1); m.run(400); assert.ok(Math.abs(a / m.eye(h) - 2) < 0.06, `${a / m.eye(h)}`); assert.ok(m.slip(h, 150, 480) < 1.5); await new Promise((r) => setTimeout(r, 320)); assert.equal(m.taps.length, 0, 'a double tap chooses nothing');
    const n = make(C), q = n.spot(200, 500), b = n.eye(q); n.down(1, 160, 500); n.down(2, 240, 500); n.wait(90); n.up(1); n.wait(10); n.up(2); n.run(400); assert.ok(Math.abs(n.eye(q) / b - 2) < 0.06); await new Promise((r) => setTimeout(r, 320)); assert.equal(n.taps.length, 0);
    const o = make(C), s = o.spot(200, 400), d = o.eye(s); o.down(1, 200, 400); o.wait(50); o.up(1); o.wait(100); o.down(1, 200, 400); for (let i = 1; i <= 12; i++) { o.wait(16); o.move(1, 200, 400 + i * 10); } assert.ok(d / o.eye(s) > 1.7, 'down is nearer'); assert.ok(o.slip(s, 200, 400) < 1); o.up(1);
    const p = make(C); p.down(1, 200, 400); p.wait(50); p.up(1); await new Promise((r) => setTimeout(r, 320)); assert.equal(p.taps.length, 1, 'a single tap still chooses');
  });
}
