// Building in small pieces. What is made on demand (fine entrances, the lane, the railing of the underpass, near pitches) is written as a job
// that can be put down between its steps, and all jobs together get only a little time in each picture, so that no picture has to wait for them.
import { geometry } from '../gfx/common.js';

/** Milliseconds of building in one picture: while the view rests, and while it moves or somebody walks */
export const REST = 3, MOVE = 1.4;
let stamp = NaN, left = 0, whole = 0, last = 16, asked = false;
/**
 * What is left of the time for the picture drawn at time t (the `t` of every part's update); all parts share it. Where pictures come slowly
 * (a slow computer, a view at rest that is drawn a few times a second) the time grows with the gap between them, up to a quarter of it at rest and
 * a twelfth on the move, so that the work ends as soon as it did when it was done in one go; one late picture alone does not count
 */
export function spare(e, t) { if (t !== stamp) { const d = Math.min(Math.max(t - stamp, 0) || 16, 250), g = Math.min(d, last); last = d; stamp = t; left = whole = e.quiet && !e.moving ? Math.max(REST, Math.min(g * 0.25, 20)) : Math.max(MOVE, Math.min(g * 0.08, 8)); } return left; }
/** Asks for one more picture right after this one, for work that is waited for now (what an update writes to `dirty` is forgotten once the picture is drawn) */
export function again(e) { if (asked) return; asked = true; queueMicrotask(() => { asked = false; e.dirty = true; }); }
/** A job from an iterator that yields wherever the work may be put down; what it returns ends up in `value` */
export const job = (it) => ({ it, done: false, value: undefined });
/**
 * Runs a job for as long as this picture has time, and returns true once it has ended. now: the thing is waited for; work that is only done ahead
 * leaves half of the time to parts that come later in the picture and may have something that is waited for.
 * Where the clock stands still (the tests freeze it) a job runs to its end at once
 */
export function work(j, e, t, now = true) {
  if (j.done) return true; const ms = spare(e, t) - (now ? 0 : whole / 2); if (ms <= 0) return false; const t0 = performance.now(); let used = 0;
  do { const r = j.it.next(); if (r.done) { j.done = true; j.value = r.value; } used = performance.now() - t0; } while (!j.done && used < ms); left -= used; return j.done;
}
/** Runs an iterator to its end and returns what it returns: for places that cannot wait, and for tests */
export function finish(it) { for (;;) { const r = it.next(); if (r.done) return r.value; } }
/** A typed array from a long list of numbers, in pieces of n: the same numbers as `new T(list)` gives */
export function* typed(T, list, n = 65536) { const a = new T(list.length); for (let i = 0; i < list.length; ) { const e = Math.min(i + n, list.length); for (; i < e; i++) a[i] = list[i]; yield; } return a; }
/**
 * Puts a material, and the one for the shadow maps, into the scene on a hidden mesh without triangles. The engine compiles every shader in the scene before
 * the first picture, so the shader of a thing that is only built when someone comes near is ready by then and does not stop the picture when it is first used.
 * A material made later from the same shader text gets the same program.
 */
export function warm(e, mat, depth = null) { const m = e.add(geometry({ position: [new Float32Array(0), 3] }), mat, { depth, cull: false }); e.show(m, false); return m; }
