// What the maps over the ground need from the full 3D view: textures and ribbons.
import * as THREE from 'three';
import { Ribbon } from '../world/overlay.js';

export const kit = {
  /** A canvas as a texture; was: the one it takes the place of */
  picture(cv, was) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; was?.dispose(); return t; },
  /** A grid of values from 0 to 255 */
  grid(a, cols, rows) { const t = new THREE.DataTexture(a, cols, rows, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; },
  ribbon: (w, d) => new Ribbon(w.e, d.ground),
};
