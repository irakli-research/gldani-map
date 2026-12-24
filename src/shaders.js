// GLSL for the drawing. Light is computed in linear space; the ground map keeps colour in RGB and ink in alpha.
const HEAD = /* glsl */ `precision highp float; precision highp int; precision highp sampler2DShadow;
uniform mat4 uVP, uSunM, uSkyM; uniform vec3 uSunDir, uSkyDir, uKey, uSky, uInk, uPaperL, uView; uniform float uSkyMode, uRender, uNight, uPx, uSnow, uWet, uStudy, uGrow, uSunTexel, uSkyTexel, uLit;
float lay(float a){ a = clamp(a,0.,.995); return mix(1.-pow(1.-a, mix(3.4, 1.75, uRender)), a*a*mix(.8,.5,uRender), uNight); } // ink opacity as seen on paper, corrected for linear light
float hash1(float n){ return fract(sin(n*12.9898+4.1414)*43758.5453); }
float hash2(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }`;

const LIGHT = /* glsl */ `
uniform sampler2DShadow uSunMap, uSkyMap; uniform sampler2D uAO; uniform vec4 uAORect;
float shadowAt(sampler2DShadow m, mat4 M, vec3 p, vec3 n, float texel){ vec4 q = M*vec4(p+n*texel*1.6, 1.); vec3 s = q.xyz*.5+.5; if (s.x<0.||s.x>1.||s.y<0.||s.y>1.) return 1.; return texture(m, vec3(s.xy, s.z-.00009)); }
float groundAO(vec2 p){ return texture(uAO, (p-uAORect.xy)/uAORect.zw).r; }
// Pencil hatching whose line spacing stays constant on paper: two octaves of parallel strokes blend as the scale changes
float hatch(float t){ float lv = log2(uPx*6.5), f = fract(lv), s = exp2(floor(lv)), a = abs(fract(t/s+.5)-.5)*s/uPx, b = abs(fract(t/(2.*s)+.5)-.5)*2.*s/uPx; return mix(1.-smoothstep(.25,1.05,a), 1.-smoothstep(.25,1.05,b), f); }
vec4 shade(vec3 alb, vec3 n, vec3 p, float ao, float stroke, float ink, vec3 glow){
  float ndl = dot(n, uSunDir), sun = ndl > 0. ? shadowAt(uSunMap, uSunM, p, n, uSunTexel) : 0.;
  if (uStudy > .5) return vec4(ndl > .02 ? sun : 0., ao, ink, 1.);
  float sk = uSkyMode > .5 ? 2.*max(dot(n, uSkyDir), 0.)*shadowAt(uSkyMap, uSkyM, p, n, uSkyTexel) : (.5+.5*n.z)*ao;
  float up = smoothstep(.45,.8,n.z); alb = mix(alb, vec3(.9,.93,.97), uSnow*up); alb *= 1.-.28*uWet*up;
  vec3 e = uKey*max(ndl,0.)*sun + uSky*(sk*.84+.2*(1.1-.62*n.z)); vec3 c = alb*e;
  float dark = 1.-clamp(dot(e, vec3(.34)), 0., 1.); c = mix(c, c*.62, hatch(stroke)*dark*.34*(1.-uNight));
  c = mix(uPaperL, c, uRender); c = mix(c, uInk, lay(ink)); return vec4(c+glow*uRender, 1.); }`;

export const buildingVS = HEAD + /* glsl */ `
in vec3 position, aN, aUv; in float aId, aFace; uniform highp sampler2D uInfo; uniform int uTW;
out vec3 vP, vN, vUv; flat out vec4 vA, vB; flat out float vF, vId;
void main(){ int i = int(aId+.5)*2; vA = texelFetch(uInfo, ivec2(i%uTW, i/uTW), 0); vB = texelFetch(uInfo, ivec2((i+1)%uTW, (i+1)/uTW), 0);
  vec3 p = position; float g = clamp(uGrow*1.7-hash1(aId)*.5-length(p.xy)/9000., 0., 1.); g = g*g*(3.-2.*g); if (p.z > vA.y) p.z = vA.y+(p.z-vA.y)*g;
  vP = p; vN = aN; vUv = aUv; vF = aFace; vId = aId; gl_Position = uVP*vec4(p, 1.); }`;

