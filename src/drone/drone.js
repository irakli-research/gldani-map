// The drone in the world: what is in its way, its arms and propellers in front of the camera, its picture, the writing in it and its sound.
import * as THREE from 'three';
import { geometry, material } from '../gfx/common.js';
import { clamp, smooth } from '../util.js';
import { build } from './form.js';
import { DISC_FS, DISC_VS, PART_FS, PART_VS } from './look.js';
import { Feed } from './feed.js';
import { Sound } from './sound.js';
import { arrow, battery } from './osd.js';
import { LOW } from './flight.js';

const inRing = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

/** What a drone meets in the town. w: the world, solids: what stands in the streets (src/bike/solid.js) */
export class Space {
  constructor(w, solids) { this.w = w; this.s = solids; const { d } = w; this.lakes = (d.lakes || []).map((l) => { const X = l.ring.map((p) => p[0]), Y = l.ring.map((p) => p[1]); return { ring: l.ring, z: l.level - (d.datum || 0), b: [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)] }; }); }
  /** The ground, or the water over it */
  gz(x, y) { let z = this.w.gz(x, y); for (const { ring, z: l, b } of this.lakes) if (l > z && x > b[0] && x < b[1] && y > b[2] && y < b[3] && inRing(ring, x, y)) z = l; return z; }
  /** Top of a building at a spot */
  top(b, x, y) { return b.over ? b.over(x, y) : Math.max(b.top, b.zt); }
  /** The highest thing below z to hover over: ground, roof, the deck of a footbridge */
  roof(x, y, z) { const g = this.gz(x, y), b = this.w.model.grid.at(x, y); let o = g; if (b) { const t = this.top(b, x, y), u = b.under?.(x, y); if (t <= z && !(u != null && z < u)) o = Math.max(o, t); } const p = this.w.paths?.floor(x, y, z - 0.7); return p != null && p <= z ? Math.max(o, p) : o; }
  /** Is this spot inside something? ledge: only what sticks out of the walls of a block, its balconies */
  solid(x, y, z, ledge) {
    const { w, s } = this, b = w.model.grid.at(x, y); if (ledge) return !!b && b.kind === 1 && b.floors > 4 && z > b.zg + 3 && z < b.zt && !(z < b.under?.(x, y)); if (b) { const t = this.top(b, x, y); if (b.kind === 11 ? z > t - 0.9 && z < t : z < t && !(z < b.under?.(x, y))) return true; }
    const g = w.gz(x, y), h = z - g; if (h < 3.4 && s?.over(x, y, h)) return true; if (h < 2.6 && w.sport?.stops(x, y, 0.1)) return true; if (h < 3 && w.circle?.stops(x, y, 0.2)) return true; const p = w.paths?.floor(x, y, z + 0.5); return p != null && p > g + 1 && z > p - 1.1 && z < p + 0.3;
  }
}

/** How bad the picture is for a signal from 0 to 1 */
export const spoil = (signal) => 0.62 * smooth(0.72, 0.2, signal);
const two = (v) => String(v).padStart(2, '0');

