// What fifty years do to the edges of the old panel blocks, after photographs of 2025 from the roof of a tower: nothing on them is ruled with a ruler.
// The upper edge is covered with strips of tin that do not line up, here rusty, there grey, or with roofing felt, or the concrete lies bare; rain runs down from their joints.
// The joints between the panels wander, change their width and are smeared with mortar; the corners are chipped. All of it is worked out in the shader of the wall without a
// further picture or piece of geometry; only the strips close to the eye are real (rims.js), and take their colour from the same words, so that nothing changes on the way.
/** Styles of facade.js that are old panel blocks */
export const OLD = [1, 2, 3, 4, 18];
/** About how long a strip of tin is, and how far it hangs down in front of the wall (m) */
export const STRIP = 2.35, HANG = 0.11;

export const RIM = /* glsl */ `
bool old_(int style){ return style >= 1 && style <= 4 || style == 18; }
float rimKey(int id, float L){ return float(id)*1.37+floor(L*3.)*5.3; }
/** What covers the upper edge of a wall u metres from its start. L: length of the wall, seed: of the block, most of its edge is alike and some stretches are mended with something else.
 *  rgb: colour, a: 0 bare concrete, .5 felt, 1 tin */
vec4 rim(float u, float L, float key, float seed, vec3 base){ float n = max(floor(L/${STRIP}+.5),1.), j = clamp(floor(u/L*n),0.,n-1.), g = hash2(vec2(floor(j/3.+hash2(vec2(key,3.1))),key)), t = hash2(vec2(j+.5,key+1.7)), k = g < .68 ? fract(seed*17.3) : fract(g*41.7);
  return k < .44 ? vec4(vec3(.33,.35,.365)*(.62+.72*t), 1.) : k < .72 ? vec4(mix(vec3(.125,.040,.026),vec3(.075,.034,.024),t)*(.8+.5*fract(t*7.)), 1.) : k < .86 ? vec4(vec3(.040,.040,.042)*(.8+.5*t), .5) : vec4(base*(.50+.16*t), 0.); }
`;

export const WORN = RIM + /* glsl */ `
/** Uneven numbers along a line, 0 to 1 */
float knots(float x){ float i = floor(x), f = x-i; return mix(hash1(i), hash1(i+1.), f*f*(3.-2.*f)); }
/** The joints round a panel. q: place in it from the middle of its foot, s: its size, c: its column and storey, w: half a pixel, k: uneven numbers of this place. Every storey and column sits a little beside the next.
 *  x, y: metres to the nearest upright and level joint, z: half the width of the joint, w: how much mortar was smeared over it */
vec4 joint(vec2 q, vec2 s, vec2 c, float seed, vec4 k, vec4 f){ float ex = q.x > 0. ? c.x+1. : c.x, ey = q.y > s.y*.5 ? c.y+1. : c.y; vec2 o = vec2(hash2(vec2(ex*1.31+seed*37.,c.y)), hash2(vec2(ey*1.73+seed*53.,c.x+7.)))-.5, a = vec2(k.g-.5,k.r-.5)*.045+(f.gr-.5)*.009+(vec2(q.y/s.y,q.x/s.x+.5)-.5)*(fract(o.yx*23.7)-.5)*.055;
  return vec4(q.x-(q.x > 0. ? .5 : -.5)*s.x-o.x*.075-a.x, q.y-(q.y > s.y*.5 ? s.y : 0.)-o.y*.045-a.y, .008+.026*smoothstep(.30,.72,k.r*.55+k.b*.2+f.r*.25), smoothstep(.44,.66,k.g*.65+f.r*.35)); }
/** Rain that ran down from the joints and holes of the upper edge: dark runs of many lengths. d: metres below the edge */
float runs(float u, float d, float key, float w){ float x = u/.62, i = floor(x), a = hash2(vec2(i,key)), b = fract(a*57.3), l = .25+2.6*b*b, o = (fract(a*19.)-.5)*.5+(knots(d*2.3+i*7.)-.5)*.10, h = .022+.060*fract(a*91.); return step(a,.46)*(1.-smoothstep(h*.25,h+w+.012,abs(x-i-.5-o)*.62))*(1.-smoothstep(.10,1.,d/l))*(.35+.65*fract(a*7.7)); }
/** A chipped corner. e: metres to the corner, at: its own number, the same seen from both walls. x: how much the concrete is broken off here, y: how round it is */
vec2 chip(float e, float z, float at, float w){ float a = knots(z*2.1+at), b = knots(z*7.3+at*1.7), c = .008+.034*b*b+.17*smoothstep(.60,.97,a)*(.30+.70*b); return vec2(clamp((c-e)/(2.*w)+.5,0.,1.), smoothstep(c+.05,0.,e)); }
`;
