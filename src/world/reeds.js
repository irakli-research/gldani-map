// The reeds round the lakes: beds many metres wide, thickest on the south-western shores, straw and earth coloured, a little greener in summer.
// Where they stand is traced from satellite pictures. Each bed is a rough blanket of tips, with standing stalks, leaves and plumes over and around it.
import { material, geometry, tier } from '../gfx/common.js';
import { mirrored } from '../gfx/mirror.js';
import { hash, clamp, smooth } from '../util.js';
import { pip } from '../data.js';

/** Outlines in board metres. h: height; red: share of the rusty kind; sw: the south-western shores, sown closest */
export const BEDS = [
  { sw: true, red: 0.75, h: 2.5, ring: [[-527, 924], [-506, 931], [-494, 927], [-484, 917], [-482, 896], [-494, 873], [-484, 859], [-478, 853], [-458, 846], [-449, 824], [-441, 813], [-470, 812.5], [-500, 818], [-517, 832], [-527, 847], [-524, 860], [-511, 867], [-515, 878], [-513, 890], [-514, 903], [-524, 912]] }, // პატარა ტბა, the corner by the bend of the path
  { sw: true, red: 0.35, h: 2.7, ring: [[-104, 1530], [-109, 1514], [-70, 1492], [-38, 1470], [-28, 1452], [0, 1439], [20, 1435], [60, 1419], [100, 1404], [150, 1387], [200, 1375], [250, 1361], [290, 1352], [330, 1349], [375, 1344], [398, 1350], [404, 1360], [388, 1366], [368, 1371], [350, 1382], [320, 1385], [306, 1383], [290, 1393], [255, 1395], [240, 1388], [225, 1395], [200, 1400], [170, 1408], [150, 1420], [125, 1430], [100, 1428], [70, 1436], [40, 1450], [20, 1460], [0, 1470], [-25, 1484], [-50, 1500]] }, // the long southern shore of დიდი ტბა
  { sw: true, red: 0.45, h: 2.7, ring: [[-197, 1660], [-190, 1668], [-178, 1652], [-169, 1628], [-148, 1618], [-134, 1607], [-138, 1594], [-127, 1583], [-102, 1575], [-99, 1550], [-107, 1532], [-130, 1534], [-150, 1540], [-175, 1549], [-200, 1559], [-222, 1569], [-226, 1580], [-200, 1586], [-186, 1595], [-174, 1605], [-182, 1616], [-196, 1640]] }, // east of the headland
  { sw: true, red: 0.3, h: 2.5, ring: [[-262, 1588], [-270, 1608], [-275, 1602], [-300, 1618], [-324, 1638], [-334, 1656], [-318, 1660], [-298, 1645], [-292, 1634], [-277, 1628], [-266, 1624], [-254, 1634], [-246, 1650], [-234, 1662], [-228, 1652], [-237, 1640], [-246, 1625], [-252, 1610], [-255, 1594]] }, // west of it
  { red: 0.15, h: 2.6, ring: [[-373, 1755], [-370, 1800], [-364, 1850], [-355, 1895], [-343, 1916], [-333, 1928], [-310, 1927], [-290, 1930], [-275, 1935], [-262, 1935], [-245, 1943], [-225, 1942], [-205, 1935], [-185, 1930], [-170, 1915], [-150, 1908], [-130, 1910], [-110, 1900], [-85, 1893], [-75, 1880], [-55, 1862], [-40, 1865], [-20, 1868], [5, 1858], [20, 1848], [40, 1842], [55, 1845], [70, 1850], [85, 1862], [80, 1878], [40, 1870], [15, 1870], [5, 1880], [-20, 1890], [-48, 1895], [-50, 1910], [-70, 1920], [-90, 1928], [-110, 1935], [-130, 1940], [-150, 1945], [-175, 1950], [-195, 1960], [-220, 1966], [-247, 1968], [-258, 1974], [-272, 1965], [-285, 1958], [-300, 1955], [-315, 1955], [-328, 1965], [-336, 1975], [-345, 1965], [-365, 1955], [-378, 1940], [-385, 1905], [-384, 1870], [-388, 1830], [-392, 1795], [-385, 1760]] },
  { red: 0.2, h: 2.6, ring: [[130, 1745], [145, 1762], [165, 1765], [185, 1755], [200, 1740], [225, 1718], [250, 1715], [275, 1735], [290, 1730], [300, 1715], [330, 1722], [350, 1718], [365, 1708], [380, 1700], [365, 1696], [340, 1700], [320, 1702], [290, 1700], [265, 1700], [245, 1688], [235, 1687], [210, 1695], [190, 1690], [175, 1690], [168, 1700], [165, 1712], [145, 1728]] },
  { red: 0.2, h: 2.4, ring: [[455, 1672], [470, 1671], [505, 1656], [530, 1641], [546, 1613], [554, 1590], [547, 1584], [535, 1600], [529, 1620], [514, 1640], [490, 1645], [465, 1655]] },
  { red: 0.3, h: 2.4, ring: [[404, 1348], [418, 1350], [438, 1361], [453, 1379], [468, 1394], [483, 1404], [503, 1414], [522, 1430], [537, 1445], [543, 1466], [547, 1500], [535, 1502], [528, 1470], [513, 1442], [499, 1429], [479, 1417], [454, 1402], [430, 1378], [409, 1361]] },
];
/** Nearest edge of a ring, metres; negative outside */
export function depthIn(R, x, y) { let q = 1e9; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [ax, ay] = R[j], u = R[i][0] - ax, v = R[i][1] - ay, t = clamp(((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1)); q = Math.min(q, Math.hypot(x - ax - u * t, y - ay - v * t)); } return pip(R, x, y) ? q : -q; }
const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), h = (a, b) => hash(a * 127 + b * 311 + 17); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
/** How far inside a bed with a frayed edge */
export const inBed = (b, x, y) => depthIn(b.ring, x, y) + (vnoise(x * 0.16, y * 0.16) - 0.45) * 5 + (vnoise(x * 0.6 + 40, y * 0.6) - 0.5) * 1.6;

