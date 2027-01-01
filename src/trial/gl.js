// Trial page: the district drawn by today's foundation (WebGL 2 through three's WebGLRenderer, as the map does).
import * as THREE from 'three';
import { GLSL, WIDE } from './light.js';

export async function makeGL(canvas, M) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), gl = r.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const T = (a) => { const t = new THREE.DataTexture(a, WIDE, a.length / 4 / WIDE, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }, tex = [T(M.nodes), T(M.shapes)];
  const u = { uNodes: { value: tex[0] }, uShapes: { value: tex[1] }, uCam: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uRT: { value: 0 } };
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `in vec3 position; in vec4 aN, aC; uniform mat4 projectionMatrix, viewMatrix; out vec3 vP, vN, vC; void main(){ vP = position; vN = aN.xyz; vC = aC.rgb; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D uNodes, uShapes; uniform vec3 uCam, uSun; uniform float uRT; in vec3 vP, vN, vC; out vec4 o; ${GLSL}
void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float sh = 1.; if (uRT > .5) { sh = 0.; if (dot(n,uSun) > 0.) sh = sunShade(vP+n*.05+uSun*.02, uSun); } o = vec4(lit(pow(vC,vec3(2.2)), n, vP, uCam, uSun, sh), 1.); }` });
  const one = new Uint8Array(4), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), geos = []; scene.background = new THREE.Color(0.62, 0.7, 0.82).convertLinearToSRGB(); scene.matrixWorldAutoUpdate = false;
  for (const q of M.list) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.p, 3)); g.setAttribute('aN', new THREE.BufferAttribute(q.n, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(q.c, 4, true)); g.computeBoundingSphere(); geos.push(g); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; scene.add(m); }
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.compile(scene, cam);
  return {
    name: 'WebGL 2', card: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    size(w, h, dpr) { r.setPixelRatio(dpr); r.setSize(w, h, false); },
    render(P, sun, rt) { cam.position.copy(P.position); cam.quaternion.copy(P.quaternion); if (cam.aspect !== P.aspect || cam.fov !== P.fov) { cam.fov = P.fov; cam.aspect = P.aspect; cam.near = P.near; cam.far = P.far; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); u.uCam.value.copy(P.position); u.uSun.value.copy(sun); u.uRT.value = rt ? 1 : 0; r.render(scene, cam); return r.info.render.calls; },
    /** Waits until the card has drawn everything sent so far */
    finish() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); return null; },
    pixels() { const v = new THREE.Vector2(); r.getDrawingBufferSize(v); return [v.x, v.y]; },
    dispose() { for (const g of geos) g.dispose(); for (const t of tex) t.dispose(); mat.dispose(); r.dispose(); r.forceContextLoss(); },
  };
}