export const buildingFS = HEAD + LIGHT + /* glsl */ `
in vec3 vP, vN, vUv; flat in vec4 vA, vB; flat in float vF, vId; uniform vec3 uMd[11]; uniform float uColorBy, uTint; uniform vec3 uRamp[6]; out vec4 o;
float bx(vec2 p, vec2 h){ vec2 d = abs(p)-h; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float line(float d, float w){ return 1.-smoothstep(w*.5-.3, w*.5+.7, abs(d)/max(fwidth(d), 1e-5)); }
vec3 ramp(float t){ t = clamp(t,0.,1.)*5.; int i = int(min(floor(t), 4.)); return mix(uRamp[i], uRamp[i+1], t-float(i)); }
void main(){
  float kind = vB.x, md = vB.y, seed = vB.z, fh = vB.w, floors = vA.w, h = vA.z; vec3 n = normalize(vN), alb, tint = uMd[int(md+.5)], glow = vec3(0.); float ink = 0., stroke = vF < .5 || vF > 3.5 ? vUv.x*.8+vUv.y : (vP.x+vP.y)*.7;
  float ao = mix(groundAO(vP.xy+n.xy*3.), 1., smoothstep(0., 24., vP.z-vA.y)); bool house = kind > 1.5 && kind < 2.5;
  vec3 wall = mix(vec3(.84,.83,.80), vec3(.90,.88,.84), hash1(vId+3.)); if (house) wall = mix(vec3(.88,.84,.77), vec3(.78,.74,.69), seed); if (kind > 6.5 && kind < 7.5) wall = vec3(.77,.8,.82); if (kind > 7.5 && kind < 8.5) wall = vec3(.68,.71,.73); if (kind > 5.5 && kind < 6.5) wall = vec3(.9,.82,.68); if (kind > 2.5 && kind < 3.5) wall = vec3(.7,.7,.69);
  if (md > .5) wall = mix(wall, wall*tint*1.2, .2*uTint);
  if (vF < .5) { // facade: storeys, bays, windows, loggias, doors, all in metres
    float L = vUv.z, u = vUv.x, v = vUv.y, pl = kind < 1.5 && kind > .5 ? .9 : house ? .3 : .35, z = v-pl, top = floors*fh; alb = wall*(v < pl ? .86 : 1.);
    bool block = kind > .5 && kind < 1.5, civic = (kind > 3.5 && kind < 5.5) || (kind > 8.5 && kind < 10.5), shop = kind > 6.5 && kind < 7.5, blind = (kind > 2.5 && kind < 3.5) || kind > 10.5 || L < 2.4;
    float mod_ = block ? 3.25 : house ? 3. : civic ? 3.6 : shop ? 4. : 4.2, nb = max(1., floor(L/mod_+.5)), bw = L/nb, b = floor(u/bw), f = floor(z/fh); vec2 c = vec2(u-(b+.5)*bw, z-(f+.5)*fh), hw = block ? vec2(.78,.74) : house ? vec2(.55,.62) : civic ? vec2(1.35,.95) : shop ? vec2(1.55,1.2) : vec2(1.2,.6);
    float cell = min(bw/max(fwidth(u),1e-4), fh/max(fwidth(v),1e-4)), vis = smoothstep(3.,8.,cell), far = 1.-smoothstep(1.5,6.,cell), r = hash2(vec2(b+vId*7.3, f+vId*1.7)); bool inside = z > 0. && z < top;
    if (block && floors > 4.5) { ink = max(ink, line(z-floor(z/fh+.5)*fh, .8)*.34*smoothstep(2.5,7.,fh/max(fwidth(v),1e-4))*(z > -.2 && z < top+.2 ? 1. : 0.)); ink = max(ink, line(u-floor(u/bw+.5)*bw, .7)*.2*vis*(inside ? 1. : 0.)); }
    if (inside && !blind) {
      float sec = mod(b, 6.); bool log_ = block && L > 15. && (sec == 1. || sec == 4.), door = f < .5 && ((block && abs(mod(b,6.)-3.) < .5 && L > 15. && n.x*(seed-.5)+n.y*.3 > 0.) || (!block && !shop && abs(b-floor(nb*.5)) < .5 && seed > .4)); vec2 q = c;
      if (door) { hw = vec2(block ? .85 : .6, 1.15); q.y = z-1.15; } else if (log_) { hw = vec2(bw*.5-.22, 1.12); q.y -= -.06; }
      float d = bx(q, hw), glass = d < 0. ? 1. : 0.; ink = max(ink, line(d, 1.)*.78*vis);
      float mull = log_ ? (r > .45 ? min(abs(q.x-hw.x*.33), abs(q.x+hw.x*.33)) : 9.) : abs(q.x-(house ? 0. : .18)); if (glass > .5 && !door) ink = max(ink, line(mull, .7)*.42*vis*smoothstep(9.,18.,cell)); if (log_ && glass > .5) ink = max(ink, line(q.y+.12, .9)*.6*vis);
      vec3 g = mix(vec3(.25,.31,.36), vec3(.45,.55,.63), .5+.5*n.y*.6+.25*r); if (log_ && r < .45) g = q.y < -.12 ? wall*.93 : vec3(.33,.34,.34); if (log_ && r > .45 && q.y < -.12) g = mix(wall, vec3(.66,.7,.7), hash1(r*91.)); if (door) g = vec3(.36,.33,.3);
      float cover = hw.x*hw.y*4./(bw*fh); alb = mix(alb, g, glass*(1.-far)+far*cover*.32);
      float on = step(1.-uLit*(block || house ? 1. : shop && f < .5 ? 1.3 : .3), hash2(vec2(b*3.1+vId, f*5.7+vId*.37))); vec3 warm = mix(vec3(1.,.72,.38), vec3(.95,.9,.78), hash1(r*37.+f)); glow = warm*uNight*(on*glass*(1.-far)*(q.y < -.12 && log_ ? .3 : 1.)*1.15+far*cover*uLit*.75);
    }
  } else if (vF < 1.5) { alb = mix(vec3(.80,.80,.79), vec3(.70,.71,.71), hash1(vId+9.)); if (md > .5) alb = mix(alb, tint*1.04, .62*uTint); if (kind > 2.5 && kind < 3.5) alb = vec3(.66,.65,.63); if (kind > 10.5 && kind < 11.5) alb = vec3(.75,.79,.81); }
  else if (vF < 2.5) { float k = hash1(vId+17.); alb = k < .38 ? vec3(.69,.42,.33) : k < .62 ? vec3(.60,.49,.42) : k < .82 ? vec3(.62,.65,.66) : vec3(.46,.53,.49); if (md > .5) alb = mix(alb, tint, .4*uTint); float rib = abs(fract(dot(vP.xy, normalize(vec2(-n.y, n.x)+1e-4))/.9+.5)-.5)*.9/uPx; ink = max(ink, (1.-smoothstep(.3,1.1,rib))*.2*smoothstep(3.5,9.,.9/uPx)); }
  else if (vF < 3.5) { alb = md > .5 ? mix(vec3(.9), tint*1.15, .38*uTint) : vec3(.88,.88,.87); }
  else if (vF < 5.5) { alb = vec3(.79,.78,.76); if (md > .5) alb = mix(alb, alb*tint*1.2, .3*uTint); if (vF < 4.5 && kind > 5.5 && kind < 6.5) alb = wall; }
  else { alb = vec3(.42,.47,.46); }
  if (kind > 11.5 && kind < 12.5) { alb = vec3(.86,.84,.78); ink = max(ink, hatch(vUv.x+vUv.y+vP.x*.5)*.35); }
  if (uColorBy > .5) { vec3 c = ramp((floors-1.)/16.); alb = vF > .5 ? c : mix(c, vec3(dot(alb,vec3(.33))), .25); }
  o = shade(alb*alb, n, vP, ao, stroke, ink*mix(.8,1.,uRender), glow); }`;

