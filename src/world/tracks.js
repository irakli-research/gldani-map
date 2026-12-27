// Where wheels run: two tracks in every driving lane, on through the junctions. They are painted into the ground maps' class (ground.js), not into their colour, and only
// once it rains or snows: there wheels press the water out of the asphalt and melt the snow, while water gathers at the kerbs, where no lane lies.
import { network, ways, connect } from '../traffic/net.js';
import { clamp } from '../util.js';

/** Steps of the 255 of a map's class: asphalt off the lanes (beside the kerb), asphalt in general, the middle of a wheel track */
export const EDGE = 0, OPEN = 4, TRACK = 15;
/** Metres from the middle of a lane to the middle of a track, and how far the wheels of different cars spread about it */
export const GAUGE = 0.76, SPREAD = 0.2;
/** The same for buses, and half the width of their lane */
export const AXLE = 1, WIDE = 1.6;
/** How clearly the tracks show, by the class of a street: avenues, streets, side streets, yards */
const BUSY = [1, 0.95, 0.85, 0.6];

/** Bands along all lanes. P: places; U: metres to the side of the lane's middle, half the width of the band, how clear its tracks are */
export function tracks(net, own = []) {
  const P = [], U = [], I = [], band = (L, half, k, fit = 1) => {
    const n = L.length; for (let i = 0; i < n; i++) { const a = L[Math.max(i - 1, 0)], b = L[i], c = L[Math.min(i + 1, n - 1)], u = unit(a, b) || unit(b, c), v = unit(b, c) || u; if (!u) return; const q = 1 / Math.max(1 + u[0] * v[0] + u[1] * v[1], 0.6), m = [-(u[1] + v[1]) * q * half, (u[0] + v[0]) * q * half], o = P.length / 2; P.push(b[0] + m[0], b[1] + m[1], b[0] - m[0], b[1] - m[1]); U.push(half * fit, half * fit, k, -half * fit, half * fit, k); if (i) I.push(o - 2, o - 1, o, o - 1, o + 1, o); }
  };
  const wide = (d) => { const o = d.lanes.map((l) => l.off), gap = o.length > 1 ? Math.abs(o[0] - o[1]) : d.e.w / 2; return clamp(gap / 2, 1.2, 1.8); };
  for (const d of net.dirs) { if (d.one && d.back) continue; /* a lane for one car at a time is there once, not once for each direction */ const k = BUSY[d.c] ?? 0.6, h = wide(d); for (const l of d.lanes) { band(l.P, h, k); if (d.inner) continue; for (const q of ways(net, d)) { if (Math.abs(q.t) > 2.2) continue; const t = q.o.lanes[Math.min(l.k, q.o.lanes.length - 1)], on = Math.abs(q.t) < 0.6; band(connect(net, l, t).P, h, Math.min(k, BUSY[q.o.c] ?? 0.6) * (on ? 1 : 0.55)); } } }
  for (const L of own) band(L, WIDE, 0.9, GAUGE / AXLE);
  return { P: new Float32Array(P), U: new Float32Array(U), I: new Uint32Array(I) };
}
const unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return l > 1e-4 ? [x / l, y / l] : null; };
/** The lane of the buses, which no made-up traffic drives in: beside the yellow lines that bound it, on their left as they are stored. Each line goes on a little, over the crossings where its paint stops */
export function busLane(st) {
  const B = st.bin, out = []; for (let i = 0, v = 0; i < B.l_k.length; v += B.l_n[i++]) { if (!['yellow', 'gap'].includes(st.lines[B.l_k[i]])) continue; const L = []; for (let k = v; k < v + B.l_n[i]; k++) L.push([st.l_xy[k * 2], st.l_xy[k * 2 + 1]]); const n = L.length - 1, a = unit(L[1], L[0]), b = unit(L[n - 1], L[n]); if (!a || !b) continue;
    L[0] = [L[0][0] + a[0] * 3, L[0][1] + a[1] * 3]; L[n] = [L[n][0] + b[0] * 3, L[n][1] + b[1] * 3]; out.push(L.map((p, k) => { const u = unit(L[Math.max(k - 1, 0)], L[Math.min(k + 1, n)]) || b; return [p[0] - u[1] * WIDE, p[1] + u[0] * WIDE]; })); }
  return out;
}
export const lanesOf = (d, st) => tracks(network(st.ways, d.meta, d.signals, d.cross), busLane(st));

export const TRACK_VS = 'in vec2 position; in vec3 aU; out vec3 vU; out vec2 vP; void main(){ vU = aU; vP = position; gl_Position = uVP*vec4(position,0.,1.); }';
/** From afar, where a track is thinner than a pixel of the map, it gets wider and fainter by the same measure */
export const TRACK_FS = `in vec3 vU; in vec2 vP; layout(location=0) out vec4 o; uniform float uPxm; void main(){ float sway = (textureLod(uNoise,vP*.0041,4.).g-.5)*.7, x = abs(vU.x+sway)-${GAUGE}, s = sqrt(${(SPREAD * SPREAD).toFixed(4)}+uPxm*uPxm*.2), a = exp(-x*x/(s*s))*${SPREAD.toFixed(2)}/s, b = exp(-x*x/(s*s+.16))*.22; o = vec4(0.,0.,0.,(${OPEN}.+${TRACK - OPEN}.*min(a+b,1.)*vU.z*(1.-smoothstep(vU.y-.25,vU.y,abs(vU.x))))/255.); }`;
