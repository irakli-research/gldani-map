// What one hears on a bicycle: tyres on the road, wind, the ticking hub, the brakes, a gear change and the bell. All of it is worked out here, no recordings.
import { clamp, smooth } from '../util.js';

/** The bell's tones: how high, how loud, how long, in seconds */
const TONES = [[2093, 1, 1.5], [2107, 0.55, 1.3], [4310, 0.5, 0.8], [6790, 0.24, 0.45], [9120, 0.1, 0.25]], LOUD = 0.8;

/** The parts that sound all the time, silent at first */
export function rig(c, out) {
  const rate = c.sampleRate, hiss = c.createBuffer(1, rate * 3, rate), tick = c.createBuffer(1, rate, rate), H = hiss.getChannelData(0), K = tick.getChannelData(0); let s = 7, a = 0; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < H.length; i++) { a = a * 0.72 + rnd() * 0.28; H[i] = a * 1.7; } for (let i = 0; i < 2400; i++) { const k = 1 - i / 2400; H[i] = H[i] * (1 - k) + H[H.length - 2400 + i] * k; } // the end runs into the beginning
  for (let n = 0; n < 24; n++) { const at = Math.floor(((n + rnd() * 0.02) / 24) * rate + rate / 60), v = 0.75 + 0.25 * rnd(); for (let i = 0; i < rate * 0.006 && at + i < K.length; i++) { const t = i / rate; K[at + i] += v * Math.exp(-t * 900) * (Math.sin(t * 2 * Math.PI * 3400) + 0.6 * Math.sin(t * 2 * Math.PI * 5900) + 0.3 * rnd()); } }
  const loop = (b) => { const q = c.createBufferSource(); q.buffer = b; q.loop = true; q.start(); return q; }, band = (type, f, q) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }, part = (from, ...chain) => { const g = c.createGain(); g.gain.value = 0; let n = from; for (const x of chain) n = n.connect(x); n.connect(g).connect(out); return g; };
  const h = loop(hiss), k = loop(tick), road = band('bandpass', 420, 0.6), air = band('lowpass', 500, 0.3), rub = band('bandpass', 2300, 2.2), soft = band('lowpass', 1500, 0.5), nodes = { h, k, road, air, tyre: part(h, road), wind: part(h, air), brake: part(h, rub), hub: part(k), chain: part(k, soft) }; nodes.end = () => { for (const q of [h, k]) { q.stop(); q.disconnect(); } }; return nodes;
}
/** r: the ride; wet: 0 to 1; at: when */
export function tune(n, r, wet, at) {
  const v = Math.abs(r.v), roll = smooth(0.2, 2, v), set = (p, x, k = 0.06) => p.setTargetAtTime(x, at, k), free = r.push < 0.12 && r.v > 0.4 ? 1 : 0; set(n.tyre.gain, roll * (0.035 + 0.0125 * v) * (1 + wet * 0.8)); set(n.road.frequency, 300 + 62 * v + 900 * wet); set(n.wind.gain, 0.0022 * v * v * smooth(3, 7, v)); set(n.air.frequency, 260 + 55 * v); set(n.k.playbackRate, clamp(v * 0.62, 0.05, 8), 0.04);
  set(n.hub.gain, free * 0.055 * smooth(0.3, 1.5, v), 0.03); set(n.chain.gain, r.push * 0.05 * smooth(0.3, 2, v)); set(n.brake.gain, r.brake * 0.10 * smooth(0.3, 3, v) * (1 + wet), 0.03);
}
/** Two strokes of the hammer */
export function ring(c, out, at) { for (const [d, k] of [[0, 1], [0.13, 0.8]]) for (const [f, v, len] of TONES) { const o = c.createOscillator(), g = c.createGain(), t = at + d; o.frequency.value = f * 0.93; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k * 0.16, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0002, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); } }
/** The chain drops onto another ring, or a wheel meets a kerb */
export function knock(c, out, at, f, v, len) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 0.45, at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.002); g.gain.exponentialRampToValueAtTime(0.0002, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.02); }

export class Sound {
  /** voice: holds the one audio context and the switch in the settings */
  constructor(voice) { this.voice = voice; }
  update(r, wet) {
    const { c, on, failed } = this.voice || {}; if (!r || !on || failed || !c || c.state !== 'running') return this.stop(); const t = c.currentTime; if (!this.n) { this.out = c.createGain(); this.out.gain.value = 0; this.out.gain.setTargetAtTime(LOUD, t, 0.2); const lim = c.createDynamicsCompressor(); this.out.connect(lim).connect(c.destination); this.n = rig(c, this.out); Object.assign(this, { rings: r.rings || 0, gear: r.gear, bumps: r.bumps }); }
    tune(this.n, r, wet, t); if ((r.rings || 0) !== this.rings) { this.rings = r.rings; ring(c, this.out, t); } if (r.gear !== this.gear) { this.gear = r.gear; knock(c, this.out, t, 1900, 0.10, 0.035); knock(c, this.out, t + 0.07, 900, 0.13, 0.05); } if (r.bumps !== this.bumps) { this.bumps = r.bumps; knock(c, this.out, t, 130, clamp(r.hit / 9, 0.12, 0.5), 0.16); }
  }
  stop() { const { n, out } = this; if (!n) return; this.n = null; const { c } = this.voice; out.gain.cancelScheduledValues(c.currentTime); out.gain.setTargetAtTime(0, c.currentTime, 0.05); setTimeout(() => { n.end(); out.disconnect(); }, 400); }
}