const STRAW = /* glsl */ `vec3 straw(float h, float red){ vec3 a = mix(vec3(.255,.190,.105), vec3(.375,.300,.185), h), b = mix(vec3(.225,.118,.060), vec3(.300,.175,.092), h); a = mix(a, b, red); return mix(a, mix(vec3(.135,.160,.055), vec3(.215,.215,.090), h), uSummer*.45*(1.-.55*red)); }`;

export class Reeds {
  constructor(e, d) {
    this.e = e; this.beds = []; const step = [1.9, 1.5, 1.15, 1][tier.level], cell = [2.4, 1.8, 1.5, 1.5][tier.level], levels = d.lakes.map((l) => ({ ring: l.ring, z: l.level - d.datum + 0.22 }));
    /** What a stalk stands on: the bed under the water, or the bank */
    const foot = (x, y) => { const g = d.ground(x, y); for (const l of levels) if (pip(l.ring, x, y)) return Math.max(g, l.z - 0.5); return g; };
    const top = this.top(), stalk = this.stalk(), q = [], uv = [], qi = []; for (let c = 0; c < 2; c++) { const x = Math.cos(c * 1.57 + 0.3), y = Math.sin(c * 1.57 + 0.3), o = q.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { q.push(x * u, y * u, v); uv.push(u * 0.5 + 0.5, v); } qi.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    BEDS.forEach((b, n) => {
      const xs = b.ring.map((p) => p[0]), ys = b.ring.map((p) => p[1]), x0 = Math.min(...xs) - 3, x1 = Math.max(...xs) + 3, y0 = Math.min(...ys) - 3, y1 = Math.max(...ys) + 3, dense = b.sw ? 0.86 : 1.12, S = step * dense, A = [], H = [];
      for (let j = 0, y = y0; y < y1; y += S, j++) for (let i = 0, x = x0; x < x1; x += S, i++) { const k = i * 131 + j * 977 + n * 5171, px = x + (hash(k) - 0.5) * S * 1.2, py = y + (hash(k + 0.5) - 0.5) * S * 1.2, f = inBed(b, px, py); if (f < -0.6 || (f < 0.5 && hash(k + 0.7) < 0.45)) continue; const tall = b.h * (0.72 + 0.42 * hash(k + 0.2)) * (0.78 + 0.22 * smooth(0, 3, f)); A.push(px, py, foot(px, py) - 0.05, hash(k + 0.9) * 3.14); H.push(tall, clamp(b.red * 1.5 * vnoise(px * 0.07, py * 0.07 + 9) + b.red * 0.25)); }
      // the blanket of tips
      const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, at = new Int32Array(nx * ny).fill(-1), P = [], K = [], ix = [], F = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[j * nx + i] = inBed(b, x0 + i * cell, y0 + j * cell);
      const point = (i, j) => { const k = j * nx + i; if (at[k] < 0) { const x = x0 + i * cell, y = y0 + j * cell, f = smooth(-0.3, 2.2, F[k]), z = foot(x, y); at[k] = P.length / 3; const h = b.h * f * (0.62 + 0.24 * hash(k * 1.7 + n)); P.push(x, y, z + h); K.push(h, f, clamp(b.red * 1.5 * vnoise(x * 0.07, y * 0.07 + 9) + b.red * 0.25)); } return at[k]; };
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; if (Math.max(F[k], F[k + 1], F[k + nx], F[k + nx + 1]) < 0) continue; const [a, c, g, h] = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)]; (i + j) % 2 ? ix.push(a, c, g, a, g, h) : ix.push(a, c, h, c, g, h); }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sphere = [cx, cy, P[2], Math.hypot(x1 - x0, y1 - y0) / 2 + 4], mesh = mirrored(e.add(geometry({ position: [new Float32Array(P), 3], aK: [new Float32Array(K), 3] }, new Uint32Array(ix), sphere), top, { order: 3, cull: true }));
      const cards = mirrored(e.add(geometry({ position: [new Float32Array(q), 3], uv: [new Float32Array(uv), 2], iA: [new Float32Array(A), 4, false, true], iH: [new Float32Array(H), 2, false, true] }, new Uint16Array(qi), sphere, H.length / 2), stalk, { order: 3 })); this.beds.push({ mesh, cards, x: cx, y: cy, z: P[2], R: sphere[3], n: H.length / 2, tris: ix.length / 3 });
    });
  }
  top() {
    return material(`in vec3 position, aK; out vec3 vP, vK; void main(){ vP = position; vK = vec3(aK.yz,smoothstep(38.,95.,length(uCam-position))); vP.z -= aK.x*.72*(1.-vK.z); vP.xy += uWind*.02*aK.y*sin(uTime*1.3+position.x*.21+position.y*.17); gl_Position = uVP*vec4(vP,1.); }`, /* glsl */ `in vec3 vP, vK; out vec4 o; ${STRAW}
void main(){ if (vK.x < .2+.55*noise(vP.xy*.9).g) discard; float dist = length(uCam-vP), px = dist*uPx, a = noise(vP.xy*.43).g, b = noise(vP.yx*1.13+.4).g, c = noise(vP.xy*3.1).b, big = noise(vP.xy*.031).r; float gap = mix(b*.55+c*.45, .5, smoothstep(.12,.7,px)); if (gap < mix(.52,.30,smoothstep(.2,.8,vK.x))*vK.z) discard; // near the eye the stalks stand for themselves over a dark floor of fallen leaves
  float s = .06, dx = noise(vP.xy*.43+vec2(s,0.)).g-a, dy = noise(vP.xy*.43+vec2(0.,s)).g-a; vec3 n = normalize(vec3(-vec2(dx,dy)*mix(4.,1.2,smoothstep(.15,.9,px)),1.)); float h = clamp(.5+(a-.5)*1.5+(c-.5)*.8*smoothstep(.5,.1,px),0.,1.), hole = mix(smoothstep(.28,.62,a*.6+b*.4), .8, smoothstep(.15,.9,px)*.7);
  vec3 alb = straw(h, clamp(vK.y+(big-.5)*.5,0.,1.))*mix(.42,1.,hole)*mix(.45,1.,smoothstep(.15,.9,vK.x))*mix(.30,1.,vK.z); float r = .95; alb = snowy(alb,.62,vP.xy,r); float sun = sunShadow(vP+uSunDir*.4,vec3(0,0,1)); o = vec4(fog(shade(alb,n,vP,r,0.,mix(.6,1.,hole),sun),vP),soft_); }`, {}, { side: 2 });
  }
  stalk() {
    return material(`in vec3 position; in vec2 uv; in vec4 iA; in vec2 iH; out vec3 vP; out vec2 vUv; flat out vec2 vS; void main(){ float c = cos(iA.w), s = sin(iA.w), r = 1.05; vec3 p = vec3((position.x*c-position.y*s)*r, (position.x*s+position.y*c)*r, position.z*iH.x); p.xy += (uWind*.028+.02)*position.z*position.z*sin(uTime*1.5+iA.x*.31+iA.y*.23); vP = iA.xyz+p; vUv = uv; vS = vec2(iA.w*31.7, iH.y); gl_Position = uVP*vec4(vP,1.); }`, /* glsl */ `in vec3 vP; in vec2 vUv; flat in vec2 vS; out vec4 o; ${STRAW}
void main(){ float dist = length(uCam-vP), y = vUv.y, wide = dist*uPx/2.1, hit = 0., tone = .5, head = 0.; // two rows of stalks, one behind the other
  for (int i = 0; i < 2; i++) { float N = i == 0 ? 13. : 17., x = vUv.x*N+float(i)*.37, id = floor(x); for (int j = -1; j <= 1; j++) { float k = id+float(j), h = hash1(k*7.3+vS.x+float(i)*31.), h2 = hash1(k*3.1+vS.x*1.7+float(i)*11.), t = .50+.50*sqrt(h), bend = (h2-.5)*1.5*y*y, f = x-(k+.5+(h-.5)*.6)-bend; if (k < 0. || k >= N) continue; float w = max(.085*(1.-.5*y/t), wide*N*.42);
      if (y < t && abs(f) < w) { hit = 1.; tone = h2; }
      float p = (y-(t-.17))/.17; if (h2 > .28 && p > 0. && p < 1.) { float g = .30*sqrt(sin(PI*p))*(1.-.45*p)*(.72+.28*noise(vec2(x*.9,y*5.)).b*1.4); if (abs(f-p*.12) < max(g,wide*N*.4)) { hit = 1.; head = 1.; tone = h2; } }
      for (int l = 0; l < 2; l++) { float y0 = .16+.27*float(l)+.16*hash1(h*91.+float(l)*5.), s = (y-y0)/(.20+.08*h), side = (h2 > .5 ? 1. : -1.)*(l == 0 ? 1. : -1.); if (y0 < t-.2 && s > 0. && s < 1. && abs(f-side*(.92*s-.25*s*s)) < .13*(1.-s)+wide*N*.2) { hit = 1.; tone = h; } } } }
  if (hit < .5) discard; vec3 alb = straw(tone, vS.y); alb = mix(alb, mix(vec3(.235,.165,.105),vec3(.300,.235,.160),tone), head*.75)*mix(.42,1.,smoothstep(0.,.75,y)); float r = .9; alb = mix(alb, vec3(.8,.83,.87), uSnow*head*.6);
  vec3 nn = normalize(vec3((uCam.xy-vP.xy)/max(dist,.1),.75)); float sun = sunShadow(vP+uSunDir*.5,nn), through = pow(max(dot(normalize(vP-uCam),uSunDir),0.),3.); vec3 amb = irradiance(vec3(0,0,1))*mix(.30,1.,y)*.85+lampLight(vP,nn); o = vec4(fog(alb*(uSunCol*sun*(.42+.55*through)*mix(.35,1.,y)+amb),vP),.6); }`, {}, { side: 2 });
  }
  update(w) { const k = w.e.q.near, [x, y, z] = w.eye; for (const b of this.beds) { const D = Math.max(Math.hypot(x - b.x, y - b.y, z - b.z) - b.R, 0); this.e.show(b.cards, D < 520 * k); this.e.show(b.mesh, D < 6000); } }
}
