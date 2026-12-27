// Buildings drawn one by one after street photographs, by their names in pipeline/models.py: shape, shaders, height over the plan.
import { FS, VEIL_FS } from './look.js';
import { paint } from './sheet.js';
import { stall, stallTop, stalls } from './stalls.js';
import { gldanimall, mallTop } from './gldanimall.js';
import { belfry, belfryTop, church, churchTop } from './church.js';

const of = (make, top) => ({ make, top, FS, VEIL_FS, paint });
export const SOLO = { church: of(church, churchTop), belfry: of(belfry, belfryTop), gldanimall: of(gldanimall, mallTop), stalls: of(stalls, stallTop), stall: of(stall, stallTop) };
