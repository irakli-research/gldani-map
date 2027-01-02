import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { HUNG, ROWS } from '../src/rows/index.js'; import { wide } from '../src/rows/street.js'; import { RAILS, avenue, kerbs } from '../src/rows/place.js'; import { ANGEL, CAFES, CREST, CROSSING, EAST, FUN, HILLS, JABIDZE, LAKE, MARKET, PARK, NORTH, PLANES, PLAZA, SKY, SOUTH, TEMKA, UPPER, WEST, WHITE } from '../src/rows/sheet.js'; import { MALLS } from '../src/mall/index.js'; import { VEKUA } from '../src/vekua/index.js'; import { SOLO } from '../src/solo/index.js'; import { LOOKS } from '../src/world/looks.js'; import { clear } from '../src/solo/place.js';

const d = await board(), st = avenue(kerbs(clear(await streets(d)))), model = buildBuildings(d, json('blocks')), own = Object.fromEntries(Object.keys(ROWS).map((f) => [f, model.list.find((q) => q.model?.form === f)]));
const to = ({ x, y, a }, u, v) => { const c = Math.cos(a), s = Math.sin(a); return [(u - x) * c + (v - y) * s, (v - y) * c - (u - x) * s]; }, from = ({ x, y, a }, u, v) => { const c = Math.cos(a), s = Math.sin(a); return [x + u * c - v * s, y + u * s + v * c]; };

/** Metres that lamp boards, umbrellas, planters and kiosks stand before these buildings */
const FRONT = { school136: 7, servicehouse: 6, redband: 7, blackfront: 5, foodhouse: 8, bays: 5, bentrow: 7, clinic: 8, cafes: 10, glassrow: 9, flaremarket: 13, lowterrace: 5, skyplaza: 5, redterrace: 7, stallrow: 7, bandhouse: 9 };
/** The yard of the cafés to the south of their house; the stair tower behind the white house */
const LEFT = { cafes: 21, longyellow: 11 }, BACK = { slatshops: 23 /* the wall along the bank */, yellowframe: 10, loggias: 7, long25: 6 /* huts that were built on */, carwash: 13, bridgehall: 25 /* the covered bridge */ },
  /** The walls and poles that go on beyond the end of the row */
  END = { stallrow: 12, curtainhouse: 9, tyreshop: 17 },
  /** Metres that a billboard stands above the roof */
  SIGN = { clinic: 7.3, longboard: 4.2, bluecorner: 4.7 };
for (const f of Object.keys(ROWS)) test(`${f}: a whole shape on its footprint, as high as the data say`, () => {
  const b = own[f]; assert.ok(b); assert.equal(LOOKS[b.osm], undefined, 'a front by rule would hide the model'); const m = b.model, { k } = ROWS[f].make((u, v) => { const [x, y] = from(m, u, v); return d.ground(x, y) - m.z; });
  for (const a of [k.p, k.n, k.u]) assert.ok(a.every(Number.isFinite)); assert.ok(k.v > 200 && k.v < 65536 && k.i.length % 3 === 0 && k.i.every((i) => i < k.v));
  const R = b.rings[0].map(([x, y]) => to(m, x, y)), U = R.map((p) => p[0]), V = R.map((p) => p[1]), at = (e) => Array.from({ length: k.p.length / 3 }, (_, i) => k.p[i * 3 + e]), tall = Math.max(...at(2)); const roof = tall - (SIGN[f] ?? 0); assert.ok(Math.abs(b.top - m.z - roof) < 2.6, `${b.top - m.z} and ${roof}`);
  let hi = 0; for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) hi = Math.max(hi, ROWS[f].top(Math.min(...U) + ((Math.max(...U) - Math.min(...U)) * i) / 40, Math.min(...V) + ((Math.max(...V) - Math.min(...V)) * j) / 40)); assert.ok(Math.abs(hi - roof) < 2.6, `${hi} and ${roof}`);
  const X = at(0), Y = at(1); assert.ok(Math.min(...X) > Math.min(...U) - (LEFT[f] ?? 9) && Math.max(...X) < Math.max(...U) + (END[f] ?? 8) && Math.min(...Y) > Math.min(...V) - (FRONT[f] ?? 4) && Math.max(...Y) < Math.max(...V) + (BACK[f] ?? 4), `${[Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)].map((v) => v.toFixed(1))} on ${[Math.min(...U), Math.max(...U), Math.min(...V), Math.max(...V)].map((v) => v.toFixed(1))}`);
});
test('no other building has a form of the same name', () => { for (const f of Object.keys(ROWS)) for (const o of [MALLS, VEKUA, SOLO]) assert.ok(!(f in o), f); });
test('the boards find room on their sheets, and every one can be painted', () => {
  globalThis.Path2D ??= class {}; const g = new Proxy({}, { get: (_, k) => k === 'measureText' ? (t) => ({ actualBoundingBoxAscent: 70, actualBoundingBoxDescent: 10, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 60 * t.length }) : () => ({ addColorStop() {} }), set: () => true });
  for (const p of [WHITE, WEST, CROSSING, EAST, PLAZA, CAFES, NORTH, PLANES, SKY, UPPER, JABIDZE, LAKE, HILLS, TEMKA, CREST, SOUTH, MARKET, FUN, ANGEL]) { assert.ok(p.used > 0.1 && p.used <= 1, `${p.used}`); p.paint(() => ({ getContext: () => g }), 0.5); }
});
test('railings stand where the photographs have them, trees and posts keep out of the buildings', () => {
  const rail = st.furn.indexOf('rail'), B = st.bin; let n = 0; for (let i = 0; i < B.f_k.length; i++) if (B.f_k[i] === rail) n += RAILS.some(([a, b, c, e]) => { const x = st.f_xy[i * 2], y = st.f_xy[i * 2 + 1]; return Math.abs(x - (a + ((c - a) * (y - b)) / (e - b))) < 0.05 && y > b - 0.1 && y < e + 0.1; });
  const sum = RAILS.reduce((s, [a, b, c, e]) => s + Math.hypot(c - a, e - b), 0); assert.ok(Math.abs(n * 2 - sum) < RAILS.length * 2, `${n * 2} m of ${sum}`);
  const in_ = (x, y) => { const b = model.grid.at(x, y); return b?.model && b.model.form in ROWS ? b.model.form : null; }, OPEN = ['bluevault'] /* a roof on posts over the outdoor gym */, bad = [];
  for (let i = 0; i < B.v_k.length; i++) if (B.v_h[i] && in_(st.v_xy[i * 2], st.v_xy[i * 2 + 1])) bad.push(`tree ${st.v_xy[i * 2]} ${st.v_xy[i * 2 + 1]}`);
  for (let i = 0; i < B.f_k.length; i++) if (st.furn[B.f_k[i]] !== 'terminal' /* those mapped indoors get no body, src/world/machines.js */ && !OPEN.includes(in_(st.f_xy[i * 2], st.f_xy[i * 2 + 1])) && in_(st.f_xy[i * 2], st.f_xy[i * 2 + 1])) bad.push(`${st.furn[B.f_k[i]]} ${st.f_xy[i * 2]} ${st.f_xy[i * 2 + 1]}`); assert.deepEqual(bad, []);
});

