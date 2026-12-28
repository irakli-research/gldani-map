// White arrows on the lanes before the crossings of Khizanishvili and Vekua streets, and the lane line that is drawn through on the last metres before the stop line.
// Places read from street photographs of June 2024 (KartaView, CC BY-SA 4.0), good to about two metres along the street; across it they are set to the middle of the lane.
const N = 0, S = Math.PI;
/** [x and y of the tip, heading, where it sends the driver]. The arrow in the lane beside one that was seen stands level with it: those marked + were hidden behind cars or worn away, and point where the sign above that lane says */
export const ARROWS = [
  [-8.85, -677.5, N, 'up'], [-6.5, -680, N, 'up'], [-9.4, -708, N, 'upleft'], [-6.95, -708, N, 'upright'], [-5, -555.8, N, 'up'], [-4.9, -582, N, 'up'], [-7.55, -582, N, 'upleft', '+'], [-5.15, -606.5, N, 'up'], [-7.7, -606.5, N, 'upleft', '+'],
  [-6.4, -393.5, N, 'upleft'], [-3.95, -394.2, N, 'up'], [-7.2, -283.5, N, 'upleft'], [-4.75, -284.5, N, 'upright'], [-3.9, -259.2, -0.2, 'upleft'], [-13.7, -1165.2, N, 'up'],
  [-121.2, -514.2, S, 'up'], [-118.8, -514.2, S, 'upleft', '+'], [-120.9, -730.6, S, 'up'], [-123.5, -733, S, 'up'], [-122.3, -911, S, 'up'], [-124.8, -910, S, 'up'], [-128, -1373, S, 'up'], [-130.4, -1373, S, 'upright', '+'],
  [-113.7, -228.2, 3.5, 'up'], [-111.5, -229.2, 3.5, 'up'], [-52, -100.3, 3.63, 'up'],
];
/** Lane lines drawn through before the stop line: [x0, y0, x1, y1] */
export const THROUGH = [[-7.7, -684, -7.65, -666], [-6.3, -574, -6.2, -555.5], [-120, -524, -120.15, -544], [-122.25, -739, -122.35, -759], [-123.4, -893, -123.55, -912], [-129.15, -1359, -129.2, -1378],
  // the bend from Vekua street past the island by the metro
  [-15.7, -1413.1, -11.9, -1409.3], [-11.9, -1409.3, -8, -1406.9], [-8, -1406.9, -3.1, -1404.5], [-3.1, -1404.5, 0.6, -1403.1]];
/** Outlines with the tip at 0, 0: [metres back along the lane, metres to the right] */
const UP = [[0, 0], [2, 0.42], [1.82, 0.08], [5.8, 0.07], [5.8, -0.07], [1.82, -0.08], [2, -0.42]], SHORT = [[0, 0], [1.5, 0.45], [1.4, 0.12], [4.6, 0.12], [4.6, -0.12], [1.4, -0.12], [1.5, -0.45]], SIDE = [[3.75, 0.1], [2.75, 0.62], [3.3, 0.66], [2.35, 1.15], [1.75, 0.6], [2.25, 0.62], [3.1, 0.1]];
const SHAPE = { up: [UP], upright: [SHORT, SIDE], upleft: [SHORT, SIDE.map(([u, v]) => [u, -v])] };
/** All of it as polygons */
export const paint = () => [...ARROWS.flatMap(([x, y, a, kind]) => SHAPE[kind].map((o) => o.map(([u, v]) => [x - Math.sin(a) * u + Math.cos(a) * v, y - Math.cos(a) * u - Math.sin(a) * v]))),
  ...THROUGH.map(([x0, y0, x1, y1]) => { const l = Math.hypot(x1 - x0, y1 - y0), p = (-(y1 - y0) / l) * 0.07, q = ((x1 - x0) / l) * 0.07; return [[x0 + p, y0 + q], [x0 - p, y0 - q], [x1 - p, y1 - q], [x1 + p, y1 + q]]; })];
