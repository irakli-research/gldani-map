// The asphalt square with the traffic circle and the monument with the pomegranate: where they are and what stands around them.
// Circle and square were placed by eye on a satellite picture, the monument is sized after a photograph.
import { into } from '../sport/place.js';

/** Middle of the circle; radius, width and height of its wall; pedestal */
export const AT = { x: 370.2, y: 689.3 }, RING = 3.2, WALL = 0.42, HIGH = 0.64, FOOT = { r: 0.96, h: 0.95 };
/** Edge of the asphalt */
export const SQUARE = [[343.4, 690], [344.6, 683.4], [349.5, 680.6], [356.6, 681.3], [363.7, 683], [376.6, 683], [383.7, 678], [389, 674.2], [399.4, 673.6], [399.4, 706.4], [390.4, 705], [386, 702], [382.4, 698.2], [377, 697.8], [368, 699.3], [358, 700.6], [352, 704.6], [348.6, 709], [342.4, 709.4]];
/** Cars parked on the square: x, y, heading */
const CARS = [[347.2, 690, 1.571], [349.9, 689.8, 1.571], [352.6, 690.1, -1.571], [355.2, 689.9, 1.571], [381.6, 683.9, -0.55], [385.2, 681, 2.55], [390.6, 686.6, 0.03], [390.4, 683.9, 3.16], [383.6, 700, 0.62], [355.2, 701, -0.62]];
export const within = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
/** Is somebody of half width r stopped by the wall of the circle? */
export const stops = (x, y, r = 0.3) => Math.hypot(x - AT.x, y - AT.y) < RING + r;
/** The circle as something that the ways of the people on foot lead round; see Walks.fenced() */
export const BLOCK = { x: AT.x, y: AT.y, L: RING * 2 + 0.5, W: RING * 2 + 0.5, c: 1, s: 0 };

/** Takes trees off the asphalt and parks the cars as they stand there */
export function clear(st) {
  const B = st.bin, n = { trees: 0, cars: 0 }, on = (x, y) => within(SQUARE, x, y) || Math.abs(into(BLOCK, x, y)[0]) + Math.abs(into(BLOCK, x, y)[1]) < 5; for (let i = 0; i < B.v_k.length; i++) if (B.v_h[i] && on(st.v_xy[i * 2], st.v_xy[i * 2 + 1])) { B.v_h[i] = 0; n.trees++; }
  const keep = [...st.c_a.keys()].filter((i) => { const x = st.c_xy[i * 2], y = st.c_xy[i * 2 + 1]; return !within(SQUARE, x, y) && !CARS.some((c) => Math.hypot(c[0] - x, c[1] - y) < 4.5); }); n.cars = st.c_a.length - keep.length;
  st.c_xy = Float32Array.from([...keep.flatMap((i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1]]), ...CARS.flatMap((c) => c.slice(0, 2))]); st.c_a = Float32Array.from([...keep.map((i) => st.c_a[i]), ...CARS.map((c) => c[2])]); return n;
}
