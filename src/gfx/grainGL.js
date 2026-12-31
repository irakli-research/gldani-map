// The words of the shaders for the photographed grain (grain.js holds its pictures).
/** Number of the layer. Each holds, for every point: r half the root of its brightness against its surroundings, g and b its slope, a how much greener it is */
export const GRAIN = { noise: 0, asphalt: 1, grass: 2, soil: 3, concrete: 4, plaster: 5, bark: 6, pine: 7, gravel: 8 };

/** grainAt(p, its two derivatives, layer, size in metres): two turned copies of different size take turns, so that nobody sees them repeat. x: brightness, 1 is the mean; yz: slope; w: green.
 * coarse(): the same for any wall, roof or step from its place in the world: tilts the normal and gives the brightness */
export const GRAIN_GLSL = /* glsl */ `
vec4 grainTap(vec2 p, vec2 X, vec2 Y, float l){ return textureGrad(uGrain, vec3(p,l), X, Y); }
vec4 grainAt(vec2 p, vec2 X, vec2 Y, float l, float size){ float s = 1./size; mat2 R = mat2(.788,.616,-.616,.788)*.83; float k = smoothstep(.42,.58,textureGrad(uGrain,vec3(p*s*.137+.31,0.),X*s*.137,Y*s*.137).g);
  vec4 g = grainTap(p*s,X*s,Y*s,l); if (k > .01) { vec4 b = grainTap(R*p*s+.37,R*X*s,R*Y*s,l); b.yz = (b.yz-.5)*mat2(.788,.616,-.616,.788)+.5; g = mix(g,b,k); } return vec4(4.*g.x*g.x, g.yz*2.-1., g.w*2.-1.); }
float coarse(inout vec3 n, vec3 p, float l, float size, float strong, float bump){ vec3 X = dFdx(p), Y = dFdy(p); float k = 1.-smoothstep(16.,70.,length(uCam-p)); if (k <= 0.) return 1.; bool flat2 = abs(n.z) > .72; vec3 T = flat2 ? vec3(1.,0.,0.) : normalize(vec3(-n.y,n.x,1e-5)), B = flat2 ? vec3(0.,1.,0.) : vec3(0.,0.,1.);
  vec4 g = grainAt(vec2(dot(p,T),dot(p,B)), vec2(dot(X,T),dot(X,B)), vec2(dot(Y,T),dot(Y,B)), l, size); n = normalize(n+(T*g.y+B*g.z)*(bump*k)); return mix(1.,g.x,strong*k*(l == 5. ? .52 : .84)); }
`;
