// Surfaces of the buildings drawn one by one, on top of those of the buildings by the mall.
import { GRAIN } from '../gfx/grainGL.js';
import { surfaces } from '../mall/look.js';
import { S } from './tools.js';

const MORE = /* glsl */ `else if (m == ${S.course}) { // long slabs of travertine in courses of two heights, brown and beige, with veins along them
    float y_ = q.y/.78, b_ = floor(y_), f_ = fract(y_), u_ = f_ < .56 ? 0. : 1., r_ = b_*2.+u_, L_ = mix(1.15,2.7,hash1(r_*1.37+.7)); vec2 p_ = vec2(q.x/L_+hash1(r_*3.1)*7., u_ < .5 ? f_/.56 : (f_-.56)/.44), sz = vec2(L_,u_ < .5 ? .437 : .343), c_ = vec2(floor(p_.x),r_), g_ = vec2(fract(p_.x),p_.y), e_ = fwidth(q)+1e-4; float far_ = smoothstep(.12,.5,max(e_.x*.6,e_.y));
    float h_ = mix(hash2(c_+2.7),.5,far_), t_ = mix(hash2(c_+9.4),.5,far_), v_ = noise(vec2(q.x*.22+t_*9.,q.y*2.6+h_*5.)).g, w_ = noise(vec2(q.x*.8+h_*3.,q.y*9.)).b; vec2 k_ = (.5-abs(g_-.5))*sz; float j_ = max((1.-smoothstep(.006,.006+e_.x,k_.x))*min(1.,.012/e_.x+.1), (1.-smoothstep(.006,.006+e_.y,k_.y))*min(1.,.012/e_.y+.1));
    vec3 a_ = mix(vec3(.80,.77,.76),vec3(1.13,1.08,1.02),h_); a_ = mix(a_,a_*vec3(1.05,.93,.82),smoothstep(.55,.8,t_)*.8); alb *= a_*mix(1.,.72+.5*v_+.14*(w_-.5),1.-.75*far_)*(.92+.16*noise(q*.06).g); alb = mix(alb,alb*1.22+.03,j_*(h_ > .6 ? .55 : -.45)); alb *= 1.-.09*smoothstep(.55,.9,noise(vec2(q.x*.5,q.y*.05)).g); rough = .86; }
  else if (m == ${S.sheet} || m == ${S.rib}) { // iron: waves in sheets of a metre, one paler or browner than the next; or flat with ribs
    float w_ = m == ${S.sheet} ? .165 : .36, p_ = q.x/w_, f_ = smoothstep(.3,.75,fwidth(p_)), c_ = floor(q.x/1.05), h_ = hash1(c_*1.7+floor(q.y/2.6+hash1(c_))*3.1), e_ = m == ${S.sheet} ? .5+.5*cos(p_*6.2832) : smoothstep(.06,.16,.5-abs(fract(p_)-.5)); alb *= mix(mix(m == ${S.sheet} ? .66 : .72,1.05,e_),m == ${S.sheet} ? .87 : .99,f_);
    alb = mix(alb,alb*vec3(1.02,.90,.78),smoothstep(.55,1.,h_)*(m == ${S.sheet} ? .8 : .2))*(.93+.12*h_)*(1.-.22*smoothstep(.55,.85,noise(vec2(q.x*.9,q.y*.10)).g))*(.9+.18*noise(q*.13).b); rough = .7; }
  else if (m == ${S.panel}) { float j_ = grid(q,vec2(1.52,1.52),.007); alb *= (1.-.38*j_)*(.95+.09*noise(q*.13).g); rough = .5; }
  else if (m == ${S.plaster}) { alb *= (.80+.30*noise(q*.09).g)*(.93+.14*noise(q*.7).b)*(1.-.10*smoothstep(.52,.85,noise(vec2(q.x*.42,q.y*.035)).g))*coarse(n, vP, ${GRAIN.plaster}., 2., .85, .5); rough = .92; }`;
export const FS = surfaces({ more: MORE, lit: '1.0', shown: '.4' });
export { VEIL_FS } from '../vekua/look.js';
