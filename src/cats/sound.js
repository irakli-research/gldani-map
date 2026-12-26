// The cats' voices: recordings by Joseph Sardin (BigSoundBank, CC0), pitched to each cat and placed where it is.
import { Voice } from '../dogs/sound.js';
import { smooth } from '../util.js';

/** Where each sound begins in the file and how long it is, in seconds */
export const BITS = { meow: [[0.05, 1.298], [1.468, 1.927], [3.515, 1.347], [4.983, 1.169]], chirp: [[6.272, 0.427], [6.819, 0.827]], growl: [[7.766, 4.307], [12.193, 2.647]], yowl: [[14.96, 1.547], [20.135, 4.769]], hiss: [[16.628, 0.967]], scream: [[17.715, 2.3]], purr: [[25.024, 4.298]] };
/** How loud beside the cat, and how far it carries: at so many metres it is down to a half */
const LOUD = { meow: [0.62, 7], chirp: [0.4, 4], growl: [0.5, 5], yowl: [0.6, 8], hiss: [0.5, 5], scream: [0.75, 10], purr: [0.5, 1.2] };
export class Meows extends Voice {
  starts() {}
  /** D: metres to the listener; pan: -1 left, 1 right; pitch: of this cat; dull: there is a wall between */
  play(kind, D, pan, pitch, dull) { const L = BITS[kind], [at, len] = L[Math.floor(Math.random() * L.length)], [k, r] = LOUD[kind]; this.emit(D, pan, pitch * (0.96 + Math.random() * 0.08), at, len, (k / (1 + D / r)) * (1 - smooth(60, 110, D)) * (dull ? 0.45 : 1), dull); }
}
