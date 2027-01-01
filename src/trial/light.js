// Trial page: the same light in both shading languages. The sun's shadow is found by following a ray through the tree of boxes
// (as the render does, src/path/shaders.js), so it is sharp at any distance and needs no shadow map.
/** Width of the textures that hold shapes and nodes, as in src/path/scene.js (not imported, so that the page does not load the whole world for one number) */
export const WIDE = 4096, DEEP = 34, ROW = Math.floor(WIDE / 3);
/** Light that a crown lets through per metre (summer leaves) */
const DENSE = '0.55', EVER = '1.1';

export const GLSL = /* glsl */ `
vec2 slab(vec3 lo, vec3 hi, vec3 o, vec3 i){ vec3 a = (lo-o)*i, b = (hi-o)*i, s = min(a,b), e = max(a,b); return vec2(max(max(s.x,s.y),s.z), min(min(e.x,e.y),e.z)); }
/** Share of the sun that reaches o along d: 0 behind a wall, in between behind crowns */
float sunShade(vec3 o, vec3 d){
  vec3 inv = 1./(d+vec3(equal(d,vec3(0.)))*1e-9); int stack[${DEEP}]; int top = 0, at = 0; float T = 1.;
  for (int guard = 0; guard < 500; guard++) {
    if (at >= 0) { ivec2 c = ivec2((at*4)%${WIDE}, (at*4)/${WIDE}); vec4 a = texelFetch(uNodes,c,0), b = texelFetch(uNodes,c+ivec2(1,0),0), e = texelFetch(uNodes,c+ivec2(2,0),0), f = texelFetch(uNodes,c+ivec2(3,0),0); vec2 p = slab(a.xyz,b.xyz,o,inv), q = slab(e.xyz,f.xyz,o,inv); bool P = p.x <= p.y && p.y > 0., Q = q.x <= q.y && q.y > 0.; int l = int(a.w), r = int(e.w);
      if (P && Q) { bool s = p.x <= q.x; at = s ? l : r; if (top < ${DEEP}) stack[top++] = s ? r : l; continue; } if (P) { at = l; continue; } if (Q) { at = r; continue; } }
    else { int v = -at-1, m = v&7, s = v >> 3;
      for (int i = 0; i < m; i++) { int j = s+i; ivec2 c = ivec2((j%${ROW})*3, j/${ROW}); vec4 A = texelFetch(uShapes,c,0), B = texelFetch(uShapes,c+ivec2(1,0),0), C = texelFetch(uShapes,c+ivec2(2,0),0); int k = int(A.w);
        if (k < 4) { vec3 g = cross(B.xyz,C.xyz); float den = dot(d,g); if (k != 1 && den >= 0.) continue; if (abs(den) < 1e-9) continue; vec3 w = o-A.xyz; float t = -dot(w,g)/den; if (t <= 0.) continue; vec3 q = cross(d,w); float x = dot(C.xyz,q)/den, y = -dot(B.xyz,q)/den; if (x < 0. || y < 0. || x+y > 1.) continue; return 0.; }
        else if (k == 4) { vec3 w = o-A.xyz; vec3 lo = vec3(w.x*C.x+w.y*C.y, w.y*C.x-w.x*C.y, w.z), ld = vec3(d.x*C.x+d.y*C.y, d.y*C.x-d.x*C.y, d.z), li = 1./(ld+vec3(equal(ld,vec3(0.)))*1e-9); vec2 t = slab(-B.xyz,B.xyz,lo,li); if (t.x > t.y || t.x <= 0.) continue; return 0.; }
        else { vec3 sc = vec3(1./B.x,1./B.x,1./B.y), w = (o-A.xyz)*sc, e = d*sc; float a = dot(e,e), b = dot(w,e), q = b*b-a*(dot(w,w)-1.); if (q <= 0.) continue; q = sqrt(q); float t0 = max((-b-q)/a,0.), t1 = (-b+q)/a; if (t1 <= t0) continue; int kk = int(C.w); T *= exp(-(t1-t0)*(kk == 2 || kk == 3 || kk == 6 || kk == 8 ? ${EVER} : ${DENSE})); if (T < .03) return 0.; } } }
    if (top == 0) break; at = stack[--top]; }
  return T;
}
/** alb: colour of the thing, n: its normal, p: where, cam: the eye, sun: direction to the sun, sh: share of the sun that arrives */
vec3 lit(vec3 alb, vec3 n, vec3 p, vec3 cam, vec3 sun, float sh){
  float nl = max(dot(n,sun),0.); vec3 sunCol = vec3(1.,.93,.82)*3.1*smoothstep(-.02,.12,sun.z), sky = mix(vec3(.16,.15,.14), vec3(.42,.52,.70), n.z*.5+.5)*(.35+.65*smoothstep(-.1,.3,sun.z));
  vec3 c = alb*(sunCol*nl*sh+sky); float f = 1.-exp(-distance(p,cam)*1.1e-4); c = mix(c, vec3(.62,.70,.82)*(.3+.7*smoothstep(-.1,.3,sun.z)), f);
  c *= .62; c = c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.), vec3(1./2.2));
}`;

