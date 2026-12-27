// The buzz of a small drone: four motors, each a little off the others, the air they push down, wind, and the hiss of a bad radio link. All of it is worked out here, no recordings.
import { clamp, smooth } from '../util.js';
import { knock } from '../bike/sound.js';

/** Turns a second of a motor that holds the drone in the air; three blades make the third overtone and its multiples stand out */
export const HOVER = 172, LOUD = 0.55;
const TONES = [0, 0.42, 0.20, 1, 0.16, 0.13, 0.62, 0.10, 0.08, 0.40, 0.06, 0.05, 0.27, 0.04, 0.04, 0.19, 0, 0, 0.12, 0, 0, 0.08, 0, 0, 0.05];
/** How far each motor is off, and where it sits: front left, front right, back left, back right */
const MOTORS = [[1, -1, 1], [1.013, 1, 1], [0.988, -1, -1], [1.027, 1, -1]];

export function rig(c, out) {
  const rate = c.sampleRate, b = c.createBuffer(1, rate * 2, rate), H = b.getChannelData(0); let s = 11; for (let i = 0; i < H.length; i++) { s = (s * 16807) % 2147483647; H[i] = (s / 2147483647) * 2 - 1; }
  const wave = c.createPeriodicWave(new Float32Array(TONES.length), Float32Array.from(TONES)), band = (type, f, q, g) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (g != null) n.gain.value = g; return n; }, gain = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
  const body = gain(0), low = band('highpass', 150, 0.6), ring = band('peaking', 1150, 0.9, 5), high = band('lowpass', 3600, 0.5); body.connect(low).connect(ring).connect(high).connect(out);
  const motors = MOTORS.map(([, side]) => { const o = c.createOscillator(), g = gain(0.25), p = c.createStereoPanner?.(); o.setPeriodicWave(wave); o.frequency.value = 40; o.connect(g); if (p) { p.pan.value = side * 0.3; g.connect(p).connect(body); } else g.connect(body); o.start(); return o; });
  const h = c.createBufferSource(); h.buffer = b; h.loop = true; h.start(); const part = (...chain) => { const g = gain(0); let n = h; for (const x of chain) n = n.connect(x); n.connect(g).connect(out); return g; }, wash = band('bandpass', 1500, 0.7), air = band('lowpass', 420, 0.4), n = { motors, body, high, wash, air, down: part(wash), wind: part(air), hiss: part(band('highpass', 2600, 0.5)) };
  n.end = () => { for (const q of [...motors, h]) { q.stop(); q.disconnect(); } }; return n;
}
/** f: the flight, bad: how bad the signal is, at: when */
export function tune(n, f, bad, at) {
  const set = (p, x, k = 0.05) => p.setTargetAtTime(x, at, k), T = Math.sqrt(clamp(f.thrust, 0.35, 3.2)), lean = clamp(f.rollV * 0.05, -0.12, 0.12), dip = clamp(f.noseV * 0.05, -0.1, 0.1), v = f.speed;
  n.motors.forEach((o, i) => { const [off, side, front] = MOTORS[i], yaw = side * front * clamp(f.spin * 0.03, -0.08, 0.08), sway = 0.004 * Math.sin(f.t * (3.1 + i) + i * 2) + 0.003 * Math.sin(f.t * (7.7 + i * 1.3)); set(o.frequency, HOVER * T * (off + sway - side * lean + front * dip + yaw), 0.035); });
  set(n.body.gain, 0.26 + 0.20 * clamp(T - 0.8, 0, 1)); set(n.high.frequency, 2300 + 1900 * clamp(T - 0.6, 0, 1.4)); set(n.wash.frequency, 1100 + 700 * T); set(n.down.gain, 0.035 + 0.05 * clamp(T - 0.8, 0, 1) + 0.03 * (1 - smooth(0.6, 3, f.height))); set(n.wind.gain, 0.0011 * v * v * smooth(3, 12, v) * (v > 20 ? 20 / v : 1)); set(n.air.frequency, 260 + 26 * v); set(n.hiss.gain, 0.10 * bad * bad, 0.03);
}

export class Sound {
  /** voice: holds the one audio context and the switch in the settings */
  constructor(voice) { this.voice = voice; }
  update(f, bad) {
    const { c, on, failed } = this.voice || {}; if (!f || !on || failed || !c || c.state !== 'running') return this.stop(); const t = c.currentTime;
    if (!this.n) { this.out = c.createGain(); this.out.gain.value = 0; this.out.gain.setTargetAtTime(LOUD, t, 0.35); const lim = c.createDynamicsCompressor(); this.out.connect(lim).connect(c.destination); this.n = rig(c, this.out); this.bumps = f.bumps; }
    tune(this.n, f, bad, t); if (f.bumps !== this.bumps) { this.bumps = f.bumps; const v = clamp(f.hit / 12, 0.15, 1); knock(c, this.out, t, 190, 0.9 * v, 0.14); knock(c, this.out, t + 0.012, 1450, 0.35 * v, 0.05); }
  }
  stop() { const { n, out } = this; if (!n) return; this.n = null; const { c } = this.voice, t = c.currentTime; for (const o of n.motors) o.frequency.setTargetAtTime(30, t, 0.16); out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, 0.12); setTimeout(() => { n.end(); out.disconnect(); }, 900); }
}
