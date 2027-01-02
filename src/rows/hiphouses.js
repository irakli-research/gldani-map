// Two public houses under hipped sheet roofs, put together from their wings: one in the eighth microdistrict, blue-grey, and one beside the old school buildings west of the district, pale grey over brick-coloured walls.
// Outlines, ridges, colours and the number of storeys follow satellite pictures of June 2022 and October 2025 (looked at only). No photograph from the street was found: the order of windows and doors is assumed.
// Axes as in schoolhouses.js: x and y along the walls, heights above the zero of the map.
import { assemble, heights } from './assembly.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';

export const HIPPED = {
  bluehips: { zero: 103.5, parts: [{ ring: [[-11.4, 18.2], [-11.4, 8.6], [-8.2, 8.6], [-8.2, -18.4], [1.9, -18.4], [1.9, -13.7], [11.2, -13.7], [11.2, 6.4], [6.3, 6.4], [6.3, 18.2]], z: 104.7, n: 2, s: 3.4, up: 0.3, wall: '#cdb17f', low: '#b79c6c', roof: '#64767f', pitch: 2.3,
    hips: [[-11.4, 8.6, 6.3, 18.2], [-8.2, -18.4, 1.9, 13], [-4, -13.7, 11.2, -4], [-4, -4, 11.2, 6.4]], sides: ['w', 'x', 'w', [['x', 2], ['w', 0], ['x', 2]], 'x', [['x', 4.4], ['w', 0]], 'w', 'x', 'c', 'w'] }], porches: [{ part: 0, edge: 5, u: 2.6, w: 3.6, d: 1.8, doors: 1 }] },
  brickhips: { zero: 72.7, parts: [{ ring: [[-11.1, 18.7], [-11.1, 7.2], [-6, 7.2], [-6, -7], [-11.1, -7], [-11.1, -18.7], [11.1, -18.7], [11.1, 18.7]], z: 73.9, n: 3, s: 3.2, up: 0.3, wall: '#a07767', low: '#8f887d', roof: '#a9b0ac', pitch: 2.7,
    hips: [[-11.1, 7.2, 11.1, 18.7], [-11.1, -18.7, 11.1, -7], [-6, -18.7, 11.1, 18.7]], sides: ['w', 'x', 'w', 'x', 'w', [['x', 4], ['w', 0], ['x', 4]], [['x', 1], ['w', 0, { c: '#cfc6b6' }], ['x', 1]], [['x', 4], ['w', 0], ['x', 4]]] }], porches: [{ part: 0, edge: 2, u: 7, w: 5, d: 2 }] }
};
export const hipTop = (q) => heights(q);
export const hiphouse = (form) => (ground) => assemble(opener(TEMKA, HIPPED[form].zero)(ground), HIPPED[form]);
