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
