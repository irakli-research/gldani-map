// Flats that are offered on the map. Each hangs on its block (osm), on a wall of it, on bays of that wall and on a storey, so the map can work out its light, its view and its ways by itself.
// There is one so far, and it is INVENTED, to show what an offer would look like: nobody sells it. No name, number of a flat or telephone stands here, and an invented flat never gets one.
/** osm: the block; floor: counted from 1; front, back: the wall, its first bay and how many bays (as src/world/facade.js divides them), out: how far the balcony stands out; made: what is made up is said on the card
 *  plan: rooms as [kind, x, y, width, depth, m²] in metres, x along the front from its left end as seen from above, y from the front inwards */
export const FLATS = [{
  id: 'sample-105', made: true, osm: 293014949, floor: 7, usd: 85000, m2: 72, rooms: 3, beds: 2, state: 'renewed', heat: 'gas',
  front: { wall: 3, bay: 24, bays: 3, out: 1.25 }, back: { wall: 1, bay: 34, bays: 2, out: 0.3 },
  plan: [['bed', 0, 0, 2.58, 5, 12.3], ['live', 2.58, 0, 5.16, 4.6, 22.6], ['balc', 5.16, -1.1, 2.58, 1.1, 3], ['bath', 0, 5, 2.58, 2.4, 4.3], ['hall', 2.58, 4.6, 5.16, 2.4, 10.6], ['cook', 0, 7.4, 2.58, 4.2, 8.3], ['bed', 2.58, 7, 2.58, 4.6, 10.9], ['stair', 5.16, 7, 2.58, 4.6, 0]], size: [7.74, 11.6],
}];
/** Prices of a square metre in Gldani, US dollars. Each says what it counts and when, because the three do not count the same */
export const PRICES = [
  { id: 'new', v: 1140, at: '2026-08', url: 'https://ramad.bog.ge/s3/galt/files/1fd0aff4-a716-494a-94b0-e80391ec22b1.pdf', by: 'Galt & Taggart' },
  { id: 'ask', v: 1339, at: '2026-12-31', n: 26, url: 'https://saxliko.ge/analytics/tbilisi/gldani-nadzaladevi', by: 'saxliko.ge' },
];

const next = (R, i) => R[(i + 1) % R.length];
/** One side of a flat: where its windows are. n: the angle its wall faces, at: the middle of the glass at eye height, box: the outline of what it takes of the wall, from out metres before it to deep metres behind it */
export function side(b, floor, { wall, bay, bays, out }, nb) {
  const R = b.rings[0], a = R[wall], e = next(R, wall), L = Math.hypot(e[0] - a[0], e[1] - a[1]), ux = (e[0] - a[0]) / L, uy = (e[1] - a[1]) / L, nx = uy, ny = -ux, bw = L / nb, z = b.zg + b.plinth + (floor - 1) * b.fh, P = (t, o) => [a[0] + ux * t + nx * o, a[1] + uy * t + ny * o], t0 = bay * bw, t1 = (bay + bays) * bw;
  return { n: Math.atan2(ny, nx), z, at: [...P((t0 + t1) / 2, 0.6), z + 1.6], ends: [P(t0, out), P(t1, out)], foot: [P(t0, 0), P(t1, 0)] };
}
/** Points of the compass: 0 north, 1 north-east … 7 north-west. n: an angle on the board, bearing: how the board is turned */
export const compass = (n, bearing) => ((Math.round((90 - (n * 180) / Math.PI + bearing) / 45) % 8) + 8) % 8;
/** The entrance that is nearest to a flat: its number, or null when the block has none that are known */
export function gateOf(b, [x, y]) { let best = 1e9, no = null; for (const [gx, gy, n, back] of b.info?.gates || []) { const d = Math.hypot(gx - x, gy - y); if (!back && d < best) { best = d; no = n; } } return no; }
