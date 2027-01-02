// Large buildings after satellite pictures and one photograph from a tower roof: the works on Kerchi street, clinics, halls, hangars, and the lot with the car wash
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { LOOSE, ROWS } from '../src/rows/index.js'; import { KERCHI } from '../src/rows/kerchi.js'; import { HANGAR, LARGE } from '../src/rows/largehouses.js';
import { avenue, kerbs } from '../src/rows/place.js'; import { S } from '../src/rows/kit.js'; import { topOf } from '../src/rows/assembly.js';
const d = await board(), list = buildBuildings(d, json('blocks')).list, of = (form) => list.find((b) => b.model?.form === form), st = avenue(kerbs(await streets(d)));
const made = (form) => { const b = of(form), m = b.model, c = Math.cos(m.a), s = Math.sin(m.a); return ROWS[form].make((u, v) => d.ground(m.x + u * c - v * s, m.y + u * s + v * c) - m.z).k; };
test('every one of them stands on the board, and none is a housing block', () => { for (const f of [...Object.keys(KERCHI), ...Object.keys(LARGE), ...HANGAR, 'longhall', 'servicehouse', 'palehall', 'sporthall', 'washsouth', 'washnorth', 'washhut']) { const b = of(f); assert.ok(b, f); assert.notEqual(b.kind, 1, f); } });
test('every part has its floor near the ground or on another part, and a roof over its last storey', () => {
  for (const [f, q] of Object.entries({ ...KERCHI, ...LARGE })) { const m = of(f).model, c = Math.cos(m.a), s = Math.sin(m.a); for (const p of q.parts) { assert.ok(topOf(p) > p.z + 2.5, f); const G = p.ring.map(([u, v]) => d.ground(m.x + u * c - v * s, m.y + u * s + v * c)); if (p.z < q.parts[0].z + 6) { assert.ok(p.z > Math.min(...G) - 0.3, `${f}: floor ${p.z} under the ground ${Math.min(...G)}`); assert.ok(p.z < Math.max(...G) + 2.4, `${f}: floor ${p.z} over the ground ${Math.max(...G)}`); } } }
});
test('bands of glass run from end to end along the works', () => {
  const k = made('bandhouse'); let glass = 0; for (let i = 0; i < k.c.length; i += 4) glass += k.c[i + 3] === S.glass; assert.ok(glass / 4 > 100, `${glass}`);
});
test('cars fit under the roofs of the car wash, and three or more stand there', () => {
  let n = 0; for (const f of ['washsouth', 'washnorth']) { const b = of(f), m = b.model, k = made(f), R = b.bb; let low = 1e9; for (let i = 0; i < k.p.length; i += 3) if (k.c[(i / 3) * 4 + 3] === S.slat) low = Math.min(low, m.z + k.p[i + 2] - d.ground(m.x + k.p[i], m.y + k.p[i + 1])); assert.ok(low > 2.4, `${f} ${low}`); for (let i = 0; i < st.c_a.length; i++) n += st.c_xy[i * 2] > R[0] && st.c_xy[i * 2] < R[2] && st.c_xy[i * 2 + 1] > R[1] && st.c_xy[i * 2 + 1] < R[3]; } assert.ok(n >= 3, `${n}`);
});
test('the yard of the long hall and the lot stay on the ground', () => {
  for (const [x, y] of [[-42, -465], [-80, -425]]) { const own = LOOSE.filter((q) => q[0] === x && q[1] === y); assert.ok(own.length, `${x}`); for (const [, , , , hall, far] of own) { const { k } = hall.make((u, v) => d.ground(x + u, y + v)); for (let i = 0; i < k.p.length; i += 3) { const over = k.p[i + 2] - d.ground(x + k.p[i], y + k.p[i + 1]); assert.ok(over > -1.6 && over < 8, `${x} ${k.p[i]} ${k.p[i + 1]} ${over}`); assert.ok(Math.hypot(k.p[i], k.p[i + 1]) < far, `${x} reaches ${Math.hypot(k.p[i], k.p[i + 1])}`); } } }
});
test('the two houses with a raised court: one sees and walks through them, and no pane lies on a wall without its opening', async () => {
  const { HOUSE, PARTS, inside } = await import('../src/walkway/place.js');
  for (const [f, at, Y] of [['courthouse', [247.4, 690.9], HOUSE.yard], ['servicehouse', [-67, -891], 48.6]]) {
    const b = of(f), k = made(f), z = b.model.z; assert.ok(b && Math.abs(b.model.x - at[0]) < 0.01 && Math.abs(b.model.y - at[1]) < 0.01); const rooms = PARTS.filter((p) => p.k === 'room' && Math.hypot(p.a[0] - at[0], p.a[1] - at[1]) < 60); assert.equal(rooms.length, 2, f);
    // a line at the height of the chest through the middle of each way in hits no face of the model
    for (const p of rooms) for (const v of [-p.w / 2 + 0.5, 0, p.w / 2 - 0.5]) { const y = p.a[1] - at[1] + v, x0 = p.a[0] - at[0] - 1.4, x1 = p.b[0] - at[0] + 1.4; let hit = 0; for (let i = 0; i < k.i.length; i += 3) { const [A, B, C] = [0, 1, 2].map((j) => [0, 1, 2].map((e) => k.p[k.i[i + j] * 3 + e])); if (Math.max(A[0], B[0], C[0]) - Math.min(A[0], B[0], C[0]) > 0.6) continue; const x = (A[0] + B[0] + C[0]) / 3; if (x < x0 || x > x1) continue; const h = Math.max(...p.z) === Math.min(...p.z) ? p.z[0] + 1.3 - z : (Math.abs(x - p.a[0] + at[0]) < Math.abs(x - p.b[0] + at[0]) ? p.z[0] : p.z[1]) + 1.3 - z, s = (P, Q) => (Q[1] - P[1]) * (h - P[2]) - (Q[2] - P[2]) * (y - P[1]), q = [s(A, B), s(B, C), s(C, A)]; if (q.every((e) => e > 1e-6) || q.every((e) => e < -1e-6)) hit++; } assert.equal(hit, 0, `${f} ${y.toFixed(1)}`); }
    assert.ok(k.v < 45000, `${f} ${k.v}`); assert.ok(inside(at[0], at[1], Y, () => f === 'courthouse'));
  }
});
