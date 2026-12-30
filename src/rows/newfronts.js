// Frames in front of a new house between Khergiani street and the fifth microdistrict: posts of light plaster between six bays of recessed balconies, two
// brick-red portals round some of them, a dark storey set above. After a photograph taken from the roof of a tower in autumn 2025, when a crane still stood there (looked at
// only, not kept here). Assumed: everything below the sixth storey, which other roofs hide. x along the wall from south to north, heights as on the map.
import { S } from './kit.js';
import { opener } from './parts.js';
import { CREST } from './sheet.js';

const start = opener(CREST, 95), LIGHT = '#aab4b4', RED = '#96604a', BAY = 34.85 / 6, FLOOR = 95.5, STEP = 3.19;
/** Upper edge of the frames: under the last storey */
const TOP = FLOOR + 13 * STEP + 0.35;
export function redportals(ground) {
  const k = start(ground), low = Math.min(k.ground(0, 0), k.ground(34.85, 0)) - 0.4, post = (a, b, z, d, col) => k.box(a, -d, low, b, 0.05, z, col, S.plaster);
  for (let i = 0; i <= 6; i++) post(Math.max(0, i * BAY - 0.5), Math.min(34.85, i * BAY + 0.5), TOP, 0.3, LIGHT);
  k.box(0, -0.3, TOP - 0.75, 34.85, 0.05, TOP, LIGHT, S.plaster);
  const z = FLOOR + 12 * STEP + 0.3; for (const [a, b] of [[1, 3], [4, 5]]) { const x0 = a * BAY + 0.3, x1 = b * BAY - 0.3; post(x0, x0 + 0.75, z, 0.42, RED); post(x1 - 0.75, x1, z, 0.42, RED); k.box(x0, -0.42, z - 0.7, x1, 0.05, z, RED, S.plaster); }
  return { k };
}
export const redportalsTop = () => TOP + 0.4 - 95;
