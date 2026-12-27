// What is painted inside the bus lane of the two avenues, in the forms seen on street photographs (pipeline/lanes.py says where, and which of it is seen):
// yellow arrows that show buses run against the other traffic, zigzags at the stops, and the word BUS, which is added so that the lane can be told.
import { strolls } from '../rows/funwalks.js';

const place = ([x, y, a], pts) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([u, v]) => [x + c * u - s * v, y + s * u + c * v]); };
/** An arrow, u along the way buses go with its tip at 0 */
const ARROW = [[0, 0], [-2.2, 0.42], [-2.2, 0.09], [-5.6, 0.09], [-5.6, -0.09], [-2.2, -0.09], [-2.2, -0.42]];
/** Strokes of a letter 0.6 m wide and 2.4 m tall, stretched as letters on a road are: v to the right of the driver, u up */
const LETTERS = {
  B: [[[0, 0], [2.4, 0], [2.4, 0.42], [2.12, 0.6], [1.5, 0.6], [1.24, 0.42], [1.24, 0]], [[1.24, 0.42], [0.98, 0.6], [0.28, 0.6], [0, 0.42], [0, 0]]],
  U: [[[2.4, 0], [0.4, 0], [0, 0.17], [0, 0.43], [0.4, 0.6], [2.4, 0.6]]],
  S: [[[1.95, 0.6], [2.4, 0.43], [2.4, 0.17], [1.95, 0], [1.6, 0], [1.24, 0.17], [1.16, 0.43], [0.8, 0.6], [0.45, 0.6], [0, 0.43], [0, 0.17], [0.45, 0]]],
};
/** The marks as polygons and as lines. m: marks of streets.json */
export const lanePaint = (m) => ({
  arrows: (m?.arrow || []).map((q) => place(q, ARROW)), zigzags: m?.zigzag || [],
  words: (m?.bus || []).flatMap((q) => [...'BUS'].flatMap((l, i) => LETTERS[l].map((s) => place(q, s.map(([u, v]) => [u, 1.24 - (v + i * 0.94)]))))),
});
/** Nobody walks in the bus lane behind the row of posts: the ways on foot are older than the entry in OpenStreetMap that closes this lane to people. walks: src/crowd/walks.js */
export const offLane = (walks) => { for (const w of walks.around(-126, -1450, 24)) { const q = w.at(w.len / 2); if (w.len > 60 && q.x > -128 && q.x < -124.2 && Math.abs(q.y + 1455) < 12) walks.close(w); } return strolls(walks); };