test('pieces hung on ordinary buildings belong to a building of the board and stand on the ground', () => {
  const TALL = { 1346065238: 20, 1346061300: 12, 190556286: 18, 74156612: 16, 293014466: 24, 1342982880: 52, 1061630092: 54, 836413575: 36, 836413577: 36, 836413569: 36, 476042084: 36, 64963307: 36 }; /* the mast by City Mall, the letters on a roof, the steel tower of the amusement park, downpipes of a school, a whole end wall, posts before a whole wall, the thin piers of a tower, rooms built on the ends of blocks */ for (const [way, list] of Object.entries(HUNG)) { const b = model.list.find((q) => q.osm === +way); assert.ok(b, way);
    for (const [x, y, z, a, hall, far] of list) { const { k } = hall.make((u, v) => d.ground(x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)) - z), n = k.p.length / 3; assert.ok(n > 100, way); assert.ok(k.p.every(Number.isFinite), way);
      for (let i = 0; i < n; i++) { const u = k.p[i * 3], v = k.p[i * 3 + 1], g = d.ground(x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)); assert.ok(z + k.p[i * 3 + 2] > g - 5 && z + k.p[i * 3 + 2] < g + (TALL[way] ?? 11), `${way} ${u} ${v}`); if (far) assert.ok(Math.hypot(u, v) < far, `${way} reaches ${Math.hypot(u, v)}`); } } }
});

test('the upper street is widened evenly: nothing changes places, nothing moves away from it', () => {
  for (let x = 420; x < 800; x += 5) { let last = -1e9; for (let y = 1050; y < 1105; y += 0.25) { const w = wide(x, y); assert.ok(w >= last - 1e-9, `${x} ${y}`); assert.ok(Math.abs(w - y) < 6); last = w; } assert.equal(wide(x, 1054), 1054); assert.equal(wide(x, 1101), 1101); }
  assert.ok(wide(660, 1084.9) - wide(660, 1077.8) > 9.5); assert.equal(wide(200, 1080), 1080);
});
test('Jabidze street is widened to the south by a lane for parked cars, and to the south only', () => {
  for (let x = 315; x < 760; x += 5) { let last = -1e9; for (let y = 376; y < 412; y += 0.25) { const w = wide(x, y); assert.ok(w >= last - 1e-9, `${x} ${y}`); assert.ok(w <= y + 1e-9 && y - w < 3.2, `${x} ${y} ${w}`); last = w; } assert.equal(wide(x, 380), 380); assert.equal(wide(x, 410), 410); }
  assert.ok(wide(560, 403.3) - wide(560, 396.1) > 9.8); for (const x of [380, 560, 700]) assert.ok(Math.abs(wide(x, 388) - 388) < 1.8);
});
test('along Jabidze street no tree stands on the road, and none in a building or in the row of parked cars', () => {
  const B = st.bin, bad = []; for (let i = 0; i < B.v_k.length; i++) { const x = st.v_xy[i * 2], y = st.v_xy[i * 2 + 1]; if (!B.v_h[i] || x < 348 || x > 738 || y < 380 || y > 412) continue; if ((y > 393.2 && y < 403.4) || model.grid.at(x, y)) bad.push(`${x} ${y}`); } assert.deepEqual(bad, []);
});
