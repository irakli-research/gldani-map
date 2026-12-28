// Road signs, billboards, traffic lights and lamps of the two avenues.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, streets } from './node-data.js'; import { HUNG, LOOSE, ROWS } from '../src/rows/index.js'; import { SIGNS } from '../src/rows/roadsigns.js'; import { LAMPED, LAMPS, LIGHTS, onLanes } from '../src/rows/avenueplace.js'; import { kerbs } from '../src/rows/place.js'; import { FURNITURE } from '../src/world/models.js';
const d = await board(), S = d.signals, st = kerbs(await streets(d));
test('the pieces of the road signs stay within the reach they are drawn with and hang between the ground and the lamps', () => {
  for (const [x, y, z, a, hall, far] of LOOSE.slice(0, SIGNS.length)) {
    const at = d.ground(x, y), { k } = hall.make((u, v) => d.ground(x + u, y + v)); let top = 0; assert.equal(z, 0); assert.equal(a, 0); assert.ok(k.v > 300 && k.v < 9000, `${k.v}`);
    for (let i = 0; i < k.p.length; i += 3) { const [u, v, h] = [k.p[i], k.p[i + 1], k.p[i + 2]], over = h - d.ground(x + u, y + v); assert.ok(Math.hypot(u, v, h - at) < far, `${x} ${y}: ${u} ${v} ${h - at}`); assert.ok(over > -0.6 && over < 11.2, `${x + u} ${y + v} ${over}`); top = Math.max(top, over); }
    assert.ok(top > 3.5, `${top}`);
  }
});
test('they take their looks from sheets that buildings use, so they need no drawing of their own', () => {
  const used = new Set([...Object.values(ROWS), ...Object.values(HUNG).flat().map((q) => q[4])].map((h) => h.paint)); for (const q of LOOSE) assert.ok(used.has(q[4].paint));
});
test('every light of the avenues belongs to a crossing of the map and none stands on the lanes', () => {
  for (const [x, y, ...poles] of LIGHTS) {
    const i = S.findIndex((s) => Math.hypot(s[0] - x, s[1] - y) < 1); assert.ok(i >= 0, `${x} ${y}`); const [, , a, w] = S[i], c = Math.cos(a), s = Math.sin(a); assert.ok(poles.length);
    for (const [form, px, py, turn] of poles) { assert.ok(FURNITURE[form], form); if (turn !== undefined) { /* faces a side street, so it stands at the mouth of that street */ assert.ok(Math.hypot(px - x, py - y) < 16, `${form} ${px} ${py}`); continue; } const v = (py - y) * c - (px - x) * s, u = (px - x) * c + (py - y) * s; assert.ok(Math.abs(v) > w / 2 - 2.2 && Math.abs(v) < w / 2 + 3.5 && Math.abs(u) < 19, `${form} ${px} ${py}: ${u.toFixed(1)} ${v.toFixed(1)}`); }
  }
});
test('lights set by rule leave the lanes of the other crossings free', () => {
  let out = 0; S.forEach(([x, y, a, w], i) => { for (const k of [0, 1]) { const q = a + k * Math.PI, r = w / 2 + 0.7; if (onLanes(S, i, x + Math.sin(q) * r - Math.cos(q) * 2.4, y - Math.cos(q) * r - Math.sin(q) * 2.4)) out++; } }); assert.ok(out > 10 && out < S.length * 0.6, `${out}`);
});
test('the avenues have one row of lamps north of the footbridge', () => {
  const lamp = st.furn.indexOf('lamp'), L = []; for (let i = 0; i < st.bin.f_k.length; i++) if (st.bin.f_k[i] === lamp) L.push([st.f_xy[i * 2], st.f_xy[i * 2 + 1]]);
  for (const b of LAMPED) for (const [x, y] of L) if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) assert.ok(LAMPS.some((q) => Math.hypot(q[0] - x, q[1] - y) < 0.1), `${x} ${y}`);
  for (const [x, y] of LAMPS) assert.ok(L.some((q) => Math.hypot(q[0] - x, q[1] - y) < 0.1));
});
