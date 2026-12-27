// The shopping centre, the college and the swimming pool by their names in pipeline/models.py: shape, shaders, height over the plan, lamps that light the ground.
import { FS, VEIL_FS } from './look.js';
import { paint } from './sheet.js';
import { POLES, college, collegeTop } from './college.js';
import { LOTLAMPS, market, marketTop } from './market.js';
import { pool, poolTop } from './pool.js';

const of = (make, top) => ({ make, top, FS, VEIL_FS, paint });
export const VEKUA = { market: of(market, marketTop), college: of(college, collegeTop), pool: of(pool, poolTop) };
/** x, y in the axes of each building, height, reach, strength, warmth (above 2: under a roof, throws no shadows) */
const lot = ([x, y]) => [x, y, 6.2, 22, 1.25, 0.3];
export const VEKUA_LAMPS = { college: [...POLES.map(lot), ...[-16, 0, 16].flatMap((x) => [[x, 13.6, 4.3, 11, 0.5, 2.4], [x, -13.6, 4.3, 11, 0.5, 2.4]])], market: [...LOTLAMPS.map(lot), ...Array.from({ length: 10 }, (_, i) => [5.15 + i * 8.1, 1.6, 5.4, 11, 0.62, 2.35])] };
