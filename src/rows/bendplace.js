// The bend of Khizanishvili street between the amusement park and the church of St George, y -270 to 12: lamps, trees, bare ground, the yard before the tower.
// Read off street photographs of June 2024 (KartaView, CC BY-SA 4.0), each place from two to five of them: good to about half a metre. Assumed: one lamp of the
// east side, (-27.2, -66.8), and trees that stand behind others.
import { BARS } from './funplace.js';

/** West kerb: slim black lamps; east kerb: old grey ones with a bent neck. [x, y, where the arm points, height in dm] */
const WEST = -0.49, EAST = 2.65, OLD = 80;
export const LAMPS = [[-20, -22.2, WEST], [-33.7, -49.6, WEST], [-47.8, -77, WEST], [-60.6, -102.6, WEST], [-73.5, -127, WEST], [-85.5, -152, WEST], [-98, -178.4, -0.4], [-109.8, -206.1, -0.3], [-120.6, -238.3, -0.12],
  ...[[-27.2, -66.8], [-39, -90.6], [-51.2, -114], [-63.2, -133.4], [-74.5, -156], [-86, -178.5]].map(([x, y]) => [x, y, EAST, OLD])];
/** Where the lamps set by rule go */
const near = (L, r = 1.5) => L.map(([x, y]) => [x - r, y - r, x + r, y + r]);
export const LAMPED = near([[-74.4, -155.6], [-98.4, -177.2], [-99.2, -209.6], [-21.9, -55.2], [-46.4, -76.3], [-49.8, -108.4], [-74.2, -129.3], [-104.2, -225], [-75.5, -194.2], [-66.6, -160.6], [-57.8, -144.9], [-97.9, -234.1]]);
/** Places along a line, out metres to its left, every gap metres; h: heights in turn */
const row = ([a, b], out, gap, kind, h, r) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / l, s = (b[1] - a[1]) / l, n = Math.floor(l / gap); return Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) * l) / n + 0.9 * Math.sin(i * 2.7), d = out + 0.7 * Math.sin(i * 1.9); return [a[0] + c * t - s * d, a[1] + s * t + c * d, kind[i % kind.length], h[i % h.length], ...(r ? [r] : [])]; }); };
const [NEAR, FAR] = BARS.slice(4), at = (y) => { const [a, b] = FAR.slice(y < FAR[1][1] ? 1 : 0), t = (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, y]; };
export const TREES = [
  // behind the fence of the park: dark spruces, then limes; across the way into the park tall spruces, light leafy trees by the bus shelter
  ...row([[-17, -51.4], [-28, -72.3]], 2.2, 3.4, 'D', [8.4, 9.2, 7.8, 8.8]), ...row([[-29.5, -75.2], NEAR[2]], 2.4, 4.6, 'B', [9, 10.2, 8.4, 9.6, 10.4], 0.38), ...row([FAR[0], at(-180)], 2.4, 3.3, 'D', [12.4, 10.6, 13.8, 11.4, 12.8, 10.2]), ...row([at(-181), FAR[2]], 2.4, 4.2, 'F', [9.4, 10.2, 8.6]),
  // before the five-storey building: young cypresses, spruces, a bush
  [-106.8, -187, 'C', 3.4], [-103.6, -182, 'C', 4], [-102.6, -178.6, 'D', 5, 0.3], [-106, -182.4, 'D', 5.4, 0.28], [-107.6, -181.2, 'C', 6.2], [-104.6, -177.6, 'D', 4.3, 0.28], [-103.4, -176.8, 'C', 3], [-107.6, -175.4, 'D', 5, 0.28], [-105.8, -174.8, 'C', 2.3], [-110.5, -171.4, 'C', 4.4], [-109.6, -169.6, 'C', 4],
  [-107.5, -165, 'F', 4.8, 0.5], [-110, -190.8, 'F', 6, 0.46], [-112.6, -194, 'F', 6.6, 0.46], [-113, -188.8, 'F', 7, 0.44], [-114.4, -203.6, 'D', 2.4, 0.3],
  // big plane trees beyond the side street
  [-99.6, -150.6, 'B', 21], [-93, -143.4, 'B', 19], [-103, -143.6, 'B', 20], [-107.5, -154, 'B', 18], [-113.5, -146.5, 'B', 18],
];
/** Along the foot of the wall of blocks: from its foot to the kerb */
const STRIP = Array.from({ length: 25 }, (_, i) => { const y = -87 + i * 4, x = -35.4 + (y + 45.4) * 0.5075; return [x + 0.4, y, x + 9.5, y + 4]; });
export const BARE = [...STRIP, [-78, -116, -57.5, -86], [-125, -187, -92, -140], [-98, -131, -74, -112], [-101, -215, -95, -209], [-92, -166, -78, -136], [-58.8, -93, -50, -80]];
/** No railing along the kerb before the tower and the coffee house */
export const OPEN = [[-76, -127, -58, -102]];
export const SURFACES = [
  // the yard: asphalt up to the glass of the tower, a way over the pavement, dry grass by the coffee house and along the wall of blocks
  ['asphalt', [[-58.6, -87.6], [-73.6, -87.6], [-73.6, -112.2], [-70.6, -114.4], [-66.8, -109.2], [-59.6, -95.4]]], ['asphalt', [[-59.4, -102.4], [-62.6, -108.6], [-65.8, -107.4], [-61.6, -99.6]]], ['verge', [[-73.6, -111.6], [-70.8, -114.2], [-73, -118.2], [-76.6, -117.6], [-75.4, -113.2]]], ['slabs', [[-81, -128.4], [-77, -128.8], [-72.8, -118.4], [-76.9, -118], [-80.1, -126.1]]],
  ['verge', [[-55.4, -85], [-35.4, -45.4], [-20.7, -16.5], [-12.4, 0], [-6.1, 12.4], [-2.4, 12.3], [-8.9, -0.3], [-28, -37.1], [-52.7, -84.6]]],
  // grass up to the low wall before the five-storey building
  ['verge', [[-87.6, -147.6], [-95.8, -165], [-111.6, -200], [-120, -218.6], [-125, -216], [-116.5, -197.5], [-101.2, -163], [-93.4, -146]]],
];
/** Cars in the yard before the tower */
export const CARS = [[-61.8, -94.4, 2.35], [-67.4, -98.6, 2.5], [-69.4, -103.6, 2.2]];