// ---- ink
export const lineVS = HEAD + /* glsl */ `
in vec3 position; in vec2 aL; uniform highp sampler2D uInfo; uniform int uTW; uniform float uNudge; out float vW; out float vZ;
void main(){ int i = int(aL.x+.5)*2; vec4 A = texelFetch(uInfo, ivec2(i%uTW, i/uTW), 0), B = texelFetch(uInfo, ivec2((i+1)%uTW, (i+1)/uTW), 0); vec3 p = position; float g = clamp(uGrow*1.7-hash1(aL.x)*.5-length(p.xy)/9000., 0., 1.); g = g*g*(3.-2.*g); if (p.z > A.y) p.z = A.y+(p.z-A.y)*g;
  float size = A.z+(B.x > .5 && B.x < 1.5 ? 14. : 0.); vW = aL.y*mix(smoothstep(.2,1., size/uPx/14.)*.28, 1., smoothstep(3.2,.7,uPx)); vZ = p.z; gl_Position = uVP*vec4(p+uView*uNudge, 1.); }`;
export const lineFS = HEAD + /* glsl */ `in float vW; in float vZ; out vec4 o; void main(){ if (uStudy > .5) { o = vec4(0.,0.,1.,vW*.7); return; } o = vec4(uInk, lay(vW*mix(.9,.66,uRender))); }`;

