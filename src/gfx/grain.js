// What asphalt, grass, soil, concrete, plaster and bark look like from a metre away: photographed materials (pipeline/grain.py) as the layers of one texture.
// Layer 0 is the tileable noise of old, so that no material needs one more texture unit than before: the ground already uses all sixteen that a browser promises.
import * as THREE from 'three';
import { U, tier } from './common.js';

const LAYERS = 9;

function blend(n, noise, m) { // the noise as the graphics card itself would read it at this size
  const d = new Uint8Array(n * n * 4 * LAYERS).fill(128), k = m / n;
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
    const u = (x + 0.5) * k - 0.5, v = (y + 0.5) * k - 0.5, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, a = (((j + m) % m) * m + ((i + m) % m)) * 4, b = (((j + m) % m) * m + ((i + 1) % m)) * 4, c = (((j + 1) % m) * m + ((i + m) % m)) * 4, e = (((j + 1) % m) * m + ((i + 1) % m)) * 4;
    for (let q = 0; q < 4; q++) d[o + q] = (noise[a + q] * (1 - s) + noise[b + q] * s) * (1 - t) + (noise[c + q] * (1 - s) + noise[e + q] * s) * t + 0.5;
  }
  return d;
}
function texture(d, n) { const t = new THREE.DataArrayTexture(d, n, n, LAYERS); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }
const rest = () => new Promise((r) => setTimeout(r)), STRIPS = 8;

/** Everything starts with flat grain; the photographed one takes its place when it has come */
export class Grain {
  constructor(r, noise) { this.r = r; this.noise = noise.image.data; this.m = noise.image.width; U.uGrain.value = texture(blend(this.m, this.noise, this.m), this.m); this.on = false; }
  load(base = './data/') {
    if (tier.lean || tier.level < 1 || typeof createImageBitmap === 'undefined') return Promise.resolve(); return (this.wait ??= this.fetch(base).catch((e) => { this.wait = null; console.warn('grain', e.message); }));
  }
  /** Layer after layer and strip after strip, so that no picture of the map waits for it */
  async fetch(base) {
    const n = tier.level > 1 ? 1024 : 512, w = n * 2, h = n / STRIPS, bmps = await Promise.all(Array.from({ length: LAYERS - 1 }, (_, i) => fetch(`${base}grain/${i + 1}.webp`).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.blob(); }).then((b) => createImageBitmap(b, { resizeWidth: w, resizeHeight: w, resizeQuality: 'medium' }))));
    const c = document.createElement('canvas'); c.width = w; c.height = h * 2; const g = c.getContext('2d', { willReadFrequently: true }), d = blend(n, this.noise, this.m); await rest(); const t = texture(d, n); t.addLayerUpdate(0); this.r.initTexture(t); await rest(); // (switching generateMipmaps in between would make three start a new texture)
    for (let l = 1; l < LAYERS; l++) {
      const b = bmps[l - 1]; for (let q = 0; q < STRIPS; q++) { // a strip of the two upper pictures and the one of the two lower ones
        g.drawImage(b, 0, q * h, w, h, 0, 0, w, h); g.drawImage(b, 0, n + q * h, w, h, 0, h, w, h); const s = g.getImageData(0, 0, w, h * 2).data;
        for (let y = 0; y < h; y++) { let o = (l * n + (n - 1 - q * h - y)) * n * 4, a = y * w * 4, e = (y + h) * w * 4; /* the first line of a picture is its top */ for (let x = 0; x < n; x++, a += 4, e += 4, o += 4) { d[o] = s[a]; d[o + 1] = s[a + n * 4]; d[o + 2] = s[e]; d[o + 3] = s[e + n * 4]; } } await rest();
      }
      b.close(); t.addLayerUpdate(l); t.needsUpdate = true; this.r.initTexture(t); await rest();
    }
    const old = U.uGrain.value; U.uGrain.value = t; t.image.data = null; this.on = true; old.dispose(); this.noise = null; this.changed?.();
  }
}
