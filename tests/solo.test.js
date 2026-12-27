import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { SOLO } from '../src/solo/index.js'; import { WALL } from '../src/solo/church.js'; import { clear } from '../src/solo/place.js';

const d = await board(), st = clear(await streets(d)), model = buildBuildings(d, json('blocks')), own = Object.fromEntries(Object.keys(SOLO).map((f) => [f, model.list.find((q) => q.model?.form === f)]));
/** From board metres to the axes of a model, and back */
const to = ({ x, y, a }, u, v) => { const c = Math.cos(a), s = Math.sin(a); return [(u - x) * c + (v - y) * s, (v - y) * c - (u - x) * s]; }, from = ({ x, y, a }, u, v) => { const c = Math.cos(a), s = Math.sin(a); return [x + u * c - v * s, y + u * s + v * c]; };

for (const f of Object.keys(SOLO)) test(`${f}: a whole shape on its footprint, as high as the data say`, () => {
  const b = own[f]; assert.ok(b); const m = b.model, { k, g } = SOLO[f].make((u, v) => { const [x, y] = from(m, u, v); return d.ground(x, y) - m.z; });
  for (const q of [k, g]) if (q) { for (const a of [q.p, q.n, q.u]) assert.ok(a.every(Number.isFinite)); assert.ok(q.v < 65536 && q.i.length % 3 === 0 && q.i.every((i) => i < q.v)); } assert.ok(k.v > 200);
  const R = b.rings[0].map(([x, y]) => to(m, x, y)), U = R.map((p) => p[0]), V = R.map((p) => p[1]), box = [Math.min(...U), Math.min(...V), Math.max(...U), Math.max(...V)]; let hi = 0; for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60; j++) hi = Math.max(hi, SOLO[f].top(box[0] + ((box[2] - box[0]) * i) / 60, box[1] + ((box[3] - box[1]) * j) / 60));
  const tall = Math.max(...Array.from({ length: k.p.length / 3 }, (_, i) => k.p[i * 3 + 2])); assert.ok(Math.abs(hi - tall) < 2.6, `${hi} and ${tall}`); assert.ok(Math.abs(b.top - m.z - tall) < 2.6, `${b.top - m.z} and ${tall}`);
});
test('trees and street furniture keep out of these buildings', () => {
  const in_ = (x, y) => { const b = model.grid.at(x, y); return b?.model && b.model.form in SOLO ? b.model.form : null; };
  for (let i = 0; i < st.bin.v_k.length; i++) if (st.bin.v_h[i]) assert.equal(in_(st.v_xy[i * 2], st.v_xy[i * 2 + 1]), null, `tree ${st.v_xy[i * 2]} ${st.v_xy[i * 2 + 1]}`);
  for (let i = 0; i < st.bin.f_k.length; i++) assert.equal(in_(st.f_xy[i * 2], st.f_xy[i * 2 + 1]), null, `post ${st.f_xy[i * 2]} ${st.f_xy[i * 2 + 1]}`);
});
test('the wall of the church stands beside the pavement, not on the road', () => { for (const [x, y] of WALL.long) { assert.ok(x > -110 && x < -100, `${x}`); assert.equal(model.grid.at(x, y - 1) ?? null, null); } });
