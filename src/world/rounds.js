// Round parts of buildings. The map data draw a round stack of balconies with three or four straight pieces; here it is a true arc, as in reality.
// Used by the full map (buildings.js) and the light one (lite/shape.js), so nothing here needs three.js.

/** Outlines of the sixteen-storey towers of cast concrete (series "Monolit-1"): corners [x, y] and round stacks of balconies [x, y, radius, from, to] (degrees, against the clock).
 *  Below them three other buildings with a round side. Places come from the outlines in OpenStreetMap, each stack fitted to its corners there; all stacks have one radius, the mean of the 22 fits. */
export const ROUNDS = {
  184269584: [[273.77, 219.62, 2.35, 103, 244], [274.5, 217.3], [274.2, 214.5], [275.8, 214.4], [275.9, 211.3], [277.5, 211.3], [277.2, 207.2], [270.37, 205.34, 2.35, 103, 278], [269.97, 192.18, 2.35, 79, 242], [276.2, 190.2], [276.2, 188.1], [279.7, 188], [279.7, 190.6], [287.28, 192.74, 2.35, -95, 75], [287.4, 197.9], [285.1, 197.7], [285.4, 204], [290.88, 206.16, 2.35, -45, 120], [291.27, 219.05, 2.35, -132, 87], [284.1, 221.6], [283.6, 223.7], [279.9, 223.7], [279.8, 221.4]], // 26ბ
  184269599: [[303.1, 243.1], [303.3, 240.6], [306.4, 240.5], [306.5, 242.7], [314.68, 244.22, 2.35, -129, 99], [314.5, 249.6], [312.4, 250.1], [312.8, 252.7], [311.2, 253.1], [311.5, 257.2], [317.64, 259.16, 2.35, -105, 98], [317.64, 272.38, 2.35, -91, 65], [310.1, 274.2], [310, 276.5], [306.7, 277.1], [306.6, 274.9], [299.44, 272.36, 2.35, 125, 292], [300.1, 266.8], [301.8, 266.6], [301.2, 263.8], [303.2, 263.5], [302.5, 259.6], [296.57, 257.82, 2.35, 78, 266], [295.69, 244.84, 2.35, 85, 305]], // 26გ
  187417652: [[27.56, 237.6, 2.35, 111, 286], [28.2, 229.4], [31.1, 229.1], [31, 225.8], [23.59, 223.54, 2.35, 80, 293], [24.29, 210.9, 2.35, 101, 307], [30.9, 208.7], [31, 207.2], [33.8, 207], [34, 208.4], [41.87, 209.98, 2.35, -54, 92], [41.7, 214.9], [39.8, 214.9], [39.9, 222.7], [45.46, 225, 2.35, -55, 109], [45.08, 237.64, 2.35, -102, 67], [38.5, 239.6], [38.7, 242], [34.8, 241.9], [35.2, 239.9]], // 18
  187417656: [[-1.6, 182.1], [0.8, 182], [1.1, 178.7], [-6.99, 176.39, 2.35, 101, 247], [-5.1, 173.8], [-5.82, 163.31, 2.35, 75, 237], [0.5, 161.1], [1, 159], [4.4, 158.5], [4.6, 160.8], [12.55, 163.13, 2.35, -66, 128], [11.2, 171.2], [8.5, 171.7], [8.6, 175.2], [15.76, 177.45, 2.35, -66, 119], [15.09, 190.89, 2.35, -112, 40], [8.1, 192.5], [8, 195.2], [4.8, 195.2], [5, 192.9], [-3.01, 190.89, 2.35, 133, 310]], // 17
  1222949297: [[-782.53, -751.48, 16.78, -9.4, 86.1], [-782.2, -737.2], [-789, -737.2], [-786.2, -754.4]], // 2ა
  1239960547: [[-728.16, -1390.11, 5.1, -72.6, 65.8], [-733.1, -1389.3], [-730.6, -1393.9]], // a small restaurant with a half round front
};
/** Curved slabs with a parapet round a corner: centre, radius, how far out, from and to (degrees), height over the ground, thickness, parapet. The concrete frame at Vekua street 129, after its outline in OpenStreetMap; the height is assumed */
const HEMS = { 184272566: [231.6, 166.2, 9.6, 1.6, 84, 207, 4.3, 0.45, 1.7] };
const RAD = Math.PI / 180;

/**
 * The outline with its arcs drawn out in short pieces, or null for a building without a round part.
 * ring: corners; key[i]: number of the wall that begins at corner i, as the table counts it; arc[i]: the arc this wall is a piece of, or null.
 * An arc: { k: its number, i: first corner, n: pieces, x, y, r, a0, a1 (radians), L: length, stack: whether it is a stack of balconies }
 * error: how far (m) the pieces may lie inside the arc
 */
export function rounded(osm, error = 0.011) {
  const T = ROUNDS[osm], H = HEMS[osm]; if (!T) return H ? { arc: [], key: [], arcs: [], hem: { x: H[0], y: H[1], r: H[2], out: H[3], a0: H[4] * RAD, a1: H[5] * RAD, z: H[6], slab: H[7], h: H[8] } } : null; const ring = [], key = [], arc = [], arcs = [];
  T.forEach((p, k) => {
    if (p.length === 2) { ring.push(p); key.push(k); arc.push(null); return; }
    const [x, y, r, d0, d1] = p, n = Math.ceil(((d1 - d0) * RAD) / (2 * Math.acos(1 - error / r))), a0 = d0 * RAD, a1 = d1 * RAD, A = { k, i: ring.length, n, x, y, r, a0, a1, L: r * (a1 - a0), stack: r < 3 }; arcs.push(A);
    for (let j = 0; j <= n; j++) { const a = a0 + ((a1 - a0) * j) / n; ring.push([x + r * Math.cos(a), y + r * Math.sin(a)]); key.push(k); arc.push(j < n ? A : null); }
  });
  return { ring, key, arc, arcs };
}
