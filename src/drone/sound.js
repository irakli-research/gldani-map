// The buzz of a small drone, worked out here without recordings. How it is built follows measurements of small rotors and the spectrum of a take-off of a mini racer:
// - each motor sounds on every multiple of its turns a second; the third, where the blades pass, is by far the strongest, and a thinner row of whines goes on above it to 4 kHz;
// - no motor holds its speed exactly, one or two in a hundred up and down, and no two are alike: from that comes the buzz;
// - thrust grows with the square of the turns and the noise much faster, some ten decibels from hovering to full power: what works harder is higher, louder and brighter;
// - to move, the four turn unlike each other: the back ones faster than the front ones in fast flight (by a fifth), the outer ones to lean into a bend, one diagonal against the other to turn on the spot;
// - in its own downwash the drone shudders, and the motors stutter with it.
import { clamp, smooth } from '../util.js';
import { knock } from '../bike/sound.js';

/** Turns a second of a motor that holds the drone in the air, and how loud all of it is */
export const HOVER = 228, LOUD = 0.105;
/** How strong the multiples of the turns are: the third is the blades */
const TONES = [0, 0.15, 0.12, 1, 0.20, 0.17, 0.44, 0.30, 0.15, 0.24, 0.12, 0.10, 0.17, 0.08, 0.11, 0.10, 0.05, 0.05, 0.07, 0.03, 0.03, 0.05];
/** How far each motor is off, and where it sits: front left, front right, back left, back right */
const MOTORS = [[1, -1, 1], [1.011, 1, 1], [0.990, -1, -1], [1.021, 1, -1]];

export function rig(c, out) {
  const rate = c.sampleRate, noise = (s, low, secs) => { const b = c.createBuffer(1, rate * secs, rate), H = b.getChannelData(0), n = H.length, e = Math.min(4800, n >> 2); let a = 0, z = 0, top = 1e-6; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; const v = (s / 2147483647) * 2 - 1; if (low) { a += (v - a) * low; z += (a - z) * low; H[i] = z; } else H[i] = v; } for (let i = 0; i < e; i++) H[i] = H[i] * (i / e) + H[n - e + i] * (1 - i / e); for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(H[i])); for (let i = 0; i < n; i++) H[i] /= top; const q = c.createBufferSource(); q.buffer = b; q.loop = true; q.loopEnd = (n - e) / rate; return q; };
  const re = new Float32Array(TONES.length), im = new Float32Array(TONES.length); TONES.forEach((v, i) => { re[i] = v * Math.cos(i * i * 2.4); im[i] = v * Math.sin(i * i * 2.4); }); const wave = c.createPeriodicWave(re, im), filter = (type, f, q, g) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (g != null) n.gain.value = g; return n; }, gain = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
  const h = noise(11, 0, 2), slow = noise(23, 2 * Math.PI * 9 / rate, 5), quick = noise(37, 2 * Math.PI * 42 / rate, 3), all = [h, slow, quick]; // hiss, the wandering of the motors, their stutter
  const body = gain(1), low = filter('highpass', 190, 0.6), warm = filter('peaking', 900, 0.8, 2.5), high = filter('lowpass', 3000, 0.4); body.connect(low).connect(warm).connect(high).connect(out);
  const motors = MOTORS.map(([, side], i) => { const o = c.createOscillator(), g = gain(0), p = c.createStereoPanner?.(), w = gain(0), s = gain(0), late = c.createDelay(4); late.delayTime.value = 0.4 + i * 0.83; o.setPeriodicWave(wave); o.frequency.value = 40; slow.connect(late); late.connect(w).connect(o.frequency); quick.connect(i % 3 ? s : w); if (i % 3) s.connect(o.frequency); o.connect(g); if (p) { p.pan.value = side * 0.32; g.connect(p).connect(body); } else g.connect(body); all.push(o); return { o, g, w, s, was: 0 }; });
  // the thin whine of the windings, heard when the motors are asked for more
  const whine = gain(0), coil = [0, 1].map(() => { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 600; o.connect(whine); all.push(o); return o; }); whine.connect(out);
  // the air: chopped by the blades, and the wind of the flight
  const part = (...chain) => { const g = gain(0); let n = h; for (const x of chain) n = n.connect(x); n.connect(g).connect(out); return g; }, wash = filter('bandpass', 2200, 0.55), cut = gain(0.7), blade = c.createOscillator(), deep = gain(0.3), air = filter('lowpass', 420, 0.4); blade.connect(deep).connect(cut.gain); all.push(blade); const n = { motors, coil, whine, blade, high, wash, air, down: part(wash, cut), wind: part(air), hiss: part(filter('highpass', 2600, 0.5)) };
  for (const q of all) q.start(); n.end = () => { for (const q of all) { q.stop(); q.disconnect(); } }; return n;
}