export const detailVS = HEAD + /* glsl */ `in vec3 position; in float aW; uniform float uNudge, uDetail; out float vW; void main(){ vW = aW*uDetail; gl_Position = uVP*vec4(position+uView*uNudge, 1.); }`;
export const detailFS = HEAD + /* glsl */ `in float vW; out vec4 o; void main(){ if (vW < .02) discard; o = uStudy > .5 ? vec4(0.,0.,1.,vW*.5) : vec4(uInk, lay(vW*.85)); }`;

// ---- terrain, model edge, paper
const INSIDE = `bool inside(vec2 p){ return p.x>-1000.01&&p.x<1290.01&&p.y>-1760.01&&p.y<2130.01&&!(p.x>110.&&p.y<-1480.+(p.x-110.)*.724576); }`;
export const terrainVS = HEAD + /* glsl */ `in vec3 position, normal; out vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = uVP*vec4(position, 1.); }`;
export const terrainFS = HEAD + LIGHT + INSIDE + /* glsl */ `
in vec3 vP, vN; uniform sampler2D uGround; uniform vec4 uGA; uniform vec4 uGB; uniform float uContour; out vec4 o;
float iso(float z, float s){ float d = abs(fract(z/s+.5)-.5)*s/max(fwidth(z),1e-5); return 1.-smoothstep(.2,1.2,d); }
uniform sampler2D uNdvi; uniform float uGreen;
void main(){ if (!inside(vP.xy)) discard; vec2 q = vP.xy-uGA.xy; vec2 uv = vec2(dot(q, uGB.xy)/uGA.z, dot(q, uGB.zw)/uGA.w)+.5; vec4 g = texture(uGround, uv); vec3 n = normalize(vN);
  float slope = smoothstep(.995,.93,n.z), k = uContour*(iso(vP.z,10.)*.42*smoothstep(8.,2.,uPx)+iso(vP.z,2.)*.22*smoothstep(2.6,.8,uPx))*(.35+.65*slope)*step(g.a,.3);
  o = shade(g.rgb*g.rgb, n, vP, groundAO(vP.xy), (vP.x-vP.y)*.7, max(g.a*.9, k), vec3(0.)); }`;
export const terrainDepthFS = HEAD + INSIDE + /* glsl */ `in vec3 vP; out vec4 o; void main(){ if (!inside(vP.xy)) discard; o = vec4(1.); }`;
export const skirtVS = HEAD + /* glsl */ `in vec3 position, normal; in vec2 aUv; out vec3 vP, vN; out vec2 vUv; void main(){ vP = position; vN = normal; vUv = aUv; gl_Position = uVP*vec4(position, 1.); }`;
export const skirtFS = HEAD + LIGHT + /* glsl */ `in vec3 vP, vN; in vec2 vUv; out vec4 o; void main(){ float d = vUv.y, a = 1.-smoothstep(.3,1.2,abs(d)/max(fwidth(d),1e-4)-.6), t = (vUv.x+vP.z)*.7071, s = 9., l = 1.-smoothstep(.3,1.1,abs(fract(t/s+.5)-.5)*s/max(fwidth(t),1e-4)); vec3 alb = mix(vec3(.80,.79,.76), vec3(.69,.68,.65), smoothstep(0.,3.,d)); o = shade(alb*alb, normalize(vN), vP, .8, t, max(a, l*.36*step(1.2,d)), vec3(0.)); }`;
export const paperFS = HEAD + LIGHT + /* glsl */ `in vec3 vP; out vec4 o; void main(){ float s = shadowAt(uSunMap, uSunM, vP, vec3(0.,0.,1.), uSunTexel), k = uSkyMode > .5 ? 2.*uSkyDir.z*shadowAt(uSkyMap, uSkyM, vP, vec3(0.,0.,1.), uSkyTexel) : 1.; float w = clamp(dot(uKey, vec3(.33))/max(dot(uKey+uSky, vec3(.33)),.01), 0., .7); o = vec4(vec3(uStudy > .5 ? 1. : mix(1., mix(k, s, w), .5*uRender)), 0.); }`;

