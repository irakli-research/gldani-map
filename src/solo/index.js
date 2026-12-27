// Buildings drawn one by one after street photographs, by their names in pipeline/models.py: shape, shaders, height over the plan.
import { FS, VEIL_FS } from '../vekua/look.js';
import { paint } from '../vekua/sheet.js';
import { belfry, belfryTop, church, churchTop } from './church.js';

const of = (make, top) => ({ make, top, FS, VEIL_FS, paint });
export const SOLO = { church: of(church, churchTop), belfry: of(belfry, belfryTop) };
