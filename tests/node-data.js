// Loads the packed data from disk for tests.
import fs from 'node:fs'; import zlib from 'node:zlib'; import { unpack, undelta } from '../src/data.js';
const read = (n) => { const u = zlib.gunzipSync(fs.readFileSync(new URL(`../public/data/${n}.bin.gz`, import.meta.url))); return unpack(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)); }, json = (n) => JSON.parse(fs.readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
export function board() {
  const bin = read('gldani'), s = json('gldani'), { nx, ny, x0, y0 } = s.meta, z = undelta(bin.z, nx, 0.01);
  const ground = (x, y) => { const u = Math.min(Math.max((x - x0) / 10, 0), nx - 1.001), v = Math.min(Math.max((y - y0) / 10, 0), ny - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i; return (z[k] * (1 - a) + z[k + 1] * a) * (1 - b) + (z[k + nx] * (1 - a) + z[k + nx + 1] * a) * b; };
  return { ...s, bin, z, ground };
}
export function hydro() { const bin = read('hydro'), m = json('hydro'); return { ...m, bed: undelta(bin.z, m.nx, 0.01), cls: bin.cls, aux: bin.aux }; }
