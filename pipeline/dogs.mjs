// Writes public/data/dogs.bin.gz from src/dogs/form.js: node pipeline/dogs.mjs
import { gzipSync } from 'node:zlib'; import { writeFileSync } from 'node:fs'; import { BREEDS, buildDog } from '../src/dogs/form.js';
const head = [], blob = []; let off = 0; const put = (n, a, t) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - (b.length % 4)) % 4); head.push([n, t, off, a.length]); blob.push(b, pad); off += b.length + pad.length; };
for (const b of BREEDS) {
  const m = buildDog(b), k = b.id + '_', q = new Uint16Array(m.n * 3); for (let i = 0; i < q.length; i++) q[i] = Math.round((m.pos[i] + 1) * 32767.5); // -1 to 1 metre
  put(k + 'pos', q, 'u2'); put(k + 'nor', m.nor, 'i1'); put(k + 'col', m.col, 'u1'); put(k + 'bi', m.bi, 'u1'); put(k + 'bw', m.bw, 'u1'); put(k + 'comb', m.comb, 'i1'); put(k + 'kind', m.kind, 'u1'); put(k + 'idx', m.idx, 'u4'); put(k + 'solid', new Uint32Array([m.solid]), 'u4'); console.log(b.id, m.n, 'points', m.idx.length / 3, 'triangles');
}
let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const n = Buffer.alloc(4); n.writeUInt32LE(h.length); const out = gzipSync(Buffer.concat([n, h, ...blob]), { level: 9 }); writeFileSync(new URL('../public/data/dogs.bin.gz', import.meta.url), out); console.log(Math.round(out.length / 1024), 'KB');
