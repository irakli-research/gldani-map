// Wet streets. A film of water and puddles that mirror what really stands there: blocks, lit windows, lamps, cars and trees, drawn once more from below the street
// (mirror.js) while it is wet and one looks from low enough; elsewhere, and on phones, a ray over the height map tells walls from sky.
// The stones of asphalt stand out of the film, so its mirror is blurred, much more up and down than sideways: that is what draws lamps out into long streaks.

/** For the ground's shader. uStreet: share of the mirrored picture, 1 when uHeat holds the height map, how hard it rains, pixels of the mirrored picture for one radian (0: no water is drawn) */
export const WET = /* glsl */ `uniform mat4 uMir; uniform vec4 uStreet;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
/** The path tracer puts its own ray in here */
vec3 wetRay(vec3 r, float s, vec3 old){ return old; }
/** Light on a wall as seen in the water, without its windows */
vec3 wetWall(vec3 r, float h){ return irradiance(vec3(-r.xy,.1))*vec3(.27,.255,.23)*mix(.6,1.,smoothstep(0.,14.,h))+uLampC*uNight*(.012+.03*uLit)+uGroundCol*.12; }
/** Sky and walls as rays over the height map meet them; the further a wall stands, the softer its edge, as the film spreads the light */
vec3 wetFar(vec3 p, vec3 r, float j){ vec3 sky = seen(r, 2.5); if (uStreet.y < .5) return mix(wetWall(r,8.), sky, smoothstep(.06,.34,r.z)); vec2 k = vec2(0.); vec3 wall = wetWall(r,6.); for (int i = 0; i < 16; i++) { float f = (float(i)+j)/16., t = 2.5+230.*f*f, a = (i&1) == 0 ? .045 : -.045; /* to both sides in turn, so that a corner has no hard edge either */ vec3 q = p+vec3(r.xy+vec2(-r.y,r.x)*a, r.z)*t; vec2 u = (q.xy-uBoard.xy)/uBoard.zw; if (max(abs(u.x-.5),abs(u.y-.5)) > .5) break; vec2 h = textureLod(uHeat,u,0.).rg; if (h.g-h.r > 1.5) { float b = .92*smoothstep(-.5,.5,(h.g-q.z)/(1.+t*.10)); if ((i&1) == 0) k.x = max(k.x,b); else k.y = max(k.y,b); } } return mix(sky*mix(.32,1.,smoothstep(.02,.30,r.z)), wall, (k.x+k.y)*.5); }
/** What the water shows. s: slope of the small unevenness, nv: cosine of the view to the upright */
vec3 wetSee(vec3 p, vec3 r, float s, float nv, float D, float j){ float K = uStreet.x; vec3 far = K < .999 ? wetFar(p,r,j) : vec3(0.); if (K < .001) return far;
  float t = 18.+D*.12, q = t/(D+t); vec4 m = uMir*vec4(p+r*t,1.); if (m.w < .01) return K < .999 ? far : wetFar(p,r,j); vec2 z = m.xy/m.w*.5+.5, S = vec2(textureSize(uWater,0)); float up = 2.*s*uStreet.w*q, lod = log2(max(up*max(nv,.08)*1.3,1.)), gap = up*2.6/7.; lod = max(lod, min(log2(max(gap,1.)), lod+1.6));
  vec3 c = vec3(0.); float w = 0.; for (int i = 0; i < 7; i++) { float f = (float(i)+j-3.5)/3.5, k = exp(-f*f*2.); vec2 e = z+vec2(0.,f*up*1.3/S.y); e.y = e.y > 1. ? 2.-e.y : abs(e.y); c += min(textureLod(uWater,e,lod).rgb,vec3(90.))*k; w += k; } return mix(far, c/w, K); }
/** Rings of drops on standing water */
vec2 drops(vec2 p){ vec2 g = vec2(0.); for (int i = 0; i < 2; i++) { vec2 q = p*(5.2+3.1*float(i))+float(i)*7.3, c = floor(q), f = fract(q)-.5; float h = hash2(c+float(i)*31.), a = uTime*1.25+h*9., ph = fract(a); vec2 o = f-(hash22(c+floor(a)*3.1)-.5)*.5; float r = length(o); g += o/(r+1e-3)*sin((r-ph*.46)*46.)*exp(-abs(r-ph*.46)*24.)*(1.-ph)*step(h,.25+.75*uStreet.z); } return g; }
/** Adds the water to the light c of the ground below it. film: share of the film, pud: standing water, s: unevenness of the film */
vec3 gloss(vec3 c, vec3 p, vec3 n, float film, float pud, float s, float grain, float sun, float D){ float w = max(film, pud); if (w < .003) return c; vec3 v = (p-uCam)/D; float px = uPx*D, near = 1.-smoothstep(.02,.09,px);
  vec2 g = (noise(p.xy*.31).rg-noise(p.xy*.31+.017).rg)*.035*(1.-pud)*(1.-smoothstep(.03,.2,px))+(noise(p.xy*3.1).gb-.5)*s*.35*near*(1.-pud); if (uStreet.z > 0. && near > 0.) g += drops(p.xy)*near*(.045*pud+.012)*(.4+.6*uStreet.z); vec3 N = normalize(vec3(mix(n.xy,vec2(0.),pud*.7)+g, n.z)); s = mix(s, .008+.022*uStreet.z, pud); s = mix(s, s*1.15, grain);
  float nv = clamp(-dot(v,N),.012,1.), F = .02+.98*pow(1.-nv, 5.*exp(-2.69*s))/(1.+22.7*pow(s,1.5)), j = ign(gl_FragCoord.xy); vec3 r = reflect(v,N); r.z = abs(r.z)+.004; r = normalize(r); vec3 e = wetRay(r, s, wetSee(p,r,s,nv,D,j));
  vec3 h = normalize(uSunDir-v); float hn = max(dot(h,N),1e-3), b = 1.42*s+.012, t2 = (1.-hn*hn)/(hn*hn*b*b), L = exp(-t2)/(PI*b*b*hn*hn*hn*hn); if (uSunCol.g > 1e-4 && uGrey < .99) e += uSunCol*sun*max(1.-uGrey*1.08,0.)*min(L*.8/max(nv,.12), 60.);
  if (uNight > .02 && uStreet.x < .999) { vec4 l = texture(uLampT,(p.xy-uBoard.xy)/uBoard.zw); if (l.r > 1e-4) { vec2 d = l.gb/l.r; vec3 q = normalize(vec3(d, sqrt(max(1.-min(dot(d,d),.98),.02)))), H = normalize(q-v); float k = max(dot(H,N),1e-3), B = b+.05; e += lampCol(l)*l.r*uNight*min(exp(-(1.-k*k)/(k*k*B*B))/(PI*B*B)*.9/max(nv,.12), 26.)*(1.-uStreet.x); } }
  vec3 add = e*F*w; c = c*(1.-F*w); float a = dot(add,vec3(.3,.59,.11)); soft_ = mix(soft_, -.6, a/max(a+dot(c,vec3(.3,.59,.11)),1e-6)); return c+add; }
`;
