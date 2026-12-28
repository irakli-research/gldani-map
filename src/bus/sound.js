// The sound inside a bus, worked out here without recordings: the engine at the back, tyres and air that grow with speed, a sigh of the brakes when it has come to
// rest, and two soft notes at a stop. Quiet, as heard from a seat. It follows the ride's own speed and the one switch for sounds in the settings.
import { clamp, smooth } from '../util.js';
import { outlet } from '../drone/sound.js';

/** How loud all of it is; turns a second of the engine at rest and at full work */
export const LOUD = 0.075, IDLE = 11, FULL = 31;
/** Turns of the engine: up through a gear, back at the change. v: m/s, a: m/s² */
export const revs = (v, a) => { if (v < 0.4) return IDLE + 5 * clamp(a / 1.1); const G = [4, 7.5, 12, 17, 24], i = Math.max(G.findIndex((g) => v < g), 0), lo = i ? G[i - 1] * 0.86 : 0, f = clamp((v - lo) / (G[i] - lo)); return IDLE + (FULL - IDLE) * (0.22 + 0.5 * f + 0.24 * clamp(a / 1.1)); };

function rig(c, out) {
  const rate = c.sampleRate, b = c.createBuffer(1, rate * 3, rate), H = b.getChannelData(0); let s = 77; for (let i = 0; i < H.length; i++) { s = (s * 16807) % 2147483647; H[i] = (s / 2147483647) * 2 - 1; } const e = 4800; for (let i = 0; i < e; i++) H[i] = H[i] * (i / e) + H[H.length - e + i] * (1 - i / e); const h = c.createBufferSource(); h.buffer = b; h.loop = true; h.loopEnd = (H.length - e) / rate;
  const gain = (v) => { const g = c.createGain(); g.gain.value = v; return g; }, filter = (type, f, q) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }, part = (...L) => { const g = gain(0); let n = h; for (const x of L) n = n.connect(x); n.connect(g).connect(out); return g; };
  // six cylinders: three strokes of work in each turn, and what shakes along with them
  const tones = [0, 0.32, 0.2, 1, 0.22, 0.26, 0.6, 0.12, 0.16, 0.34, 0.08, 0.1, 0.2, 0.05, 0.06, 0.1], im = Float32Array.from(tones), re = im.map((v, i) => v * Math.cos(i * i * 1.7)); const engine = c.createOscillator(), low = filter('lowpass', 260, 0.7), body = filter('peaking', 95, 1.1), power = gain(0), shake = c.createOscillator(), deep = gain(0.5); body.gain.value = 6; engine.setPeriodicWave(c.createPeriodicWave(re, im)); engine.frequency.value = IDLE; engine.connect(low).connect(body).connect(power).connect(out); shake.frequency.value = 1.7; shake.connect(deep).connect(engine.frequency);
  const n = { engine, low, power, road: part(filter('lowpass', 210, 0.5)), tyre: part(filter('bandpass', 620, 0.6)), air: part(filter('highpass', 1900, 0.5), filter('lowpass', 5200, 0.5)), all: [h, engine, shake] }; for (const q of n.all) q.start(); return n;
}
function note(c, out, at) { for (const [d, f, v] of [[0, 880, 1], [0.26, 698.5, 0.9]]) for (const [m, k, len] of [[1, 1, 1.1], [2, 0.22, 0.5], [3.01, 0.08, 0.25]]) { const o = c.createOscillator(), g = c.createGain(), t = at + d; o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.75 * v * k, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05); } }

export class Sound {
  /** voice: holds the one audio context and the switch in the settings */
  constructor(voice) { this.voice = voice; }
  update(r) {
    const { c, on, failed } = this.voice || {}; if (!on || failed || !c || c.state !== 'running' || !r.inside || r.phase === 'beyond' || r.phase === 'end') return this.stop(); const t = c.currentTime, set = (p, x, k = 0.12) => p.setTargetAtTime(x, t, k); if (!this.n) { this.out = outlet(c); this.out.gain.value = 0; this.out.gain.setTargetAtTime(LOUD, t, 0.5); this.n = rig(c, this.out); this.at = r.trip?.at; this.v = r.v; }
    if (t - (this.t ?? -1) < 0.06) return; this.t = t; const { n } = this, v = r.v, a = clamp(r.acc, 0, 1.1), w = revs(v, a); set(n.engine.frequency, w, 0.22); set(n.low.frequency, 170 + 230 * clamp((w - IDLE) / 20) + 90 * a); set(n.power.gain, 0.3 + 0.28 * a + 0.12 * smooth(1, 9, v)); set(n.road.gain, 0.95 * smooth(0.5, 15, v)); set(n.tyre.gain, 0.11 * smooth(2, 16, v)); if (this.v > 0.25 && v <= 0.25) { n.air.gain.cancelScheduledValues(t); n.air.gain.setTargetAtTime(0.14, t + 0.15, 0.03); n.air.gain.setTargetAtTime(0, t + 0.34, 0.16); } this.v = v; const s = r.trip?.at; if (s !== this.at) { this.at = s; if (s >= 0) note(c, this.out, t + 0.05); }
  }
  stop() { const { n, out } = this; if (!n) return; this.n = null; const t = this.voice.c.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, 0.12); setTimeout(() => { for (const q of n.all) { q.stop(); q.disconnect(); } out.disconnect(); }, 900); }
}
