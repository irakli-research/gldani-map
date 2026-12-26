// The Public Service Hall by its name in pipeline/models.py: shape, shaders, height over its plan, lamps that light the ground around it.
import { BOLLARDS, FLOODS, hall, hallTop } from './form.js';
import { FS, VEIL_FS } from './look.js';
import { paint } from './sheet.js';

export const HALLS = { hall: { make: hall, top: hallTop, FS, VEIL_FS, paint } };
/** x, y, height, reach, strength, warmth (above 2: under a roof or a cage, throws no shadows) */
export const HALL_LAMPS = { hall: [...BOLLARDS.map(([x, y]) => [x, y, 0.8, 3.6, 0.32, 2.7]), ...FLOODS.slice(0, 4).map(([x, y]) => [x - 0.2, y + 0.5, 0.7, 3.2, 0.22, 3]), [-3.4, 1.2, 2.9, 9, 0.75, 2.45], [-9.5, 2.4, 3.4, 11, 0.45, 2.5], [-15, 2.4, 3.4, 11, 0.45, 2.5], [21.5, -8.6, 2.6, 7, 0.5, 0.4]] };
