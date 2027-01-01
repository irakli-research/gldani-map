// Parked cars that stand in the way of the traffic are taken off the street: run after streets.py and traffic.py.
// Goes over every lane, then lets cars drive for a while to see the turns, and adds to c_off in ways.bin.gz
import { readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib';
import { unpack } from '../src/data.js'; import { hash } from '../src/util.js'; import { network } from '../src/traffic/net.js'; import { Flow } from '../src/traffic/flow.js'; import { board } from '../tests/node-data.js';
const at = (f) => new URL(`../public/data/${f}`, import.meta.url), raw = (f) => { const b = gunzipSync(readFileSync(at(f))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const buf = raw('ways.bin.gz'), ways = unpack(buf), st = unpack(raw('streets.bin.gz')), d = await board(), { meta } = d;
const off = new Set(ways.c_off), before = off.size, cell = new Map(), key = (x, y) => Math.floor(x / 12) * 4096 + Math.floor(y / 12);
for (let i = 0; i < st.c_a.length; i++) { const x = st.c_xy[i * 2] / 16 + meta.x0, y = st.c_xy[i * 2 + 1] / 16 + meta.y0, k = key(x, y); cell.has(k) || cell.set(k, []); cell.get(k).push({ i, x, y, a: (st.c_a[i] / 65535) * Math.PI * 2, L: 4.5, w: 1.8 }); }
/** How far two cars are inside each other */
const inside = (a, b) => { let m = 1e9; for (const q of [a.a, a.a + Math.PI / 2, b.a, b.a + Math.PI / 2]) { const c = Math.cos(q), s = Math.sin(q), e = (o) => (Math.abs(Math.cos(o.a) * c + Math.sin(o.a) * s) * o.L) / 2 + (Math.abs(Math.cos(o.a) * s - Math.sin(o.a) * c) * o.w) / 2; m = Math.min(m, e(a) + e(b) - Math.abs((a.x - b.x) * c + (a.y - b.y) * s)); } return m; };
const clear = (o, most = 0.12) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of cell.get(key(o.x + a * 12, o.y + b * 12)) || []) if (!off.has(q.i) && inside(o, q) > most) off.add(q.i); };
/** The rule of tests/traffic.test.js: a car that stands askew beside a lane needs more room */
const beside = (p) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of cell.get(key(p.x + a * 12, p.y + b * 12)) || []) { const dx = q.x - p.x, dy = q.y - p.y, c = Math.cos(p.a), s = Math.sin(p.a); if (Math.abs(dx * c + dy * s) < 3.6 && Math.abs(dy * c - dx * s) < 1.6 + Math.abs(Math.sin(q.a - p.a)) * 1.2) off.add(q.i); } };
let n = 0; const flow = new Flow(network(ways, meta, d.signals, d.cross), () => hash(++n));
for (const s of flow.net.segs) for (let q = 0; q <= s.len; q += 1) { const p = s.at(q); clear({ x: p.x, y: p.y, a: p.a, L: 4.6, w: 1.95 }); beside(p); }
const lanes = off.size, WIDE = { van: 2, box: 2.2, tip: 2.5, rig: 2.5 }; for (let k = 0; k < 6; k++) { flow.fill(620); for (let i = 0; i < 2400; i++) { flow.step(0.25); for (const c of flow.cars) { const p = flow.pose(c); clear({ x: p.x, y: p.y, a: p.a, L: Math.min(c.K.L, 8), w: WIDE[c.kind] || 1.88 }); } } }
// two cars that stand in one another (a bend of the street can bring them together): the later one goes
const points = (o) => [-1.6, 0, 1.6].map((t) => [o.x + Math.cos(o.a) * t, o.y + Math.sin(o.a) * t]);
for (const o of [...cell.values()].flat()) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of cell.get(key(o.x + a * 12, o.y + b * 12)) || []) if (q.i > o.i && !off.has(o.i) && !off.has(q.i) && points(o).some((m) => points(q).some((n) => Math.hypot(m[0] - n[0], m[1] - n[1]) < 1.3))) off.add(q.i);
const N = new DataView(buf).getUint32(0, true), head = JSON.parse(Buffer.from(buf, 4, N)), TYPE = { u1: Uint8Array, '<u2': Uint16Array, u2: Uint16Array }, blob = []; let o = 0; ways.c_off = Uint16Array.from([...off].sort((a, b) => a - b));
for (const h of head) { const a = ways[h[0]]; h[2] = o; h[3] = a.length; const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((8 - (b.length % 8)) % 8); blob.push(b, pad); o += b.length + pad.length; }
let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length); writeFileSync(at('ways.bin.gz'), gzipSync(Buffer.concat([l, h, ...blob]), { level: 9 })); console.log('in the way before', before, 'on the lanes', lanes, 'in all', off.size, 'of', st.c_a.length);
