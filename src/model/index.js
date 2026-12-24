import { buildBuildings } from './buildings.js';
import { buildPlan, buildTerrain, buildTrees, buildStreetLife } from './ground.js';
export function buildModel(d, palette, low) {
  const plan = buildPlan(d, palette);
  return { buildings: buildBuildings(d), plan, terrain: buildTerrain(d), trees: buildTrees(d, !low), life: buildStreetLife(d, plan.raw) };
}