// ---- trees: in parallel projection a sphere is always a circle, so a flat disc shaded as a sphere is exact
export const treeVS = HEAD + /* glsl */ `in vec2 position; in vec4 aT; uniform vec3 uR, uU; uniform float uTree; out vec2 vQ; flat out vec4 vT; out vec3 vC; void main(){ float r = aT.w*uTree; vec3 c = vec3(aT.xy, aT.z); vQ = position*1.12; vT = vec4(aT.xyz, r); vC = c; gl_Position = uVP*vec4(c+(uR*vQ.x+uU*vQ.y)*r, 1.); }`;
export const treeFS = HEAD + LIGHT + /* glsl */ `in vec2 vQ; flat in vec4 vT; in vec3 vC; uniform vec3 uR, uU, uF; uniform float uSeason; out vec4 o; void main(){ float s = hash2(vT.xy), a = atan(vQ.y,vQ.x), R = .9+.05*sin(a*5.+s*40.)+.045*sin(a*9.-s*70.), d = length(vQ); if (d > R || vT.w < .05) discard; float z = sqrt(max(1.-d*d/(R*R),0.)); vec3 n = normalize(uR*vQ.x+uU*vQ.y+uF*z), p = vC+n*vT.w; float px = vT.w/uPx;
  vec3 g = mix(vec3(.43,.53,.36), vec3(.56,.62,.42), s), w = mix(vec3(.50,.53,.40), vec3(.60,.61,.47), s); vec3 alb = mix(w, g, max(uSeason, step(.72, hash1(s*51.)))); float ink = smoothstep(R-1.5/px, R-.4/px, d)*.62*smoothstep(1.8,6.,px); float leaf = hatch((vQ.x*.6+vQ.y*.8+sin(vQ.x*7.+s*20.)*.12)*vT.w); ink = max(ink, leaf*.24*smoothstep(4.,12.,px)*(.4+.6*(1.-z)));
  o = shade(alb*alb, normalize(n+vec3(0.,0.,.35)), p, mix(groundAO(vT.xy), 1., .6), dot(vQ,vec2(.7))*vT.w, ink, vec3(0.)); }`;
export const treeDepthFS = HEAD + /* glsl */ `in vec2 vQ; flat in vec4 vT; uniform float uSeason; out vec4 o; void main(){ if (length(vQ) > .92) discard; if (uSeason < .5 && hash2(floor(gl_FragCoord.xy)+vT.xy) > .55) discard; o = vec4(1.); }`;
export const depthFS = HEAD + /* glsl */ `out vec4 o; void main(){ o = vec4(1.); }`;

// ---- plan of the ground
export const mapVS = HEAD + /* glsl */ `in vec2 position; in vec2 aDir; in vec2 aInfo; uniform float uAdd, uExtra; out vec2 vP; out float vS; void main(){ vP = position; vS = aInfo.y; vec2 p = position+aDir*(aInfo.x+uAdd+uExtra*uPx); gl_Position = uVP*vec4(p, 0., 1.); }`;
export const mapFS = HEAD + /* glsl */ `in vec2 vP; in float vS; uniform vec4 uCol; uniform vec2 uDash; uniform float uInkK; out vec4 o; void main(){ if (uDash.x > 0. && mod(vS, uDash.x*uPx) > uDash.y*uPx) discard; o = vec4(uCol.rgb, uCol.a*uInkK); }`;
export const areaVS = HEAD + /* glsl */ `in vec2 position; in vec4 aCol; out vec4 vCol; out vec2 vP; void main(){ vCol = aCol; vP = position; gl_Position = uVP*vec4(position, 0., 1.); }`;
export const areaFS = HEAD + /* glsl */ `in vec4 vCol; in vec2 vP; out vec4 o; void main(){ o = vec4(vCol.rgb, 0.); if (vCol.a > .5) o.rgb *= 1.-.05*step(.5, hash2(floor(vP/7.))); }`;