export const WGSL_SHADE = /* wgsl */ `
fn sunShade(nodes: texture_2d<f32>, shapes: texture_2d<f32>, o: vec3f, d: vec3f) -> f32 {
  let inv = 1. / (d + vec3f(d == vec3f(0.)) * 1e-9); var stack: array<i32, ${DEEP}>; var top = 0; var at = 0; var T = 1.;
  for (var guard = 0; guard < 500; guard++) {
    var pop = true;
    if (at >= 0) { let c = vec2i((at * 4) % ${WIDE}, (at * 4) / ${WIDE}); let a = textureLoad(nodes, c, 0); let b = textureLoad(nodes, c + vec2i(1, 0), 0); let e = textureLoad(nodes, c + vec2i(2, 0), 0); let f = textureLoad(nodes, c + vec2i(3, 0), 0);
      let a0 = (a.xyz - o) * inv; let b0 = (b.xyz - o) * inv; let s0 = min(a0, b0); let e0 = max(a0, b0); let pn = max(max(s0.x, s0.y), s0.z); let pf = min(min(e0.x, e0.y), e0.z);
      let a1 = (e.xyz - o) * inv; let b1 = (f.xyz - o) * inv; let s1 = min(a1, b1); let e1 = max(a1, b1); let qn = max(max(s1.x, s1.y), s1.z); let qf = min(min(e1.x, e1.y), e1.z);
      let P = pn <= pf && pf > 0.; let Q = qn <= qf && qf > 0.; let l = i32(a.w); let r = i32(e.w);
      if (P && Q) { let near = pn <= qn; at = select(r, l, near); if (top < ${DEEP}) { stack[top] = select(l, r, near); top++; } pop = false; } else if (P) { at = l; pop = false; } else if (Q) { at = r; pop = false; } }
    else { let v = -at - 1; let m = v & 7; let s = v >> 3u;
      for (var i = 0; i < m; i++) { let j = s + i; let c = vec2i((j % ${ROW}) * 3, j / ${ROW}); let A = textureLoad(shapes, c, 0); let B = textureLoad(shapes, c + vec2i(1, 0), 0); let C = textureLoad(shapes, c + vec2i(2, 0), 0); let k = i32(A.w);
        if (k < 4) { let g = cross(B.xyz, C.xyz); let den = dot(d, g); if (k != 1 && den >= 0.) { continue; } if (abs(den) < 1e-9) { continue; } let w = o - A.xyz; let t = -dot(w, g) / den; if (t <= 0.) { continue; } let q = cross(d, w); let x = dot(C.xyz, q) / den; let y = -dot(B.xyz, q) / den; if (x < 0. || y < 0. || x + y > 1.) { continue; } return 0.; }
        else if (k == 4) { let w = o - A.xyz; let lo = vec3f(w.x * C.x + w.y * C.y, w.y * C.x - w.x * C.y, w.z); let ld = vec3f(d.x * C.x + d.y * C.y, d.y * C.x - d.x * C.y, d.z); let li = 1. / (ld + vec3f(ld == vec3f(0.)) * 1e-9);
          let a2 = (-B.xyz - lo) * li; let b2 = (B.xyz - lo) * li; let s2 = min(a2, b2); let e2 = max(a2, b2); let tn = max(max(s2.x, s2.y), s2.z); let tf = min(min(e2.x, e2.y), e2.z); if (tn > tf || tn <= 0.) { continue; } return 0.; }
        else { let sc = vec3f(1. / B.x, 1. / B.x, 1. / B.y); let w = (o - A.xyz) * sc; let e = d * sc; let a = dot(e, e); let b = dot(w, e); var q = b * b - a * (dot(w, w) - 1.); if (q <= 0.) { continue; } q = sqrt(q); let t0 = max((-b - q) / a, 0.); let t1 = (-b + q) / a; if (t1 <= t0) { continue; } let kk = i32(C.w); var dn = ${DENSE}; if (kk == 2 || kk == 3 || kk == 6 || kk == 8) { dn = ${EVER}; } T *= exp(-(t1 - t0) * dn); if (T < .03) { return 0.; } } } }
    if (pop) { if (top == 0) { break; } top--; at = stack[top]; } }
  return T;
}`;

export const WGSL_LIT = /* wgsl */ `
fn lit(alb: vec3f, n: vec3f, p: vec3f, cam: vec3f, sun: vec3f, sh: f32) -> vec3f {
  let nl = max(dot(n, sun), 0.); let sunCol = vec3f(1., .93, .82) * 3.1 * smoothstep(-.02, .12, sun.z); let sky = mix(vec3f(.16, .15, .14), vec3f(.42, .52, .70), n.z * .5 + .5) * (.35 + .65 * smoothstep(-.1, .3, sun.z));
  var c = alb * (sunCol * nl * sh + sky); let f = 1. - exp(-distance(p, cam) * 1.1e-4); c = mix(c, vec3f(.62, .70, .82) * (.3 + .7 * smoothstep(-.1, .3, sun.z)), f);
  c *= .62; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, vec3f(0.), vec3f(1.)), vec3f(1. / 2.2));
}`;

export const WGSL_PIXEL = /* wgsl */ `
fn pixel(nodes: texture_2d<f32>, shapes: texture_2d<f32>, alb: vec3f, n: vec3f, p: vec3f, cam: vec3f, sun: vec3f, rt: f32) -> vec3f {
  var sh = 1.; if (rt > .5) { sh = 0.; if (dot(n, sun) > 0.) { sh = sunShade(nodes, shapes, p + n * .05 + sun * .02, sun); } }
  return lit(pow(alb, vec3f(2.2)), n, p, cam, sun, sh);
}`;
