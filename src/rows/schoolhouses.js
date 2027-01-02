// Schools between the blocks: a main house of four storeys, a lower house with the sports hall and the canteen, a passage of two storeys between them.
// No photograph of them from the street was found (school no. 6 has one, see schools.js), but for the one in the middle of the eighth microdistrict (school8m), whose southern end stands behind a photograph of 2018: three rows of windows under a high blank edge, yellow walls. What can be seen on satellite pictures of June 2022 and October 2025 (looked at only) is followed: outlines, four rows of
// windows three metres apart on the main houses, five columns of windows on their end walls, blank walls beside them, the lower houses, colours of walls and roofs, canopies. Heights come from
// the length of shadows and of leaning walls. Sides that the pictures do not show, doors, posts and the rooms behind are assumed.
// Axes of each: x across the main house, y along it. Heights are written above the zero of the map.
import { assemble, heights, rect } from './assembly.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';

/** Main house whose ends are broader than its middle; a and d: outer walls of the ends, b and c: of the middle; s and n: ends in the south and in the north [end wall, corner on the side of a, corner on the side of d] */
const long = (a, b, c, d, s, n) => [[a, s[0]], [d, s[0]], [d, s[2]], [c, s[2]], [c, n[2]], [d, n[2]], [d, n[0]], [a, n[0]], [a, n[1]], [b, n[1]], [b, s[1]], [a, s[1]]];
/** Its walls, counted from the south against the clock: five windows at both ends, one row beside the ends or none, rooms between them */
const sides = ({ east = 'w', west = 'w', se = 'x', ne = 'x', nw = 'x', sw = 'x' } = {}) => ['w', se, 'x', east, 'x', ne, 'w', nw, 'x', west, 'x', sw], three = (l, o) => [['w', l, o], ['w', 0, o], ['w', l, o]];
/** Lower house: half of it a hall with high windows, half rooms in two storeys */
const hall = (l) => ({ n: 2, s: 3.4, up: 0.7, sides: ['x', [['x', 2], ['v', l], ['x', 3], ['g', 0], ['x', 2]], 'x', [['x', 2], ['g', 0], ['x', 3], ['v', l], ['x', 2]]] }), link = { n: 2, s: 3.2, up: 0.5, sides: ['w', 'x', 'w', 'x'] }, across = { ...link, sides: ['x', 'w', 'x', 'w'] };
const YELLOW = { c: '#c3ae77', low: '#8d877d' }, LILAC = { c: '#abaaaf', low: '#8d877d' };
export const SCHOOLS = {
  school132: { zero: 97.1, parts: [
    { ring: long(7.2, 10.7, 22.8, 24.8, [-42, -30.9, -35.2], [41.9, 30.3, 35.4]), z: 99.1, n: 4, up: 0.4, wall: '#aeadb3', low: '#8d877d', roof: '#51585e', pitch: 2.6, hips: [[10.7, -42, 22.8, 41.9], [7.2, -42, 24.8, -31], [7.2, 30.4, 24.8, 41.9]], sides: sides({ east: [['w', 27, YELLOW], ['w', 0, LILAC], ['w', 25, YELLOW]], west: [['w', 25, YELLOW], ['w', 0, LILAC], ['w', 24, YELLOW]] }) },
    { ring: rect(-24.7, -27.5, -7.2, 26.7), z: 99.3, ...hall(20), up: 0.4, wall: '#b3b0a8', roof: '#555c62', pitch: 2.6, hips: [[-24.7, -27.5, -7.2, 26.7]] }, { ring: rect(-7.3, -2.9, 10.8, 1.9), z: 99.2, ...link, wall: '#b3b0a8', roof: '#7f8488' }], porches: [{ part: 0, edge: 3, u: 34.7, w: 9, d: 3.4 }] },
  school167: { zero: 64.4, parts: [
    { ring: long(7, 10.8, 21.9, 24.3, [-42, -30.5, -32.4], [42.1, 31.9, 36.5]), z: 68.4, n: 4, wall: '#d6cbbb', roof: '#7a7466', hatches: [[16, 14, '#d5d2ca'], [15, -16, '#d5d2ca']], sides: sides({ east: three(21), west: three(20) }) },
    { ring: rect(-24.3, -23, -7.2, 31.1), z: 68.1, ...hall(24), wall: '#cfc4b3', roof: '#7d7b74', strips: [[-23.9, 6.4, -7.6, 11, '#5f5e59']] }, { ring: rect(-7.3, .9, 10.9, 6.1), z: 68.3, ...link, wall: '#cfc4b3', roof: '#5e5c57' }], porches: [{ part: 0, edge: 3, u: 34.8, w: 13 }] },
  school177: { zero: 58.1, parts: [
    { ring: long(-24.5, -22, -9.3, -7.2, [-42.5, -35.2, -30.3], [42.2, 35.3, 30.2]), z: 62.1, n: 4, wall: '#c0b096', roof: '#8a8d90', hatches: [[-15, 16], [-15, -13]], sides: sides({ west: three(24), east: three(20) }) },
    { ring: rect(8.4, -42.3, 25.6, 21.3), z: 62, ...hall(28), wall: '#baaa90', roof: '#74695d' }, { ring: rect(-9.4, -17.3, 8.5, -13.2), z: 62, ...link, wall: '#baaa90', roof: '#85807a' }], porches: [{ part: 0, edge: 9, u: 35.3, w: 9.6, d: 3.8 }] },
  school115: { zero: 103.1, parts: [
    { ring: long(7.2, 10.3, 22.6, 24.8, [-42.4, -30.6, -35.5], [42.3, 30.6, 34.9]), z: 105.9, n: 4, wall: '#d5cfc6', roof: '#5c5a56', hatches: [[16, 15], [16, -18]], strips: [[10.7, 2, 22.2, 30.4, '#bdbdb8'], [7.6, 30.6, 24.4, 41.9, '#a4a5a3']], sides: sides({ east: three(23), west: three(20) }) },
    { ring: rect(-24.8, -27, -7.3, 27.2), z: 106.9, ...hall(22), wall: '#d0c9bf', roof: '#97968f' }, { ring: rect(-7.4, -2.3, 10.4, 2.5), z: 106.3, ...link, wall: '#d0c9bf', roof: '#7a7872' }], porches: [{ part: 0, edge: 3, u: 32, w: 12 }] },
  school191: { zero: 70.8, parts: [
    { ring: long(-26.5, -24.1, -11.4, -9.3, [-42.5, -35.8, -30.5], [42.2, 35.1, 30]), z: 73.2, n: 4, wall: '#d8cfb4', roof: '#6d6358', hatches: [[-17, 13], [-17, -14]], sides: sides({ east: three(20.4), west: three(23), se: 'c', ne: 'c' }) },
    { ring: rect(8.5, -17.6, 26.4, 37.4), z: 72.1, n: 2, s: 3.4, up: 0.7, wall: '#d8cfb4', roof: '#5e574e', sides: ['x', [['x', 3], ['w', 0], ['x', 5.5]], 'x', [['x', 3], ['w', 0], ['x', 5.5]]] }, { ring: rect(-11.5, 12.4, 8.6, 17), z: 72.6, ...link, wall: '#d8cfb4', roof: '#77716a' }], porches: [{ part: 0, edge: 3, u: 29.7, w: 19, d: 3, doors: 5 }] },
  school39: { zero: 47.5, parts: [
    { ring: long(-26.9, -25.1, -11.4, -8, [-43.4, -35.6, -32], [43.4, 35.9, 30.5]), z: 50.8, n: 4, wall: '#d9cda6', roof: '#83868a', hatches: [[-18, 14], [-18, -14]], sides: sides({ east: [['s', 5], ['w', 17], ['w', 0], ['w', 20]], west: three(24) }) },
    { ring: rect(10.5, -26.5, 27, 27.8), z: 49.1, ...hall(22), wall: '#d9cda6', roof: '#8b8f90' }, { ring: rect(-11.5, -0.8, 10.6, 4.3), z: 49.9, ...link, wall: '#d9cda6', roof: '#7e7f7e' }], porches: [{ part: 0, edge: 3, u: 41.5, w: 8, d: 3, doors: 2 }, { part: 0, edge: 3, u: 26, w: 8, d: 3, doors: 2 }, { part: 1, edge: 1, u: 25, w: 5, d: 2.2, doors: 1 }] },
  school79: { zero: 27.1, parts: [
    { ring: rect(12.35, -37.6, 26.4, 36.7), z: 29.9, n: 4, wall: '#d7cbae', roof: '#867c71', hatches: [[19, 17], [19, -15]], sides: ['x', three(24), 'x', three(24)] },
    { ring: rect(-26.55, -35.5, -14.1, 37.6), z: 31.4, n: 2, s: 3.4, up: 0.7, wall: '#d3c8ae', roof: '#85847d', sides: ['x', [['w', 28], ['x', 0], ['w', 28]], 'x', [['x', 2], ['g', 24], ['w', 0], ['x', 2]]] }, { ring: rect(-14.2, -7.5, 12.45, 8.5), z: 30.8, ...link, up: 0.7, wall: '#d3c8ae', roof: '#85847d' }], porches: [{ part: 0, edge: 1, u: 37, w: 9 }] },
  school160: { zero: 49.1, parts: [
    { ring: rect(-28.9, -35.5, -15.5, 36.9), z: 52.8, n: 4, wall: '#cdbeab', roof: '#776d5f', hatches: [[-22, 18], [-22, -14]], sides: ['w', three(24), 'w', three(24)] },
    { ring: rect(11.7, -36.9, 29, 35.2), z: 51.3, ...hall(32), wall: '#c6b8a5', roof: '#73695c' }, { ring: rect(-15.6, -8.1, 11.8, 5.3), z: 51.8, ...link, up: 0.6, wall: '#c6b8a5', roof: '#73695c' }], porches: [{ part: 0, edge: 3, u: 36, w: 9 }] },
  school136: { zero: 37.6, parts: [
    { ring: [[-42.6, -30.5], [43.1, -30.5], [43.1, 13], [25.8, 13], [25.8, -11.4], [-32.3, -11.4], [-32.3, -7.4], [-42.6, -7.4]], z: 39.5, n: 4, wall: '#c6a598', roof: '#75736c', hatches: [[-16, -20], [15, -21]], strips: [[26.2, -11, 42.7, 12.6, '#8a8781']], sides: [three(28), [['x', 2], ['w', 17], ['w', 0], ['x', 2]], 'w', 'w', three(20), 'x', 'w', [['x', 2], ['w', 0], ['x', 2]]] },
    { ring: rect(-28.5, 12, 25.2, 30.5), z: 40.1, ...hall(0), wall: '#c1a194', roof: '#8a8172', sides: [[['x', 2], ['v', 22], ['x', 3], ['g', 0], ['x', 2]], 'x', [['x', 2], ['g', 0], ['x', 3], ['v', 22], ['x', 2]], 'x'] }, { ring: rect(-4.7, -11.5, -0.1, 12.1), z: 39.7, ...across, wall: '#c1a194', roof: '#6f6d67' }], porches: [{ part: 0, edge: 0, u: 41, w: 12 }] },
  school136w: { zero: 39.6, parts: [{ ring: [[-7.1, -16.1], [-4.3, -16.1], [-4.2, -21.9], [3.4, -21.9], [3.4, 1], [6.8, 1.1], [6.8, 21.8], [-7.1, 21.8]], z: 41, n: 4, up: 0.4, wall: '#c6a598', roof: '#aaaeae', pitch: 1.1, hips: [[-7.1, -21.9, 6.8, 21.8]], sides: ['x', 'x', 'x', 'w', 'x', 'w', 'w', three(12)] }], porches: [{ part: 0, edge: 7, u: 19, w: 5, d: 2.4, doors: 1 }] },
  schoolwhite: { zero: 96.6, parts: [
    { ring: long(-24.8, -24.8, -10.7, -7.3, [-41.8, -30, -27.9], [41.9, 30, 30.5]).filter(([x, y]) => !(x < -24 && Math.abs(y) === 30)), z: 98.7, n: 4, wall: '#cfc5b4', roof: '#84847e', hatches: [[-17, 14], [-17, -14]], sides: ['w', 'x', 'x', three(20), 'x', 'x', 'w', [['x', 7], ['w', 24], ['w', 0], ['w', 24], ['x', 7]]] },
    { ring: rect(8.1, -26.8, 24.9, 27.3), z: 99.3, ...hall(22), wall: '#cfc5b4', roof: '#a19480' }, { ring: rect(-10.8, -2.7, 8.2, 2.7), z: 98.9, ...link, wall: '#cfc5b4', roof: '#7d7c76' }], porches: [{ part: 0, edge: 7, u: 42, w: 10 }] },
  school8m: { zero: 102, parts: [
    { ring: long(4, 6.75, 20.7, 23.65, [-41.6, -29.7, -34.6], [41.7, 30, 34.4]), z: 104.2, n: 3, s: 3.6, up: 1.5, wall: '#d8c59f', roof: '#84858a', hatches: [[13, 14], [13, -21]], sides: sides({ east: three(20), west: three(20), ne: [['x', 0, { c: '#626b85' }]] }) },
    { ring: rect(-23.85, -26, -7.5, 27), z: 104.8, ...hall(22), wall: '#d3c4a4', roof: '#8e8f8f' }, { ring: rect(-7.6, .5, 6.85, 5), z: 104.6, ...link, wall: '#d3c4a4', roof: '#a5a49e' }], porches: [{ part: 0, edge: 3, u: 39, w: 10 }] },
  school173: { zero: 52.7, parts: [
    { ring: long(-55, -52.9, -39.5, -37.6, [-34.9, -28.3, -27.6], [37.1, 30.4, 30.4]), z: 58.1, n: 4, wall: '#c9c298', roof: '#85847f', hatches: [[-46, 10], [-46, -8]], sides: sides({ east: [['w', 24], ['w', 0], ['w', 16]], west: three(20), se: 'c' }) },
    { ring: long(38.6, 40.5, 53.3, 55, [-37.1, -31.4, -31], [35.8, 29.5, 29.5]), z: 55.4, n: 4, wall: '#cfcaa6', roof: '#85847f', hatches: [[47, 10], [47, -8]], sides: sides({ east: three(20), west: three(20) }) },
    { ring: rect(-18.2, -24.3, 26.5, 23.2), hole: rect(-4.3, -13.8, 12.6, 4.4), z: 56.6, n: 2, s: 3.4, up: 0.7, wall: '#c9c298', roof: '#87857c', sides: ['x', [['x', 2], ['w', 0], ['x', 2]], 'w', 'w'] }, { ring: rect(-20.9, -36.1, 28.9, -24.3), z: 56, n: 2, s: 3.1, up: 0.2, wall: '#c9c298', roof: '#a8aeaf', pitch: 1.2, hips: [[-20.9, -36.1, 28.9, -24.3]], sides: [[['x', 3], ['g', 0], ['x', 3]], 'x', 'x', 'x'] },
    { ring: rect(-39.6, -17.5, -18.1, -10.7), z: 57.2, ...link, wall: '#c9c298', roof: '#7f7e79' }, { ring: rect(26.4, -18.8, 40.6, -12.7), z: 56, ...link, wall: '#c9c298', roof: '#7f7e79' }], porches: [{ part: 0, edge: 3, u: 27, w: 12, d: 3 }, { part: 1, edge: 9, u: 24, w: 10 }] }
};
export const schoolTop = (q) => heights(q);
export const school = (form) => (ground) => assemble(opener(TEMKA, SCHOOLS[form].zero)(ground), SCHOOLS[form]);
