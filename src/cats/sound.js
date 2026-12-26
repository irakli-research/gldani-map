// The cats' voices: recordings by Joseph Sardin (BigSoundBank, CC0), pitched to each cat and placed where it is. Dry, without an echo,
// and quiet: one has to come close to hear them.
import { Voice } from '../dogs/sound.js';
import { smooth } from '../util.js';

/** Where each sound begins in the file and how long it is, in seconds */
export const BITS = { meow: [[0.12, 1.2], [2.3, 1.07], [3.69, 1.15]], chirp: [[6.272, 0.427], [6.819, 0.827]], growl: [[7.766, 4.307], [12.193, 2.647]], yowl: [[14.96, 1.547], [20.135, 4.769]], hiss: [[16.628, 0.967]], scream: [[17.715, 2.15]], purr: [[25.024, 4.298]] };
/** How loud beside the cat, and how far it carries: at so many metres it is down to a half */
const LOUD = { meow: [0.62, 7], chirp: [0.4, 4], growl: [0.5, 5], yowl: [0.6, 8], hiss: [0.5, 5], scream: [0.75, 10], purr: [0.5, 1.2] };
/** Metres from the camera to the cat: from here on it fades, and from there on nothing is heard */
export const NEAR = 9, GONE = 24;
/** Loudness of a sound D metres away; dull: there is a wall between */
export const loud = (kind, D, dull) => { const [k, r] = LOUD[kind]; return (k / (1 + D / r)) * (1 - smooth(NEAR, GONE, D)) * (dull ? 0.45 : 1); };

export class Meows extends Voice {
  constructor(url) { super(url); this.live = []; }
  starts() {}
  /** who: the cat; pitch: of its voice; at: { D: metres to the listener, pan: -1 left, 1 right, dull } */
  play(kind, who, pitch, { D, pan, dull }) { const L = BITS[kind], [from, len] = L[Math.floor(Math.random() * L.length)], q = this.emit(D, pan, pitch * (0.96 + Math.random() * 0.08), from, len, loud(kind, D, dull), dull); if (q) this.live.push({ ...q, kind, who }); }
  /** What still sounds follows the cat and the camera; where(who): as `at` above */
  follow(where) { if (!this.live.length) return; const t = this.c.currentTime; this.live = this.live.filter((q) => q.end > t); for (const q of this.live) { const { D, pan, dull } = where(q.who); q.gain.setTargetAtTime(this.on ? loud(q.kind, D, dull) : 0, t, 0.06); q.pan?.setTargetAtTime(Math.max(-0.85, Math.min(0.85, pan)), t, 0.06); } }
}
