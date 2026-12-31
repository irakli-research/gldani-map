// Cash and pay machines in the open: where they stand, which way they look, whose they are. The mark of a bank belongs to its machine, so both take their place from here.
const PI = Math.PI;
/** Machines seen on street photographs (KartaView and Mapillary, June 2024), placed from two or three pictures each: [place or null, x, y, side the screen looks to, form].
    Those on the kerb turn their backs to the road. No name can be read on the pictures: orange ones are taken for Bank of Georgia, as OpenStreetMap has it for those it knows */
export const SEEN = [
  // Vekua street: by the stop of the pomegranate square; the east pavement
  ['n10939932925', 289.3, 791.2, PI, 'wave'], ['n11013825478', -7.8, -1172.1, 0, 'wave'], ['n11013825513', -8.4, -1233.7, 0, 'wave'], ['ch:pay-vekua-1', -8.9, -1262.6, 0, 'hood'], ['ch:pay-vekua-2', -9.4, -1283.4, 0, 'hood'], ['ch:pay-vekua-3', -9, -1294.3, 0, 'wave'],
  ['ch:pay-vekua-4', -6.8, -1291, PI, 'wave'], ['n11013825416', -4.9, -1148, PI, 'wave'], ['n12445349540', -6.2, -1139, PI, 'visor'],
  // Khizanishvili street, west pavement, then the pair before the shops across the street
  ['n11013764481', -132.9, -1211.4, PI, 'gold'], ['ch:pay-khizanishvili-1', -133, -1229.6, PI, 'gold'], ['n10939932955', -133.4, -1251, PI, 'hood'], ['n11013825398', -133.9, -1294.6, PI, 'wave'], ['n11013825388', -135.6, -1381, PI, 'wave'],
  // beside the steps of the bakery Madart, where the map has it on them: moved to the north corner (assumed)
  ['n12437228396', -108, -505.6, PI, 'visor'],
  // by the bakery kiosk south of the footbridge
  [null, -132.7, -918.9, 0.3, 'yellow'],
  // corner of the market street
  [null, -1.2, -1159.6, PI, 'orange'],
  ['n10939932978', -112.3, -1141.9, PI, 'pale'], [null, -112.4, -1140.9, PI, 'yellow'],
];
export const FORMS = ['wave', 'hood', 'gold', 'pale', 'visor', 'yellow', 'orange', 'blue', 'grey'];
const BRAND = { 'საქართველოს ბანკი': ['wave', 'orange'], 'თიბისი ბანკი': ['visor', 'blue'] }, NEAR = 3, HALF = 0.36;
/** Nearest wall to a point: { d, x, y } and nx, ny out of the wall */
function wall(grid, x, y, r) {
  let best = null; for (const b of grid.near(x, y)) { if (b.kind === 11) continue; const R = b.rings[0]; for (let i = 0; i < R.length; i++) { const [ax, ay] = R[i], [bx, by] = R[(i + 1) % R.length], ux = bx - ax, uy = by - ay, L = ux * ux + uy * uy; if (L < 0.01) continue; const k = Math.min(Math.max(((x - ax) * ux + (y - ay) * uy) / L, 0), 1), px = ax + ux * k, py = ay + uy * k, d = Math.hypot(x - px, y - py); if (d < r && (!best || d < best.d)) best = { d, x: px, y: py, nx: uy / Math.sqrt(L), ny: -ux / Math.sqrt(L) }; } } return best;
}
/** Sets the machines of the board. Those mapped inside a building stand behind its front or in its wall: they get no body of their own and their mark stays on the front.
    Changes the furniture of `st`, gives `st.machines` = [{ x, y, a, form, id }] and `place.stand` = [x, y] to every place that has one */
export function machines(st, places, grid) {
  const B = st.bin, pay = st.furn.indexOf('terminal'), rest = [...B.f_k.keys()].filter((i) => B.f_k[i] === pay).map((i) => ({ x: st.f_xy[i * 2], y: st.f_xy[i * 2 + 1], a: st.f_a[i] })), by = new Map(places.map((p) => [p.id, p])), out = [], shut = (x, y) => { const b = grid.at(x, y); return b && b.kind !== 11; };
  for (const [id, x, y, a, form] of SEEN) { out.push({ x, y, a, form, id }); if (by.has(id)) by.get(id).stand = [x, y]; }
  const pairs = places.filter((p) => (p.cat === 'atm' || p.cat === 'terminal') && !p.stand).flatMap((p) => rest.map((m) => ({ p, m, d: Math.hypot(p.x - m.x, p.y - m.y) }))).filter((q) => q.d < NEAR).sort((a, b) => a.d - b.d), used = new Set();
  for (const { p, m } of pairs) {
    if (used.has(m) || used.has(p)) continue; used.add(m).add(p); let { x, y, a } = m; if (shut(x, y)) continue;
    const w = wall(grid, x, y, 5); if (w) { const t = Math.atan2(w.ny, w.nx); a = w.d < 2 ? t : t + PI; if (w.d < HALF) { x = w.x + w.nx * HALF; y = w.y + w.ny * HALF; if (shut(x, y)) continue; } } // by the wall it looks to the street, out on the pavement to the shops
    const f = (BRAND[p.ka] || ['grey', 'grey'])[p.cat === 'atm' ? 1 : 0]; out.push({ x, y, a, form: f, id: p.id }); p.stand = [x, y];
  }
  const keep = [...B.f_k.keys()].filter((i) => B.f_k[i] !== pay), h = B.f_h[B.f_k.indexOf(pay)] || 17;
  st.f_xy = Float32Array.from([...keep.flatMap((i) => [st.f_xy[i * 2], st.f_xy[i * 2 + 1]]), ...out.flatMap((m) => [m.x, m.y])]); st.f_a = Float32Array.from([...keep.map((i) => st.f_a[i]), ...out.map((m) => m.a)]);
  B.f_k = B.f_k.constructor.from([...keep.map((i) => B.f_k[i]), ...out.map(() => pay)]); B.f_h = B.f_h.constructor.from([...keep.map((i) => B.f_h[i]), ...out.map(() => h)]); st.machines = out; return out;
}