/** Turns of the four motors against hovering, for a flight at this moment. Front left, front right, back left, back right */
export function turns(f) {
  if (f.dead) return [0, 0, 0, 0]; const T = Math.sqrt(clamp(f.thrust, 0.4, 3.4)), v = f.speed, lean = clamp(f.rollV * 0.055, -0.17, 0.17), dip = clamp(f.noseV * 0.055, -0.13, 0.13), yaw = clamp(f.spin * 0.055, -0.15, 0.15), fast = 0.10 * smooth(4, 26, v), work = 1 + 0.8 * (Math.abs(lean) * 0.7 + Math.abs(yaw) + Math.abs(dip) * 0.5);
  return MOTORS.map(([, side, front]) => T * work * (1 - side * lean + front * (dip - fast) + side * front * yaw));
}
/** f: the flight, bad: how bad the signal is, at: when */
export function tune(n, f, bad, at) {
  const set = (p, x, k = 0.05) => p.setTargetAtTime(x, at, k), R = turns(f), v = f.speed; let sum = 0, most = 0, loud = 0;
  // falling through its own wash, and thrown about in a hard bend
  const rough = f.dead ? 0 : clamp(smooth(-2.5, -8, f.vz || 0) * (1 - 0.6 * smooth(8, 20, v)) + 0.35 * smooth(1.5, 2.6, f.thrust));
  n.motors.forEach((m, i) => { const r = R[i], hz = HOVER * MOTORS[i][0] * r, k = r > m.was ? 0.028 : f.dead ? 0.35 : 0.07; m.was = r; sum += r / 4; most = Math.max(most, r); const g = 0.25 * Math.min(r ** 2.1, 3.2) * smooth(0.12, 0.4, r); loud += g; set(m.o.frequency, Math.max(hz, 14), k); set(m.g.gain, g, k); set(m.w.gain, hz * 0.026); set(m.s.gain, hz * 0.075 * rough); });
  const push = clamp(most - 1.12, 0, 0.8); set(n.high.frequency, clamp(2100 + 3600 * (most - 0.85), 1500, 6200)); set(n.whine.gain, 0.004 * smooth(0.3, 0.8, sum) + 0.03 * push); set(n.coil[0].frequency, Math.max(HOVER * 14 * most, 80), 0.03); set(n.coil[1].frequency, Math.max(HOVER * 14.2 * sum, 80), 0.03); set(n.blade.frequency, Math.max(HOVER * 3 * sum, 20)); set(n.wash.frequency, 900 + 1500 * sum);
  set(n.down.gain, 0.055 * Math.min(sum ** 3, 4) * (1 + 0.8 * rough + 0.6 * (1 - smooth(0.6, 3, f.height)))); set(n.wind.gain, 0.0011 * v * v * smooth(3, 12, v) * (v > 20 ? 20 / v : 1)); set(n.air.frequency, 260 + 26 * v); set(n.hiss.gain, 0.10 * bad * bad, 0.03); return loud;
}
/** The small beeper on board, for a battery that is nearly empty */
export function beep(c, out, at) { for (const d of [0, 0.16]) { const o = c.createOscillator(), g = c.createGain(), t = at + d; o.type = 'triangle'; o.frequency.value = 2850; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.004); g.gain.setValueAtTime(0.11, t + 0.075); g.gain.linearRampToValueAtTime(0, t + 0.09); o.connect(g).connect(out); o.start(t); o.stop(t + 0.1); } }
/** The way out: a limiter that leaves quiet and loud apart and only catches peaks */
export function outlet(c) { const g = c.createGain(), lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 10; lim.attack.value = 0.003; lim.release.value = 0.12; g.connect(lim).connect(c.destination); return g; }

export class Sound {
  /** voice: holds the one audio context and the switch in the settings */
  constructor(voice) { this.voice = voice; }
  update(f, bad) {
    const { c, on, failed } = this.voice || {}; if (!f || !on || failed || !c || c.state !== 'running') return this.stop(); const t = c.currentTime;
    if (!this.n) { this.out = outlet(c); this.out.gain.value = 0; this.out.gain.setTargetAtTime(LOUD, t, 0.35); this.n = rig(c, this.out); this.bumps = f.bumps; this.left = 100; }
    tune(this.n, f, bad, t); if (f.bumps !== this.bumps) { this.bumps = f.bumps; const v = clamp(f.hit / 12, 0.15, 1); knock(c, this.out, t, 190, 0.9 * v, 0.14); knock(c, this.out, t + 0.012, 1450, 0.35 * v, 0.05); }
    const left = Math.ceil(f.charge * 100); if (left !== this.left) { this.left = left; if (left <= 5) beep(c, this.out, t); }
  }
  stop() { const { n, out } = this; if (!n) return; this.n = null; const { c } = this.voice, t = c.currentTime; for (const m of n.motors) m.o.frequency.setTargetAtTime(30, t, 0.16); out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, 0.12); setTimeout(() => { n.end(); out.disconnect(); }, 900); }
}
