// The flags of the district: where their poles stand and what is on them. Poles belong to the models beside them (src/vekua/college.js, src/rows/police.js); here is the cloth alone.
import { college } from '../vekua/ground.js';
import { FLAGS } from '../vekua/college.js';
import { POLICE_POLES } from '../rows/police.js';

/** What is on a flag; the shader draws it (look.js) */
export const KIND = { georgia: 0, europe: 1, interior: 2 };
/** Fly and hoist in metres. Read off photographs of June 2024, on which the flags before the police building hang down 1.9 m; those of the college are taken to be alike */
export const W = 1.8, H = 1.2;

/** Groups of flags near each other. at: foot of the pole on the plan, r: radius of the pole at the flag, top: upper edge of the cloth above the ground */
export const PLACES = [
  { id: 'college', of: FLAGS.map(([u, v], i) => ({ at: college.from(u, v), r: 0.042, top: 8, kind: i === 1 ? KIND.europe : KIND.georgia })) },
  // on the photographs the ropes are slack, each flag sits a little lower than its pole ends, the Georgian one most
  { id: 'police', of: POLICE_POLES.map((at, i) => ({ at, r: 0.04, top: 8.6 - [0.35, 0.45, 0.8][i], kind: [KIND.europe, KIND.interior, KIND.georgia][i] })) },
];
