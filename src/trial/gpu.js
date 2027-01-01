// Trial page: the same district drawn by the new foundation (WebGPU through three's WebGPURenderer, shaders written as nodes and WGSL).
import * as THREE from 'three/webgpu';
import { wgslFn, texture, uniform, attribute, positionWorld, frontFacing, normalize, select, vec4 } from 'three/tsl';
import { WGSL_SHADE, WGSL_LIT, WGSL_PIXEL, WIDE } from './light.js';

export async function makeGPU(canvas, M) {
  if (!navigator.gpu) throw new Error('This browser has no WebGPU');
  const r = new THREE.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); await r.init(); if (!r.backend.isWebGPUBackend) throw new Error('WebGPU did not start in this browser');
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
  const T = (a) => { const t = new THREE.DataTexture(a, WIDE, a.length / 4 / WIDE, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }, tex = [T(M.nodes), T(M.shapes)];
  const uCam = uniform(new THREE.Vector3()), uSun = uniform(new THREE.Vector3(0, 0, 1)), uRT = uniform(0);
  const shade = wgslFn(WGSL_SHADE), lit = wgslFn(WGSL_LIT), pixel = wgslFn(WGSL_PIXEL, [shade, lit]);
  const n0 = normalize(attribute('aN', 'vec4').xyz), n = select(frontFacing, n0, n0.negate());
  const mat = new THREE.NodeMaterial(); mat.side = THREE.DoubleSide; mat.lights = false; mat.fog = false;
  mat.fragmentNode = vec4(pixel({ nodes: texture(tex[0]), shapes: texture(tex[1]), alb: attribute('aC', 'vec4').xyz, n, p: positionWorld, cam: uCam, sun: uSun, rt: uRT }), 1);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), geos = []; scene.background = new THREE.Color(0.62, 0.7, 0.82).convertLinearToSRGB(); scene.matrixWorldAutoUpdate = false;
  for (const q of M.list) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.p, 3)); g.setAttribute('aN', new THREE.BufferAttribute(q.n, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(q.c, 4, true)); g.computeBoundingSphere(); geos.push(g); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; scene.add(m); }
  await r.compileAsync(scene, cam); const info = r.backend.device?.adapterInfo || (await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }))?.info || {};
  return {
    name: 'WebGPU', card: [info.vendor, info.architecture, info.device, info.description].filter(Boolean).join(' ') || 'unknown',
    size(w, h, dpr) { r.setPixelRatio(dpr); r.setSize(w, h, false); },
    render(P, sun, rt) { cam.position.copy(P.position); cam.quaternion.copy(P.quaternion); if (cam.aspect !== P.aspect || cam.fov !== P.fov) { cam.fov = P.fov; cam.aspect = P.aspect; cam.near = P.near; cam.far = P.far; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); uCam.value.copy(P.position); uSun.value.copy(sun); uRT.value = rt ? 1 : 0; r.render(scene, cam); return r.info.render.drawCalls; },
    /** Waits until the card has drawn everything sent so far */
    finish() { return r.backend.device.queue.onSubmittedWorkDone(); },
    pixels() { const v = new THREE.Vector2(); r.getDrawingBufferSize(v); return [v.x, v.y]; },
    dispose() { for (const g of geos) g.dispose(); for (const t of tex) t.dispose(); mat.dispose(); r.dispose(); },
  };
}
