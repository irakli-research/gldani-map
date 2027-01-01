// The shapes of the district and their tree of boxes on the graphics card, shared by the Render button and the ray-traced sun shadows.
// Built once in a worker when the first of them asks, and given back when neither needs it any more (about 130 MB of graphics memory).
import * as THREE from 'three';
import { WIDE } from './scene.js';

let held = null, users = 0;
const T = (a) => { const t = new THREE.DataTexture(a, WIDE, a.length / 4 / WIDE, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.image.data = null; }; return t; };
const load = (base) => new Promise((ok, no) => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onerror = (e) => { w.terminate(); no(new Error(e.message || 'worker')); }; w.onmessage = ({ data }) => { w.terminate(); data.error ? no(new Error(data.error)) : ok({ tex: [T(data.nodes), T(data.shapes), T(data.walls)], n: data.n }); }; w.postMessage({ base }); });
/** Resolves to { tex: [nodes, shapes, walls], n }. Every take() needs its give() */
export function take(base) { users++; const p = (held ??= load(base)); p.catch(() => { if (held === p) { held = null; users = 0; } }); return p; }
export function give() { if (users > 0 && --users === 0 && held) { held.then((d) => d.tex.forEach((t) => t.dispose()), () => {}); held = null; } }