export class Drone {
  constructor(e, w = {}) { this.e = e; this.w = w; this.flight = null; this.feed = e.feed = new Feed(e); this.k = 0; this.burst = 0; this.words = null; }
  /** Keeps the writing off y pixels at the top. Gives back where the free room below it begins */
  under(y) { const { e, feed } = this; if (!feed.osd) return y; const o = feed.grid(e.W, e.H), h = feed.cell[1], edge = (e.H - o.rows * h) / 2; this.top = Math.max(Math.ceil((y - edge) / h), 0); this.lines = null; o.cells.fill(0); o.lines.clear(); o.fresh = true; return edge + (this.top + (this.touch ? 3 : 1)) * h + 8; }
  make() {
    const q = build(), { e } = this, u = (this.u = { uEye: { value: new THREE.Matrix4() }, uTurn: { value: new THREE.Matrix3() }, uGo: { value: new THREE.Vector4(0, 0, 1, 1) } }), both = { side: THREE.DoubleSide }; this.parts = [e.add(geometry({ position: [q.pos, 3], aN: [q.nor, 3], aM: [q.mat, 4] }, q.idx), material(PART_VS, PART_FS, u, both), { order: -6, cull: false }), e.add(geometry({ position: [q.disc.pos, 3], aAt: [q.disc.at, 3] }, q.disc.idx), material(DISC_VS, DISC_FS, u, { ...both, transparent: true, premultipliedAlpha: true, depthWrite: false }), { order: 90, cull: false })];
  }
  /** f: the flight that begins, or null when it ends */
  take(f) { if (f && !this.parts) this.make(); if (f) { this.feed.on(); this.burst = 1; this.met = null; this.bumps = f.bumps; } else this.feed.off(); this.flight = f; this.e.sh.slack = f ? 0.4 : 0.22; /* turning on the spot swings the view far round: a picture with a shadow map to redraw comes late, and one feels it */ for (const m of this.parts || []) this.e.show(m, false); this.e.dirty = true; }
  /** near: how much of the glide from the map to the drone is done */
  update(w, t) {
    const f = this.flight, dt = clamp((t - (this.t ?? t)) / 1000, 0, 0.1), { feed } = this; this.t = t; this.sound ??= new Sound(w.dogs?.voice); this.sound.update(f, this.bad || 0); if (!f && this.k <= 0) return; const calm = !!(f || this.last)?.calm; if (f) this.last = f;
    // the picture comes in with a burst of static when the glide is nearly over, and goes the same way
    const on = f && (this.near ?? 1) > 0.66 && feed.ready; if (on && this.k <= 0) this.burst = 1; this.k = calm ? +!!on : clamp(this.k + (on ? dt / 0.12 : -dt / 0.4)); if (f && f.bumps !== this.bumps) { this.bumps = f.bumps; this.burst = Math.max(this.burst, clamp(f.hit / 14, 0.2, 0.85)); } this.burst *= Math.exp(-dt * (this.burst > 0.5 ? 3.4 : 5)); if (!f) this.burst = Math.max(this.burst, 0.9 * (this.k > 0 ? 1 : 0));
    this.bad = calm ? 0 : clamp(Math.max(f ? spoil(f.signal) : 0, this.burst > 0.02 ? this.burst : 0)); feed.set(t, dt, this.k, this.bad, calm); this.e.dirty = true;
    if (f && this.parts) { const { u, e } = this, c = e.cam; u.uEye.value.copy(c.projectionMatrix); u.uTurn.value.setFromMatrix4(c.matrixWorld); const a = calm ? 0 : dt * (0.9 * Math.min(f.thrust * 2, 1) + 1.1 * f.thrust); u.uGo.value.x = (u.uGo.value.x + a) % 1; u.uGo.value.y = (u.uGo.value.y + a * 1.13) % 1; u.uGo.value.w = calm ? 0.4 : 1; const seen = this.k > 0.5; for (const m of this.parts) if (m.visible !== seen) e.show(m, seen); }
    if (f && feed.live && this.words) this.write(f, t);
  }
  /** The writing: only what is true. words: from i18n; info(): the street, the microdistrict and the block in the middle, asked for four times a second */
  write(f, t) {
    const { e, words: W } = this, o = this.feed.grid(e.W, e.H), low = this.touch ? 1 : 0; o.write('mid', '─┼─', 0, 0, Math.round(o.rows / 2) - 1); if (this.lines !== o.lines) { this.lines = o.lines; this.at = -1; } if (this.at > 0 && t - this.at < 110) return; this.at = t;
    const s = Math.floor(f.t), [far, way] = f.back, bars = Math.round(clamp(f.signal * 4, 0, 4)), pad = 1, top = this.top || 0; o.write('rec', '●', -1, pad, top, true); o.write('time', `${two(Math.floor(s / 60))}:${two(s % 60)}`, -1, pad + 2, top); o.write('sig', `${'▁▃▅▇'.slice(0, bars).padEnd(4)}${String(Math.round(f.signal * 100)).padStart(3)}%`, 1, pad, top, f.signal < 0.6);
    const mid = Math.round(o.rows / 2) - 1; o.write('kmh', String(Math.round(f.kmh)).padStart(3), -1, pad, mid, false); o.write('kmhu', W.kmh, -1, pad, mid + 1); o.write('alt', String(Math.round(f.height)).padStart(3), 1, pad, mid); o.write('altu', W.high, 1, pad, mid + 1);
    if (!(t - (this.asked ?? -1e9) < 260)) { this.asked = t; this.found = this.info?.(f) || this.found || []; } const [street = '', area = '', block = ''] = this.found || [], foot = -3; if (low) { o.write('street', street, -1, pad, top + 1); o.write('area', area, -1, pad, top + 2); } else { o.write('street', street, -1, pad, foot); o.write('area', area, -1, pad, foot + 1); } o.write('block', block, 0, 0, mid + 3); o.write('home', far > 12 ? `⌂${arrow(way)}${far < 1000 ? `${Math.round(far)} ${W.m}` : `${(far / 1000).toFixed(1)} ${W.km}`}` : '⌂', 0, 0, top);
    const h = new Date(+this.w.date + 144e5), day = `${two(h.getUTCDate())}.${two(h.getUTCMonth() + 1)}.${h.getUTCFullYear()}`, now = `${two(h.getUTCHours())}:${two(h.getUTCMinutes())}`; o.write('date', low ? '' : day, 1, pad, foot); o.write('now', now, 1, pad, low ? top + 2 : foot + 1);
    // the battery: red when a fifth is left; nearly empty, it blinks, and the picture says what comes
    const left = Math.ceil(f.charge * 100), end = f.charge <= LOW, lit = Math.floor(t / 400) % 2 === 0; o.write('bat', end && !f.dead && !lit ? '' : `${battery(f.charge)}${String(left).padStart(3)}%`, 1, pad, top + 1, left <= 20); o.write('low', f.dead ? W.empty : end && lit ? W.low : '', 0, 0, mid - 6, true); o.write('fall', end && !f.dead ? W.fall : '', 0, 0, mid - 5); o.write('weak', f.signal < 0.6 && Math.floor(t / 500) % 2 ? W.weak : '', 0, 0, mid - 3, true);
  }
}
