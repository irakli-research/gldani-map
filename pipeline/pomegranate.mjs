// Works out the surface of the monument on the traffic circle (src/circle/shape.js), fine and coarse, and packs it into public/data/pomegranate.bin.gz.
import { gzipSync } from 'node:zlib'; import { writeFileSync } from 'node:fs'; import { BOX, net } from '../src/circle/shape.js';
const head = [], blob = []; let off = 0; const put = (n, a, t) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - (b.length % 4)) % 4); head.push([n, t, off, a.length]); blob.push(b, pad); off += b.length + pad.length; };
/** Each value as the step from the one k places before, which packs better */
const steps = (a, k) => a.map((v, i) => v - (i < k ? 0 : a[i - k]));
for (const [name, cell] of [['near', 0.036], ['far', 0.095]]) {
  const m = net(cell); put(`${name}_pos`, Uint16Array.from(steps(m.p.map((v, i) => Math.round(Math.min(Math.max((v - BOX[0][i % 3]) / (BOX[1][i % 3] - BOX[0][i % 3]), 0), 1) * 4095)), 3)), 'u2'); put(`${name}_nor`, Int8Array.from(m.n, (v) => Math.round(v * 127)), 'i1'); put(`${name}_open`, Uint8Array.from(m.o, (v) => Math.round(v * 255)), 'u1'); put(`${name}_what`, Uint8Array.from(m.m), 'u1'); put(`${name}_idx`, Uint16Array.from(steps(m.i, 3)), 'u2'); console.log(name, m.m.length, 'points', m.i.length / 3, 'triangles');
}
let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const n = Buffer.alloc(4); n.writeUInt32LE(h.length); const out = gzipSync(Buffer.concat([n, h, ...blob]), { level: 9 }); writeFileSync(new URL('../public/data/pomegranate.bin.gz', import.meta.url), out); console.log(Math.round(out.length / 1024), 'KB');