// ---- full screen
export const quadVS = /* glsl */ `precision highp float; in vec2 position; out vec2 vUv; void main(){ vUv = position*.5+.5; gl_Position = vec4(position, 0., 1.); }`;
export const blendFS = /* glsl */ `precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform float uA; out vec4 o; void main(){ vec4 c = texture(uTex, vUv); o = vec4(c.rgb*uA, uA); }`;
export const copyFS = /* glsl */ `precision highp float; in vec2 vUv; uniform sampler2D uTex; out vec4 o; void main(){ o = texture(uTex, vUv); }`;

export const tintFS = HEAD + /* glsl */ `in vec4 vCol; in vec2 vP; uniform float uTintK; out vec4 o; void main(){ o = vec4(mix(vec3(1.), vCol.rgb, uTintK), 0.); }`;
export const greenFS = HEAD + /* glsl */ `in vec4 vCol; in vec2 vP; uniform sampler2D uNdvi; uniform float uGreen; out vec4 o; void main(){ float v = texture(uNdvi, (vP-vec2(-1000.,-1760.)+5.)/vec2(2300.,3900.)).r; float k = smoothstep(.26,.66,v); o = vec4(mix(vec3(.80,.87,.68), vec3(.58,.74,.48), smoothstep(.45,.8,v)), k*mix(.62,.95,uGreen)); }`;
export const aoFS = HEAD + /* glsl */ `uniform sampler2DShadow uSkyMap; in vec3 vP, vN; out vec4 o; void main(){ vec3 n = normalize(vN); vec4 q = uSkyM*vec4(vP+n*uSkyTexel*1.6, 1.); vec3 s = q.xyz*.5+.5; o = vec4(vec3(2.*max(dot(n,uSkyDir),0.)*texture(uSkyMap, vec3(s.xy, s.z-.00009))), 1.); }`;
export const planVS = HEAD + /* glsl */ `in vec3 position, normal; out vec3 vP, vN; uniform mat4 uTopVP; void main(){ vP = position; vN = normal; gl_Position = uTopVP*vec4(position, 1.); }`;
export const presentFS = /* glsl */ `precision highp float; in vec2 vUv; uniform sampler2D uLive, uAcc, uDepth; uniform float uRender, uMix, uExposure, uStudy, uHours, uTime, uCloud, uBeam, uFog, uGrain, uNight; uniform vec3 uPaper, uInkC, uSunDir; uniform vec2 uWind; uniform mat4 uInvVP; uniform vec3 uHeat[6]; out vec4 o;
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a*vn(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= .5; } return s; }
void main(){ vec4 c = mix(texture(uLive, vUv), texture(uAcc, vUv), uMix); vec3 col, paper = uPaper*c.r;
  vec4 w = uInvVP*vec4(vUv*2.-1., texture(uDepth, vUv).r*2.-1., 1.); vec3 p = w.xyz/w.w;
  if (uStudy > .5) { float t = clamp(c.r*uHours/12., 0., 1.)*5.; int i = int(min(floor(t), 4.)); col = mix(uHeat[i], uHeat[i+1], t-float(i))*mix(.8,1.,c.g); col = mix(col, uInkC, c.b*.75); }
  else { col = pow(1.-exp(-max(c.rgb,0.)*uExposure), vec3(.4545)); }
  col = mix(paper, col, c.a);
  if (uStudy < .5) { vec2 s = p.xy-uSunDir.xy/max(uSunDir.z,.2)*p.z; float f = fbm((s-uWind*uTime)/780.+7.), m = smoothstep(.72-uCloud*.42, .9-uCloud*.36, f); col *= 1.-c.a*m*uBeam*.3*uRender; float fog = uFog*(.55+.45*smoothstep(130.,20.,p.z))*(.75+.5*fbm((p.xy-uWind*uTime*.5)/420.)); col = mix(col, mix(uPaper, vec3(.86), .25*(1.-uNight)), clamp(fog,0.,.93)*c.a); }
  col += (h2(gl_FragCoord.xy)-.5)*uGrain; o = vec4(col, 1.); }`;
