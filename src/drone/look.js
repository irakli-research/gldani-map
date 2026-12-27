// How the drone's own arms and propellers are drawn. They hang on the camera, so they never move in the picture; only the light on them does.
import { BLADES, M } from './form.js';

/** They are far closer than anything else may come. Pressed into the thinnest front slice of the depth, they need no nearer near plane, which would make far walls flicker */
const FRONT = 'uniform mat4 uEye; uniform mat3 uTurn; vec4 front(vec3 p){ vec4 q = uEye*vec4(p,1.); q.z = q.w*(-1.+.0009*clamp(-p.z*2.,0.,1.)); return q; }';
export const PART_VS = /* glsl */ `${FRONT} in vec3 position, aN; in vec4 aM; out vec3 vP, vN; out vec4 vM; void main(){ vP = uCam+uTurn*position; vN = uTurn*aN; vM = aM; gl_Position = front(position); }`;
/** uGo: angle of the blades left and right, how hard they work */
export const PART_FS = /* glsl */ `in vec3 vP, vN; in vec4 vM; out vec4 o; void main(){ int m = int(vM.w+.5); vec3 n = normalize(vN), alb = vec3(.02), em = vec3(0.); float rough = .5, metal = 0., ao = 1.;
  if (m == ${M.carbon}) { vec2 q = vM.xy*440.; q = vec2(q.x+q.y,q.x-q.y); vec2 i = floor(q), f = fract(q); float over = mod(i.x+i.y,2.); vec2 t = over > .5 ? f : f.yx; float w = .55+.45*sin(3.1416*t.y); alb = vec3(.016,.017,.019)*(.7+.9*over)*w; rough = mix(.30,.42,over); }
  else if (m == ${M.bell}) { alb = vec3(.030,.031,.034); metal = .6; rough = .34; } else if (m == ${M.ring}) { alb = vec3(.86,.17,.012); rough = .30; metal = .3; }
  else { alb = vec3(.42,.42,.43); metal = 1.; rough = .32; } if (m == ${M.screw}) alb *= .35;
  float sun = sunShadow(vP,vec3(0.,0.,1.)); vec3 c = shade(alb,n,vP,rough,metal,ao,sun); o = vec4(c,-1.); }`;

export const DISC_VS = /* glsl */ `${FRONT} in vec3 position, aAt; out vec3 vA, vP; void main(){ vA = aAt; vP = uCam+uTurn*position; gl_Position = front(position); }`;
/** Turning blades as a small camera shows them: a veil of colour with the shades of the blades in it, which seem to creep round slowly */
export const DISC_FS = /* glsl */ `in vec3 vA, vP; out vec4 o; uniform vec4 uGo; void main(){ float r = length(vA.xy), a = atan(vA.y,vA.x)*vA.z; if (r > 1.02 || r < .09) discard; float w = max(fwidth(r),1e-4), in1 = smoothstep(1.+w,1.-w,r);
  float turn = vA.z < 0. ? uGo.x : uGo.y, b = fract((a+r*.85)*${(BLADES / (2 * Math.PI)).toFixed(5)}+turn), chord = mix(.44,.20,smoothstep(.15,1.,r)), sharp = smoothstep(0.,.10,b)*smoothstep(chord+.24,chord*.55,b), veil = mix(.30,.13,smoothstep(.1,.95,r)); float al = in1*(veil*.55+sharp*.30*uGo.w)*mix(.75,1.15,smoothstep(.72,.98,r));
  vec3 up = vec3(0.,0.,1.), v = normalize(vP-uCam); float sun = sunShadow(vP,up); vec3 alb = vec3(.92,.25,.035), c = shade(alb,up,vP,.35,0.,1.,sun); vec3 back = uSunCol*sun*alb*.22; c += back; // the sun shines through the plastic
  o = vec4(c*al, al); }`;
